import {
  createClient,
  type PostgrestError,
  type PostgrestSingleResponse,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { z } from "zod";
import { ApiError, apiErrorCodes, type Api, type ApiErrorCode } from "../api";
import {
  adminSongRowSchema,
  jobRowSchema,
  openRequestRowSchema,
  playbackFilesRowSchema,
  profileRowSchema,
  publishedSongRowSchema,
  favoriteRowSchema,
  queueEntryRowSchema,
  roomRowSchema,
  songRequestRowSchema,
  songRowSchema,
  userMetadataSchema,
} from "../dto";
import {
  toAdminSong,
  toJob,
  toOpenRequest,
  toProfile,
  toQueueItem,
  toRoom,
  toSong,
  toSongRequest,
} from "../mappers";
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
export type FilesFetch = (
  path: "/api/files/sign" | "/api/files/upload",
  init: RequestInit,
) => Promise<Response>;

const signResponseSchema = z.object({ urls: z.record(z.string(), z.url()) });
const uploadResponseSchema = z.object({ path: z.string(), url: z.url() });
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
): Api => ({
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
  listSongs: async () => {
    const rows = await data(
      client
        .from("songs")
        .select(columns(publishedSongRowSchema))
        .not("published_at", "is", null)
        // INTERVIEW: the fake doesn't sort and no contract test checks order: an example of drift the tests don't cover.
        .order("published_at"),
    );
    // INTERVIEW: READS are parsed: a bad row throws here (a ZodError, not an ApiError) → the query fails → the UI shows its error state. No log service yet.
    return z.array(publishedSongRowSchema).parse(rows).map(toSong);
  },

  getSong: async (id) => {
    const row = await data(
      client
        .from("songs")
        .select(columns(publishedSongRowSchema))
        .eq("id", id)
        .not("published_at", "is", null)
        .maybeSingle(),
    );
    return toSong(publishedSongRowSchema.parse(found(row, `Song ${id}`)));
  },

  // RLS returns no row for a song the user can't see; the files Function follows the same rule.
  getPlaybackSources: async (songId) => {
    const row = await data(
      client.from("songs").select(columns(playbackFilesRowSchema)).eq("id", songId).maybeSingle(),
    );
    const files = playbackFilesRowSchema.safeParse(found(row, `Song ${songId}`));
    if (!files.success) throw new ApiError("conflict", "Song files are not ready");
    const sign: Sign = async (paths, seconds) =>
      signResponseSchema.parse(
        await postFiles(client, filesFetch, "/api/files/sign", { paths, seconds }),
      ).urls;
    // D65: the same URL as last time when we have one, so the browser plays the song from its cache.
    const url = await signWithReuse(Object.values(files.data), sign, storage);
    return {
      originalUrl: url(files.data.original_audio_path),
      instrumentalUrl: url(files.data.instrumental_path),
      syncedLyricsUrl: url(files.data.synced_lyrics_path),
    };
  },

  // requested_by defaults to auth.uid(); the insert policy rejects anyone else.
  requestSong: async (youtubeVideoId) => {
    const row = await data(
      client
        .from("song_requests")
        .insert({ youtube_video_id: youtubeVideoId })
        .select(columns(songRequestRowSchema))
        .single(),
    );
    return toSongRequest(songRequestRowSchema.parse(row));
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
            .upsert({ song_id: songId }, { onConflict: "user_id,song_id", ignoreDuplicates: true })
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
    return z.array(queueEntryRowSchema).parse(rows).map(toQueueItem);
  },

  // added_by defaults to auth.uid(); the insert policy checks the membership and the song.
  addToQueue: async ({ roomId, songId }) => {
    await data(client.from("queue_items").insert({ room_id: roomId, song_id: songId }));
  },

  removeFromQueue: async (queueItemId) => {
    await data(client.from("queue_items").delete().eq("id", queueItemId));
  },

  listOpenRequests: async () => {
    const rows = await data(
      client
        .from("admin_open_requests")
        .select(columns(openRequestRowSchema))
        .order("request_count", { ascending: false }),
    );
    return z.array(openRequestRowSchema).parse(rows).map(toOpenRequest);
  },

  approveRequest: async ({ youtubeVideoId, title, artist, language }) => {
    const row = await data<unknown>(
      client.rpc("approve_request", { youtube_video_id: youtubeVideoId, title, artist, language }),
    );
    return toAdminSong(adminSongRowSchema.parse(row));
  },

  listAdminSongs: async () => {
    const rows = await data(
      client.from("admin_songs").select(columns(adminSongRowSchema)).order("created_at"),
    );
    return z.array(adminSongRowSchema).parse(rows).map(toAdminSong);
  },

  listJobs: async (songId) => {
    const rows = await data(
      client
        .from("jobs")
        .select(columns(jobRowSchema))
        .eq("song_id", songId)
        .order("created_at", { ascending: false }),
    );
    return z.array(jobRowSchema).parse(rows).map(toJob);
  },

  getSongLyrics: async (songId) => {
    const lyricsRowSchema = songRowSchema.pick({ lyrics: true });
    const row = await data(
      client.from("songs").select(columns(lyricsRowSchema)).eq("id", songId).maybeSingle(),
    );
    return lyricsRowSchema.parse(found(row, `Song ${songId}`)).lyrics;
  },

  updateSongInfo: async ({ songId, title, artist, language }) => {
    await data(client.rpc("update_song_info", { song_id: songId, title, artist, language }));
  },

  saveLyrics: async ({ songId, lyrics }) => {
    await data(client.rpc("save_lyrics", { song_id: songId, lyrics }));
  },

  saveSyncedLyrics: async ({ songId, syncedLyrics }) => {
    // D29, D51: the Function names a new file per edit, so a signed URL's content never changes.
    const upload = uploadResponseSchema.parse(
      await postFiles(client, filesFetch, "/api/files/upload", { songId }),
    );
    // The file goes first, so the song never points to a missing file.
    const put = await fetch(upload.url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(syncedLyrics),
    });
    if (!put.ok) throw new Error(`Upload failed: HTTP ${put.status}`);
    await data(
      client.rpc("save_synced_lyrics", { song_id: songId, synced_lyrics_path: upload.path }),
    );
  },

  retryStep: async ({ songId, step }) => {
    await data(client.rpc("retry_step", { song_id: songId, step }));
  },

  stopJob: async (songId) => {
    await data(client.rpc("stop_job", { song_id: songId }));
  },

  publishSong: async (songId) => {
    await data(client.rpc("publish_song", { song_id: songId }));
  },

  unpublishSong: async (songId) => {
    await data(client.rpc("unpublish_song", { song_id: songId }));
  },
});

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
