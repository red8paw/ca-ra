import { languages } from "@ca-ra/supabase-api";
import { expect, test } from "vitest";
import { guessSongInfo } from "./guess-song-info";
import { samples } from "./guess-song-info.samples";

// Videos guessed fully right (title, artist and language), out of 100 per language. A known miss doesn't fail
// the test; a change that breaks more videos does. Raise a floor when the guess gets better.
const floors = { vi: 68, en: 92 };

// Capitals and spaces are the admin's quick fix; words aren't.
const same = (a: string, b: string) =>
  a.toLowerCase().replace(/\s+/g, " ").trim() === b.toLowerCase().replace(/\s+/g, " ").trim();

test.each(languages)(
  "%s: the guess is right for at least the floor of 100 real videos",
  (language) => {
    const misses = samples
      .filter((sample) => sample.language === language)
      .map((sample) => ({
        sample,
        guess: guessSongInfo({ title: sample.videoTitle, channel: sample.channel }),
      }))
      .filter(
        ({ sample, guess }) =>
          !same(guess.title, sample.title) ||
          !same(guess.artist, sample.artist) ||
          guess.language !== sample.language,
      )
      .map(
        ({ sample, guess }) =>
          `${sample.videoTitle} · ${sample.channel}\n  want ${sample.title} / ${sample.artist} (${sample.language})` +
          `\n  got  ${guess.title} / ${guess.artist} (${guess.language})`,
      );
    expect(100 - misses.length, misses.join("\n")).toBeGreaterThanOrEqual(floors[language]);
  },
);
