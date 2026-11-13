import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { z } from "zod";

// D44: `/?songs=1000` adds made-up songs, to demo and measure search at scale. Read once at startup.
const generatedSongs = z.coerce
  .number()
  .int()
  .min(0)
  .max(5000)
  .catch(0)
  .parse(new URLSearchParams(window.location.search).get("songs"));

// D39: the one Api the app uses; the build picks fake or Supabase.
// shortcut: only the fake exists, signed in as a user; add the VITE_API switch with the Supabase Api (auth slice).
export const api = createFakeApi({ signedInAs: "user", generatedSongs });
