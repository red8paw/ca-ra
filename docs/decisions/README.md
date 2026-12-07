# Decisions

What we chose, why, and what we rejected: **only the rules that are true now.** Product scope, priorities and the
performance budget are in [`../product.md`](../product.md).

**Before changing code a decision covers, read that decision.** If the change goes against it, ask Sam first.
To find one: search this folder for a file path or an ID (code comments cite IDs, e.g. `(D06b)`).

## Rules

- One file per topic; one section per decision, headed by its ID: `## D72 · …`. IDs are stable: code cites them.
  `pnpm lint` fails when the repo cites an ID that has no section (`scripts/check-decision-ids.ts`).
- **A changed decision is edited in place.** Git keeps the old text; don't keep it here.
- **Remove a rule when the code no longer does it.**
- **A new decision** gets the next ID (D79, D80, …) as a new section in the topic it fits. A new file only when no
  topic fits; then add a row below.
- Say who decided when it isn't Sam alone: "Claude's recommendation, accepted".

## Topics

| File                                               | Covers                                                                                                                   | IDs                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| [stack.md](stack.md)                               | Scope, libraries, workspace, hosting, deploy                                                                             | D02 D03 D04 D06 D13 D15 D18 D19 D20 D22 D24 D25 D56 D80 |
| [code-style.md](code-style.md)                     | Why the code style rules (the rules are in AGENTS.md)                                                                    | D27 D34 D37 D38 D79                                     |
| [testing.md](testing.md)                           | Unit, component, E2E and contract tests; the fake's data                                                                 | D30 D32 D33 D39 D44 D45 D46                             |
| [backend-and-security.md](backend-and-security.md) | Supabase, backend-api layers, RLS, SQL practices, song files in R2 and signed URLs                                       | D05 D06b D10 D17 D21 D28 D36 D45 D65 D81                |
| [song-pipeline.md](song-pipeline.md)               | Requests, songs, jobs; the worker; audio format; comparing separation models; the library pipeline; choosing the aligner | D08 D29 D35 D48 D63 D82 D83 D84                         |
| [admin.md](admin.md)                               | Admin pages, filters, re-tap timings, oEmbed guess, add song, song page                                                  | D47 D49 D51 D59 D64 D77                                 |
| [player-audio.md](player-audio.md)                 | Sound switch, key change, autoplay                                                                                       | D42 D57 D58 D71                                         |
| [player-look.md](player-look.md)                   | Lyrics format and highlight, layout, settings, background, full screen, size                                             | D40 D41 D52 D55 D69 D70 D72 D75 D76                     |
| [visual-design.md](visual-design.md)               | Memphis look, themes, header, thumbnails                                                                                 | D50 D54 D66 D67                                         |
| [search-and-lists.md](search-and-lists.md)         | Search, lyrics search (deferred), long lists                                                                             | D23 D43 D60 D61                                         |
| [accounts.md](accounts.md)                         | Google sign-in, name and photo, favourites                                                                               | D16 D53 D78                                             |
| [rooms.md](rooms.md)                               | Rooms, the queue, the home card, the room page                                                                           | D62 D68 D73 D74                                         |

Removed IDs (applied migrations still cite them; don't edit those): D07 (built as D51), D14 (replaced by D54), D26 (replaced by D35, D48), D31 (replaced
by D35, D36). D01, D09 and D11 were about the interview, not the app.
