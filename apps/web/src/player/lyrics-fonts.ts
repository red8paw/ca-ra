import { useEffect, useState } from "react";

export const lyricsFonts = [
  "system",
  "be-vietnam-pro",
  "nunito",
  "montserrat",
  "lexend",
  "playfair-display",
  "dancing-script",
] as const;
export type LyricsFont = (typeof lyricsFonts)[number];

// D55: Google Fonts with Vietnamese letters, self-hosted by Fontsource. Each `import()` is its own CSS chunk,
// so only the picked font is fetched. Names are the fonts' own, not translated.
export const fonts: Record<
  Exclude<LyricsFont, "system">,
  { name: string; family: string; load: () => Promise<unknown> }
> = {
  "be-vietnam-pro": {
    name: "Be Vietnam Pro",
    family: '"Be Vietnam Pro"',
    load: () => import("@fontsource/be-vietnam-pro/700.css"),
  },
  nunito: {
    name: "Nunito",
    family: '"Nunito Variable"',
    load: () => import("@fontsource-variable/nunito/wght.css"),
  },
  montserrat: {
    name: "Montserrat",
    family: '"Montserrat Variable"',
    load: () => import("@fontsource-variable/montserrat/wght.css"),
  },
  lexend: {
    name: "Lexend",
    family: '"Lexend Variable"',
    load: () => import("@fontsource-variable/lexend/wght.css"),
  },
  "playfair-display": {
    name: "Playfair Display",
    family: '"Playfair Display Variable"',
    load: () => import("@fontsource-variable/playfair-display/wght.css"),
  },
  "dancing-script": {
    name: "Dancing Script",
    family: '"Dancing Script Variable"',
    load: () => import("@fontsource-variable/dancing-script/wght.css"),
  },
};

// D70: "system" (shown as Default; the stored value keeps its old name) is the page's font, League Spartan. main.tsx
// loads its CSS; the canvas still waits for the files.
const pageFont = { family: '"League Spartan Variable"', load: () => Promise.resolve() };

/**
 * The CSS font family for the lyrics canvas once its files are loaded ("" = the page's font). Until then, and
 * while the next font loads, the last one stays: the lyrics are never blank. A canvas doesn't redraw when a font
 * arrives, so it must wait for the font.
 */
export const useLyricsFontFamily = (font: LyricsFont, text: string) => {
  const [family, setFamily] = useState("");
  useEffect(() => {
    let current = true;
    const load = async () => {
      const { family, load } = font === "system" ? pageFont : fonts[font];
      await load();
      // `text`: only the subsets the lyrics use (Latin, Vietnamese) are downloaded.
      await document.fonts.load(`700 1em ${family}`, text);
      return family;
    };
    load().then(
      (loaded) => current && setFamily(loaded),
      // An offline chunk: the page's font.
      () => current && setFamily(""),
    );
    return () => {
      current = false;
    };
  }, [font, text]);
  return family;
};
