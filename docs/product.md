# Product

ca-ra is a karaoke web app for Vietnamese and English songs: search → play the instrumental → sing with synced
lyrics on a canvas. Songs come from a Python pipeline (download, vocal separation, lyric alignment).

v2 is a rewrite from the v1 PRD (`docs/overall-prd.md` in the `ca-ra-legacy` repo), cut down to what is below.
Technical decisions are in [`decisions/`](decisions/README.md).

## Core flows

1. Sign in (Google).
2. Search for a song, by title or artist; by lyrics later, on the server (deferred, D61).
3. Play: instrumental + synced lyrics on a canvas.
4. Switch to the original sound (with vocals).
5. Pitch shift.
6. Star favourite songs; they show in a row on the home page (D53).
7. Sing together: a room with one shared queue; everyone adds songs, the host's screen plays them (D62).

Admin: approve song requests or add a song from a YouTube link, follow each song through the pipeline (audio → lyrics → alignment), fix what failed
(retry, stop, edit title / artist, type lyrics), re-tap the word timings of a wrong line (D51), review and publish
(D35).

## Scope (PRD review, 2026-11-13)

| PRD item                                    | v2                                                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 500 curated songs                           | Low priority (Sam, 2026-11-16): ~30 real songs; up to 5,000 generated songs test search (D44, D60). |
| Search                                      | Kept, as a showcase (see Priorities).                                                               |
| Instrumental + synced lyrics on canvas      | Kept. Highest priority.                                                                             |
| Pitch shift                                 | Kept. What makes ca-ra more than a YouTube karaoke video (D57).                                     |
| Themes                                      | Light, dark and system, in the Memphis look (D54, D66). No theme presets.                           |
| Google OAuth                                | Google-only (D16).                                                                                  |
| Mixpanel, AdSense                           | Cut. Error tracking later instead (D15).                                                            |
| English + Vietnamese UI                     | Kept (D13).                                                                                         |
| Cloudflare R2 storage                       | Replaced by Supabase Storage, a private bucket (D10, D65).                                          |
| Lyrics as `.ass` files                      | Replaced by the custom JSON format (`docs/custom-lyrics-json.md` in `ca-ra-legacy`).                |
| Data model                                  | Requests, songs, jobs (D35); no `spotifyId`, no `originalKey`; Supabase Auth + `profiles.role`.     |
| Admin lyric sync                            | Admin song review, and re-tapping one line's timings (D51).                                         |
| Performance requirements                    | Kept as the performance budget (below).                                                             |
| Monetisation, analytics plan, legal, phases | Cut.                                                                                                |
| Quality standards                           | Raised: unit + component + E2E tests, all in CI (D32, D33).                                         |

## Priorities (high → low)

The build order. All of it is built (2026-11-19) except error tracking. Next: alignment quality.

1. **Player:** instrumental + synced lyrics on canvas; switch to the original sound; **pitch shift** (WASM +
   AudioWorklet, D57).
2. **Search:** Vietnamese normalisation (`đ → d`, strip accents), typo tolerance and ranking, a responsive input, the
   query in the URL, combobox keyboard and ARIA, match highlighting without `innerHTML`, "no results → request
   this song", table-driven unit tests.
3. **Auth, roles, RLS and CSP**, with E2E tests for signed-out, user and admin.
4. **i18n** (EN / VI) and the **themes** (light, dark, system).
5. **Admin:** songs, song requests, job status.
6. **Admin lyric-sync editing** (D51); error tracking (later, D15).

## Performance budget

- Audio starts in < 3 s on 4G.
- Lyrics in sync within ±100 ms.
- 60 fps on budget phones (check with 6× CPU throttling).
- CLS < 0.1.

## Lessons from v1 (don't repeat)

- React state set in the `requestAnimationFrame` loop → the whole player page re-rendered 60 times a second.
  Keep playback time in a ref / the audio clock; the canvas draws in its own loop; React state only for UI changes.
- A canvas resize effect depended on a draw function rebuilt every frame → `getBoundingClientRect()` and a canvas
  reallocation every frame. Use a `ResizeObserver`; resize only when the size changes; cache layout.
- One 322-line hook mixing the audio graph, transport, pitch and analytics.
- Highlighting by word text: a word that appears twice in a line lit up twice. Highlight by `wordIndex`.
- Supabase rows cast with `as`, no validation. No RLS policies.

## Open questions

- **Alignment quality:** pile-ups at backing vocals; the plan is in [`alignment.md`](alignment.md).
- **D61:** lyrics search, deferred; it will run on the server.
- **D60:** virtualize the admin song list (measured: slow at 5,000 songs; the real catalogue is about 30).
- **D62:** the host plays on one device: a second device signed in as the host plays too.
- **D33:** E2E runs in Chromium only; WebKit (iOS Safari audio) is checked by hand ([`manual-tests.md`](manual-tests.md)).
- **D65:** Supabase's free egress (5 GB a month): each new listener downloads each song once. Supabase Pro if real
  users come.
