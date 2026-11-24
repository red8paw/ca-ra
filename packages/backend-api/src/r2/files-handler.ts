import { z } from "zod";
import { ApiError, type ApiErrorCode } from "../api";
import { signedUrlSeconds } from "../supabase/signed-urls";
import type { SignR2 } from "./r2-sign";

// The Pages Function's logic: the same two rules the Supabase Storage policies had (D10).
// Read: a file of a song the user can see. Upload: admins add new karaoke-*.json files, nothing else.

/** What the signed-in user can see, by RLS. Real: Supabase with the user's token; tests: a fake. */
export type SongAccess = {
  /** Of the given ids, the songs the user can see. */
  visibleSongIds: (songIds: string[]) => Promise<string[]>;
  isAdmin: () => Promise<boolean>;
};

export type FilesDeps = {
  /** Built per request: RLS needs the user's own token. */
  accessFor: (token: string) => SongAccess;
  sign: SignR2;
  now?: () => number;
};

// An upload starts right after signing; a short link limits what a leaked one can do.
const uploadSeconds = 5 * 60;

// <song id>/<file name>: one folder level, no "..", and the folder is the song (D10).
const filePathSchema = z
  .string()
  .regex(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\/[\w-][\w.-]*$/, "Not a song file path");

const songIdOf = (path: string) => path.slice(0, path.indexOf("/"));

const signBodySchema = z.object({
  paths: z.array(filePathSchema).min(1).max(10),
  seconds: z.number().int().positive().max(signedUrlSeconds),
});

const uploadBodySchema = z.object({ songId: z.uuid() });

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

const parseBody = async <T>(request: Request, schema: z.ZodType<T>): Promise<T> => {
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_input", body.error.message);
  return body.data;
};

/** POST { paths, seconds } → { urls: { [path]: url } }: read links for files of songs the user can see. */
export const handleSign = (request: Request, deps: FilesDeps) =>
  respond(async () => {
    const token = requireToken(request);
    const { paths, seconds } = await parseBody(request, signBodySchema);
    const songIds = [...new Set(paths.map(songIdOf))];
    const visible = new Set(await deps.accessFor(token).visibleSongIds(songIds));
    // RLS hides a song the user may not see, so "hidden" and "no such song" look the same.
    if (!songIds.every((songId) => visible.has(songId))) throw new ApiError("not_found");
    const urls = await Promise.all(
      paths.map(async (path) => [path, await deps.sign("GET", path, seconds)] as const),
    );
    return Response.json({ urls: Object.fromEntries(urls) });
  });

/** POST { songId } → { path, url }: an admin's upload link for a new word timings file. */
export const handleUpload = (request: Request, deps: FilesDeps) =>
  respond(async () => {
    const token = requireToken(request);
    const { songId } = await parseBody(request, uploadBodySchema);
    const access = deps.accessFor(token);
    if (!(await access.isAdmin())) throw new ApiError("forbidden");
    if ((await access.visibleSongIds([songId])).length === 0) throw new ApiError("not_found");
    // D29, D51: the server picks a new name per edit, so an upload can never replace a file.
    const path = `${songId}/karaoke-${(deps.now ?? Date.now)()}.json`;
    return Response.json({ path, url: await deps.sign("PUT", path, uploadSeconds) });
  });
