import { z } from "zod";
import { supabaseSongAccess } from "../supabase/song-access";
import { handleSign } from "./files-handler";
import { createS3Signer, s3ConfigSchema } from "./s3-sign";

// The Pages Function in apps/web/functions/api/files/ (D81). It only passes the request on: the logic
// and its tests are here, next to the rest of the backend.

/** The part of a Pages Function's context we use. `env`: the variables set in the Pages project. */
type FunctionContext = { request: Request; env: unknown };

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

export const signFunction = ({ request, env }: FunctionContext) => {
  const supabase = supabaseEnvSchema.parse(env);
  return handleSign(request, {
    accessFor: supabaseSongAccess(supabase.SUPABASE_URL, supabase.SUPABASE_PUBLISHABLE_KEY),
    sign: createS3Signer(s3ConfigSchema.parse(env)),
  });
};
