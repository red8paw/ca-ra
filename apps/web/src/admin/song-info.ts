import { ApiError, languages, type SongInfo } from "@ca-ra/supabase-api";
import { z } from "zod";

const songInfoSchema = z.object({
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  language: z.enum(languages),
});

// D21: form fields are user input. `required` stops empty fields; this also stops blank ones.
export const parseSongInfo = (form: FormData): SongInfo => {
  const info = songInfoSchema.safeParse(Object.fromEntries(form));
  if (!info.success) throw new ApiError("invalid_input");
  return info.data;
};

export const approveErrorKey = (error: Error) => {
  if (!(error instanceof ApiError)) return "admin.requests.approveError";
  if (error.code === "invalid_input") return "admin.songInfo.invalid";
  if (error.code === "conflict") return "admin.requests.conflict";
  return "admin.requests.approveError";
};
