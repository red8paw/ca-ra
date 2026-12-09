# Player: look and lyrics

What the player shows. The sound is in [`player-audio.md`](player-audio.md).

## D40 · The synced lyrics format lives in lyrics-core

- Code: `packages/lyrics-core/src/synced-lyrics.ts`.
- `lyrics-core` owns the `karaoke.json` format (v2.0, `docs/custom-lyrics-json.md` in `ca-ra-legacy`): the zod schema,
  its types, the timeline logic and the canvas renderer. `backend-api` only returns the URL.
- The schema parses only what the player uses (`version`, `words`, `lines`) and keeps other top-level fields (metadata, breaks).
  It checks what the timeline relies on: each line's word range exists, lines are sorted by start. Add a field when a
  feature needs it (`breaks`, `type` for duets).
- **Why:** the format and its reader change together; `lyrics-core` stays pure TypeScript, easy to test.
- **Rejected:** the schema in `backend-api` (the pure package would depend on the backend one).

## D41 · The word highlight runs a little ahead of the timestamps

- Code: `packages/lyrics-core/src/timeline.ts`, `apps/web/src/player/lyrics/lyrics-canvas.tsx`.
- A word wipes from its `start` to its `end`, moved earlier by the **Highlight early** lead (D55): Off, 100, 200
  (default) or 400 ms. The lead moves the whole lyrics clock, so line changes and countdown dots move with it. A word
  with no duration (`start >= end`) wipes in 0.1 s. The pitch-shift delay is subtracted too (D57).
- **Seeking ignores the lead** (Sam): a click on a line, or ↑ / ↓, plays from the line's `start`, so the first word
  is already one lead into its wipe. Intended, not a gap: the seek stays simple, and only the drawing knows the lead.
- **Why:** the alignment puts each word where the voice starts it, and a singer reacts to the highlight ~200 ms
  late, so an exact highlight felt too fast to sing. With a Bluetooth speaker (150–250 ms late), pick Off or 100:
  the speaker already adds a lead. Off shows the alignment exactly. Zero-length words exist (bracketed backing vocals, a word after a break or before a
  held note); without a rule the progress divides by zero.
- **Rejected:** a lead on each line's first word only (more code, and the first wipe is slower than the rest); 500 ms
  by default (in a fast song the highlight runs ~2 words ahead of the voice); a slider (the other settings are
  segments; small steps are hard on a phone); guessing which words the alignment placed too early.

## D52, D69, D70 · Layout, controls and lyrics

- Code: `apps/web/src/player/` (`player-page.tsx`, `player.tsx`, `song-actions.tsx`, `lyrics/lyrics-canvas.tsx`,
  `controls/`: `playback-controls.tsx`, `fullscreen-button.tsx`, `shortcuts-button.tsx`, `use-media-session.ts`),
  `apps/web/src/components/controls.ts`, `apps/web/src/index.css`, `packages/lyrics-core/src/renderer.ts`, `layout.ts`.
- **One look with the app** (Sam): the player follows the theme (light, dark, system) and sits on the Memphis paper
  with its dots (D66), with the site header, at the site's `max-w-6xl` width.
- **Layout:** from 768 px, a fixed first column (the cover, 280 px, aligned with the header logo; title, artist, star,
  copy link) and the lyrics with the controls in the rest. One column on phones.
- **Cover:** the album's square cover (D50), in an ink frame with a hard shadow.
- **Controls are Memphis:** a round pink Play that presses like the other buttons, a pink time slider, the sound
  switch and Key as segment groups, square `iconButton`s, popovers with an ink frame and a hard shadow, errors as
  `Alert`s with a next step. They read the audio's `timeupdate` (~4 per second), so React re-renders only them.
- **Star and copy link** next to the title. The star is a favourite (D53).
- **Lyrics** move like Apple Music's lyrics view (the reference video, https://youtu.be/gp5JrcqhmMw, read frame by
  frame): one font size and weight for every line; left-aligned by default; sung text in the sung colour (default
  ink); unsung text `--color-ink-faint` (4.5:1 or more on the paper in both themes). No `plus-lighter` blend: on light
  paper it turns every colour white.
  - **Soft word wipe:** each word fills left to right with a soft gradient edge, on its timestamps (D41). Sung words
    don't lift.
  - **Countdown dots:** a pause of 4 s or more (and the intro) shows 3 dots in the next line's place. Each fades from
    faint to full in turn, splitting the pause in three; no pulse, no size change.
  - **Line change:** the current line sits high (its top at 20% of the canvas). The list scrolls up in 0.5 s, starting
    0.25 s early; each lower line starts 50 ms later. The finished line fades as it leaves. Lines fade towards the
    bottom edge (a CSS mask).
  - Everything is computed from the audio time, so seeking and pausing need no state.
- **The canvas reads the colour tokens** through `color` (only a colour property resolves `light-dark()`) when it builds
  its renderer, so a theme change builds a new one. It is `forced-color-adjust: none`, or Windows high contrast would
  hide the lyrics.
- **Keys and extras:** Space plays / pauses, ← / → seek 5 s, ↑ / ↓ jump between lines, a click on a line sings from
  it. A shortcuts list, full screen (D75), and the song on the lock screen (Media Session). After a mouse click a
  player button gives up focus, so the next Space plays.
- **Rejected:** a player dark in every theme (it looked like another app); PixiJS (a big library for one background);
  a wider player page (Sam keeps one width).

## D55 · Lyrics settings on this device; fonts self-hosted

- Code: `apps/web/src/player/` (`settings/karaoke-settings.ts`, `settings/karaoke-settings-button.tsx`,
  `lyrics/lyrics-fonts.ts`),
  `apps/web/src/components/popover-button.tsx`.
- **Settings:** font; size S / M / L / XL (×0.8, ×1, ×1.25, ×1.5 of the size the canvas gives, D76); left or centred;
  sung colour: White (stored `white`, draws ink), Teal (`--color-lyrics-teal`), or the accent (pink); highlight
  early Off / Less / Normal / More (stored `0` / `100` / `200` / `400` ms, D41); background Moving / Still (D72).
- **Saved on this device** (`localStorage`, key `ca-ra.karaoke`), parsed with zod: each bad value falls back on its own
  (an old `cream` becomes White). A phone and a TV want different sizes.
- **One store for the page** (`useSyncExternalStore`): the lyrics and the background change together.
- **Live:** a "Lyrics settings" popover at the bottom corner, no backdrop, so the lyrics change next to it. A change
  builds a new renderer (rare).
- **Fonts:** Default (League Spartan, the app's font; stored `system` so old settings work), Be Vietnam Pro, Nunito,
  Montserrat, Lexend, Playfair Display, Dancing Script. All have Vietnamese letters, self-hosted with Fontsource (CSP
  `font-src 'self'`, no call to Google). A font loads only when picked; the canvas waits for its files
  (`document.fonts.load` with the lyrics' text, so only the needed subsets download) and keeps the old font meanwhile.
- **Rejected:** Google Fonts CDN (CSP, visitors' IPs to Google, many fonts lack Vietnamese); font files in the repo;
  settings in the profile (a migration; devices differ); a countdown on / off setting; a Calm motion speed.

## D72 · The background: Memphis shapes in the cover's colours, drifting

- Code: `apps/web/src/player/background/` (`song-background.tsx`, `song-colors.ts`, `confetti.ts`), `apps/web/src/components/`
  (`memphis-shapes.tsx`, `confetti-shapes.ts`), `apps/web/src/index.css` (`drift`). Sam, from screenshots.
- **Shapes:** a big circle, triangle, stripes and zigzag at the edges, and 4–7 small shapes (diamond, star, moon, sun,
  plus, ring, lightning, pencil; 30–50 px) in 10 fixed free spots, never behind text or controls. On a phone only the
  circle (no other free space). Below 1280 px the side spots hide.
- **Colours from the cover:** the 24 × 24 px cover's pixels go into coarse bins; the four biggest give the big
  shapes (greys skipped, hues under 30° apart count once), each with Memphis brightness:
  `oklch(from rgb(…) 0.78 max(c, 0.14) h)`. Fewer hues → the main one turned by 90°, 180°, 270°. Small shapes take one
  of the four. Defaults (yellow, aqua, coral, ink stripes) only when the cover fails or has no colour (the NAS sends CORS headers, so the canvas can read it, D81).
- **Stable:** small-shape picks are seeded by the song id.
- **Motion:** they drift all song long (CSS `translate` / `rotate`, no frame loop). The Background setting (Moving /
  Still) is the pause control (WCAG 2.2.2); nothing moves with reduced motion.
- CSS relative colour needs Chrome 119, Safari 18, Firefox 128; older browsers show the shapes without colour.
- **Rejected:** still shapes or colour only (Sam wanted motion); colours snapped to the palette (too alike) or the
  cover's real colours (muddy); small shapes anywhere or new on each visit; unsung lyrics in the cover colour.

## D75 · Full screen shows the song only

- Code: `apps/web/src/player/` (`controls/fullscreen-button.tsx`, `player-page.tsx`), `apps/web/src/index.css` (`fullscreen`, `wide`
  variants), `apps/web/src/rooms/room-page.tsx`.
- Full screen is the song's `<article>`, not the page: the cover row (cover, title, star, link) on top, the
  lyrics in the height left, and the time with play / pause. No header, sound, Key, settings or room panel. Width stays
  `max-w-6xl`.
- Escape leaves it (no exit button). A room stays in full screen from song to song: only the player inside restarts.
- No landscape lock (Claude's recommendation): in landscape a phone shows ~1 line, in portrait ~8. iPhone Safari has
  no page full screen anyway.
- **Rejected:** the whole page in full screen; an exit button; `screen.orientation.lock` (Android only).

## D76 · The lyrics size comes from the canvas's width and height

- Code: `packages/lyrics-core/src/renderer.ts` (`resize`).
- Font size = min(**width ÷ 20** (~38 letters a row), **height ÷ 10** (~5 lines)), at least 20 px, then × the size
  setting (D55). No maximum.
- Measured at M: song page on a laptop (776×480) 39 px; full screen laptop (1152×568) 57 px; TV (1152×848) 58 px; phone
  (358×506) 20 px.
- **Why:** full screen gets bigger text by itself, with no special case. The width limit keeps long Vietnamese lines
  from breaking; the height limit keeps the next line on a short screen.
- **Rejected:** width ÷ 16 (Vietnamese lines broke in 2 on a TV); width only, max 44 px; a separate full-screen size.
