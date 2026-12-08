import { z } from "zod";
import { ApiError, type ApiErrorCode } from "../api";
import { isrcPattern } from "../dto";
import { signedUrlSeconds } from "../supabase/signed-urls";
import type { SignS3 } from "./s3-sign";

// The Pages Function's logic (D81): a read link for a file of a song the user can see (RLS).

/** What the signed-in user can see, by RLS. Real: Supabase with the user's token; tests: a fake. */
export type SongAccess = {
  /** Of the given ids, the songs the user can see. */
  visibleSongIds: (songIds: string[]) => Promise<string[]>;
};

export type FilesDeps = {
  /** Built per request: RLS needs the user's own token. */
  accessFor: (token: string) => SongAccess;
  sign: SignS3;
};

// <ISRC>/<file name>: one folder level, no "..", and the folder is the song (D10, D83).
const filePathSchema = z
  .string()
  .regex(new RegExp(`^${isrcPattern}/[\\w-][\\w.-]*$`), "Not a song file path");

const songIdOf = (path: string) => path.slice(0, path.indexOf("/"));

// A page of covers in one call (D50); the client splits longer lists.
export const maxPathsPerSign = 100;

const signBodySchema = z.object({
  paths: z.array(filePathSchema).min(1).max(maxPathsPerSign),
});

const statusByCode: Record<ApiErrorCode, number> = {
  invalid_input: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

// The body is only the code: the browser client turns it back into an ApiError (D28).
const respond = async (run: () => Promise<Response>): Promise<Response> => {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return Response.json({ code: error.code }, { status: statusByCode[error.code] });
  }
};

const requireToken = (request: Request): string => {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) throw new ApiError("unauthenticated");
  return token;
};

/** POST { paths } → { urls: { [path]: url } }: 24-hour read links for files of songs the user can see (D65). */
export const handleSign = (request: Request, deps: FilesDeps) =>
  respond(async () => {
    const token = requireToken(request);
    const body = signBodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new ApiError("invalid_input", body.error.message);
    const songIds = [...new Set(body.data.paths.map(songIdOf))];
    const visible = new Set(await deps.accessFor(token).visibleSongIds(songIds));
    // RLS hides a song the user may not see, so "hidden" and "no such song" look the same.
    if (!songIds.every((songId) => visible.has(songId))) throw new ApiError("not_found");
    const urls = await Promise.all(
      body.data.paths.map(async (path) => [path, await deps.sign(path, signedUrlSeconds)] as const),
    );
    return Response.json({ urls: Object.fromEntries(urls) });
  });
