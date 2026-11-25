import { createClient } from "@supabase/supabase-js";
import { profileRowSchema, songRowSchema } from "../dto";
import type { SongAccess } from "../r2/files-handler";
import { data } from "./supabase-api";

/** The files handler's `accessFor`: RLS decides, so each query runs as the user whose token it is. */
export const supabaseSongAccess =
  (url: string, publishableKey: string) =>
  (token: string): SongAccess => {
    const client = createClient(url, publishableKey, { accessToken: async () => token });
    return {
      visibleSongIds: async (songIds) => {
        const rows = await data(client.from("songs").select("id").in("id", songIds));
        return songRowSchema
          .pick({ id: true })
          .array()
          .parse(rows)
          .map((row) => row.id);
      },
      isAdmin: async () => {
        // RLS returns only the user's own profile.
        const row = await data(client.from("profiles").select("role").maybeSingle());
        return profileRowSchema.pick({ role: true }).nullable().parse(row)?.role === "admin";
      },
    };
  };
