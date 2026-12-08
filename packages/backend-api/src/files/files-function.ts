import { z } from "zod";
import { supabaseSongAccess } from "../supabase/song-access";
import { handleSign, handleUpload, type FilesDeps } from "./files-handler";
import { createR2Signer, r2ConfigSchema } from "./r2-sign";

// The Pages Functions in apps/web/functions/api/files/ (D81). They only pass the request on: the logic
// and its tests are here, next to the rest of the backend.

/** The part of a Pages Function's context we use. `env`: the variables set in the Pages project. */
type FunctionContext = { request: Request; env: unknown };

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const depsFrom = (env: unknown): FilesDeps => {
  const supabase = supabaseEnvSchema.parse(env);
  return {
    accessFor: supabaseSongAccess(supabase.SUPABASE_URL, supabase.SUPABASE_PUBLISHABLE_KEY),
    sign: createR2Signer(r2ConfigSchema.parse(env)),
  };
};

export const signFunction = ({ request, env }: FunctionContext) =>
  handleSign(request, depsFrom(env));

export const uploadFunction = ({ request, env }: FunctionContext) =>
  handleUpload(request, depsFrom(env));
