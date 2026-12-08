import { createClient } from "@supabase/supabase-js";
import { songRowSchema } from "../dto";
import type { SongAccess } from "../files/files-handler";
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
    };
  };
