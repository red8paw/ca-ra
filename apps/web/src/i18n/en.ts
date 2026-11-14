// English is the source catalog: its keys type `t()` (D22). `vi.ts` must have the same keys.
export const en = {
  language: { label: "Language" },
  auth: {
    title: "Sign in to sing",
    signIn: "Sign in with Google",
    signInError: "Could not sign in.",
    signOut: "Sign out",
    signOutError: "Could not sign out. Try again.",
    loadError: "Could not check your session.",
  },
  search: {
    label: "Search songs",
    placeholder: "Title or artist",
    results: "Songs",
    noResults: "No songs match “{{query}}”.",
    request: "Request this song",
  },
  songs: {
    loading: "Loading songs…",
    loadError: "Could not load songs.",
  },
  player: {
    loading: "Loading the song…",
    loadError: "Could not load this song.",
    lyrics: "Synced lyrics",
    sound: "Sound",
    sounds: { instrumental: "Instrumental", original: "Original", vocals: "Vocals only" },
  },
};
