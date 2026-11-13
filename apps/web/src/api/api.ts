import { createFakeApi } from "@ca-ra/supabase-api/fake";

// D39: the one Api the app uses; the build picks fake or Supabase.
// shortcut: only the fake exists, signed in as a user; add the VITE_API switch with the Supabase Api (auth slice).
export const api = createFakeApi({ signedInAs: "user" });
