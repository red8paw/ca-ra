import { songIds } from "../fake/seed";

// D46: the test songs keep their files on the NAS. They were uploaded once, and the tests only read
// them: the NAS can't delete, so a test that wrote would leave files behind. CI's key is read-only.
// To upload them again, with a key that can write (song-library's .env):
//   for each path below: printf 'test <path>' | aws s3 cp - s3://<bucket>/<path>

/** The E2E songs (D45), apart from the contract tests' (songIds), so CI's two jobs never meet. */
export const e2eSongIds = { published: "XXE2E2600001", unpublished: "XXE2E2600002" };

/** A song's files, as song-library uploads them (D83). */
export const songFiles = (songId: string) => ({
  original_audio_path: `${songId}/original.m4a`,
  instrumental_path: `${songId}/instrumental.m4a`,
  vocals_path: `${songId}/vocals.m4a`,
  synced_lyrics_path: `${songId}/karaoke.json`,
  cover_path: `${songId}/cover.jpg`,
});

/** Every test file and its content. */
export const testFiles: Record<string, string> = Object.fromEntries(
  [...Object.values(songIds), ...Object.values(e2eSongIds)]
    .flatMap((songId) => Object.values(songFiles(songId)))
    .map((path) => [path, `test ${path}`]),
);
