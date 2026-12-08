import {
  createClient,
  type PostgrestError,
  type PostgrestSingleResponse,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { z } from "zod";
import { ApiError, apiErrorCodes, type Api, type ApiErrorCode } from "../api";
import type { Song } from "../domain";
import {
  favoriteRowSchema,
  playbackFilesRowSchema,
  profileRowSchema,
  publishedSongRowSchema,
  queueEntryRowSchema,
  roomRowSchema,
  userMetadataSchema,
  type PublishedSongRow,
} from "../dto";
import { maxPathsPerSign } from "../files/files-handler";
import { toProfile, toQueueItem, toRoom, toSong, type CoverUrl } from "../mappers";
import { signWithReuse, type Sign, type UrlStorage } from "./signed-urls";

// PostgREST turns database errors into HTTP statuses: 42501 (no grant, RLS) → 401 signed out or
// 403 signed in; our PT403/404/409/422 → that status; 23505 (unique) → 409; 23514 (check) → 400.
const codeByStatus: Partial<Record<number, ApiErrorCode>> = {
  400: "invalid_input",
  401: "unauthenticated",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  422: "invalid_input",
};

export const toApiError = (error: PostgrestError, status: number): Error => {
  const code = codeByStatus[status];
  // PGRST… errors come from PostgREST itself (bad query, unknown function): a bug, not user input.
  // 401 is the exception: an expired or missing token.
  if (code && (status === 401 || !error.code.startsWith("PGRST"))) {
    return new ApiError(code, error.message);
  }
  return new Error(error.message, { cause: error });
};

export const data = async <T>(request: PromiseLike<PostgrestSingleResponse<T>>): Promise<T> => {
  const response = await request;
  if (response.error) throw toApiError(response.error, response.status);
  return response.data;
};

// INTERVIEW: T appears in input and output: the generic links them. Callers never write <Song>; TS infers it.
const found = <T>(row: T | null, what: string): T => {
  if (row === null) throw new ApiError("not_found", `${what} not found`);
  return row;
};

/** Select exactly the columns a DTO schema reads. */
const columns = (schema: z.ZodObject) => Object.keys(schema.shape).join(",");

/** Calls the files Function (D81): the browser's fetch; in tests, the handler itself. */
export type FilesFetch = (path: "/api/files/sign", init: RequestInit) => Promise<Response>;

const signResponseSchema = z.object({ urls: z.record(z.string(), z.url()) });
// The Function answers an error with its code only (files-handler.ts).
const errorResponseSchema = z.object({ code: z.enum(apiErrorCodes) });

/** POSTs `body` with the user's token, so the Function checks RLS as this user. */
const postFiles = async (
  client: SupabaseClient,
  filesFetch: FilesFetch,
  path: Parameters<FilesFetch>[0],
  body: object,
): Promise<unknown> => {
  const { data: auth } = await client.auth.getSession();
  const token = auth.session?.access_token;
  const response = await filesFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const json: unknown = await response.json().catch(() => null);
  if (response.ok) return json;
  const error = errorResponseSchema.safeParse(json);
  throw error.success
    ? new ApiError(error.data.code)
    : new Error(`${path}: HTTP ${response.status}`);
};

/** `storage` keeps signed URLs for reuse (D65): the browser's localStorage; none in Node tests. */
export const createSupabaseApi = (
  client: SupabaseClient,
  filesFetch: FilesFetch,
  storage?: UrlStorage,
): Api => {
  // The Function signs at most a page of paths per call (D50): a long list takes several.
  const sign: Sign = async (paths) => {
    const pages = Array.from({ length: Math.ceil(paths.length / maxPathsPerSign) }, (_, page) =>
      paths.slice(page * maxPathsPerSign, (page + 1) * maxPathsPerSign),
    );
    const signed = await Promise.all(
      pages.map(async (page) =>
        signResponseSchema.parse(
          await postFiles(client, filesFetch, "/api/files/sign", { paths: page }),
        ),
      ),
    );
    return Object.fromEntries(signed.flatMap((response) => Object.entries(response.urls)));
  };

  // D65: the same URL as last time when we have one, so the browser serves the file from its cache.
  const coverUrls = (rows: PublishedSongRow[]): Promise<CoverUrl> =>
    signWithReuse(
      rows.map((row) => row.cover_path),
      sign,
      storage,
    );

  const songs = async (rows: unknown): Promise<Song[]> => {
    const parsed = z.array(publishedSongRowSchema).parse(rows);
    const coverUrl = await coverUrls(parsed);
    return parsed.map((row) => toSong(row, coverUrl));
  };

  return {
    getCurrentProfile: async () => {
      const { data: auth } = await client.auth.getSession();
      if (!auth.session) return null;
      const row = await data(
        client
          .from("profiles")
          .select(columns(profileRowSchema))
          .eq("id", auth.session.user.id)
          .single(),
      );
      return toProfile(
        profileRowSchema.parse(row),
        userMetadataSchema.parse(auth.session.user.user_metadata),
      );
    },

    // Google comes back to the same page, so a deep link still works after signing in.
    signIn: async () => {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.href },
      });
      if (error) throw error;
    },

    signOut: async () => {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },

    // Admins can read every song (RLS), so the published filter is explicit.
    listSongs: async () =>
      // INTERVIEW: READS are parsed: a bad row throws here (a ZodError, not an ApiError) → the query fails → the UI shows its error state. No log service yet.
      songs(
        await data(
          client
            .from("songs")
            .select(columns(publishedSongRowSchema))
            .not("published_at", "is", null)
            // INTERVIEW: the fake doesn't sort and no contract test checks order: an example of drift the tests don't cover.
            .order("published_at"),
        ),
      ),

    getSong: async (id) => {
      const row = await data(
        client
          .from("songs")
          .select(columns(publishedSongRowSchema))
          .eq("id", id)
          .not("published_at", "is", null)
          .maybeSingle(),
      );
      const [song] = await songs([found(row, `Song ${id}`)]);
      return found(song ?? null, `Song ${id}`);
    },

    // RLS returns no row for a song the user can't see; the files Function follows the same rule.
    getPlaybackSources: async (songId) => {
      const row = await data(
        client.from("songs").select(columns(playbackFilesRowSchema)).eq("id", songId).maybeSingle(),
      );
      const files = playbackFilesRowSchema.parse(found(row, `Song ${songId}`));
      const url = await signWithReuse(Object.values(files), sign, storage);
      return {
        originalUrl: url(files.original_audio_path),
        instrumentalUrl: url(files.instrumental_path),
        syncedLyricsUrl: url(files.synced_lyrics_path),
      };
    },

    listFavoriteSongIds: async () => {
      const schema = favoriteRowSchema.pick({ song_id: true });
      const rows = await data(client.from("favorites").select(columns(schema)));
      return z
        .array(schema)
        .parse(rows)
        .map((row) => row.song_id);
    },

    setFavorite: async ({ songId, favorite }) => {
      // RLS keeps both to the user's own rows; user_id defaults to auth.uid().
      await data(
        favorite
          ? client
              .from("favorites")
              .upsert(
                { song_id: songId },
                { onConflict: "user_id,song_id", ignoreDuplicates: true },
              )
          : client.from("favorites").delete().eq("song_id", songId),
      );
    },

    createRoom: async () => toRoom(roomRowSchema.parse(await data(client.rpc("create_room")))),

    joinRoom: async (roomId) =>
      toRoom(roomRowSchema.parse(await data(client.rpc("join_room", { room_id: roomId })))),

    // RLS returns no rows to a non-member. !inner and the filter drop a song unpublished while queued:
    // the admin, as host, could read it, and it isn't a published song.
    listQueue: async (roomId) => {
      const rows = await data(
        client
          .from("queue_items")
          .select(`id, song:songs!inner(${columns(publishedSongRowSchema)})`)
          .eq("room_id", roomId)
          .not("song.published_at", "is", null)
          .order("created_at")
          .order("id"),
      );
      const items = z.array(queueEntryRowSchema).parse(rows);
      const coverUrl = await coverUrls(items.map((item) => item.song));
      return items.map((item) => toQueueItem(item, coverUrl));
    },

    // added_by defaults to auth.uid(); the insert policy checks the membership and the song.
    addToQueue: async ({ roomId, songId }) => {
      await data(client.from("queue_items").insert({ room_id: roomId, song_id: songId }));
    },

    removeFromQueue: async (queueItemId) => {
      await data(client.from("queue_items").delete().eq("id", queueItemId));
    },
  };
};

/** The app's Api: a browser client that keeps the session in localStorage (D45). */
// Reading `localStorage` throws when the browser blocks site data; then URLs are signed every time.
const browserStorage = (): UrlStorage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

export const connectSupabase = (url: string, publishableKey: string): Api =>
  createSupabaseApi(
    // PKCE: Google sends back a one-time code, not the tokens, so no token lands in the URL or history.
    // oxlint-disable-next-line typescript/no-unsafe-argument -- no generated DB types, so the client is `any`-typed; zod parses every row (dto.ts)
    createClient(url, publishableKey, { auth: { flowType: "pkce" } }),
    // A wrapper: fetch called as a method of another object throws "Illegal invocation".
    (path, init) => fetch(path, init),
    browserStorage(),
  );
