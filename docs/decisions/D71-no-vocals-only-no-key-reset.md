# D71: The player drops "Vocals only" and the Key Reset button

- **Status:** decided (Sam, 2026-11-18)
- **Tags:** player, audio, frontend
- **Code:** `apps/web/src/player/player.tsx`, `apps/web/src/player/key-controls.tsx`, `packages/supabase-api/src/api.ts`
  (`PlaybackSources`), `packages/supabase-api/src/dto.ts` (`playbackFilesRowSchema`),
  `packages/supabase-api/src/supabase/supabase-api.ts`, `packages/supabase-api/src/fake/fake-api.ts`
- **Related:** D42, D57, D63, D69

## Decision

1. **Two sounds:** Instrumental (the default) and Original. `PlaybackSources` has no `vocalsUrl`, so the app no
   longer signs a URL for the vocals file.
2. **The vocals file stays:** the worker still makes and uploads it, and the alignment step reads it (D35, D63).
   The `vocals_path` column stays.
3. **Key is three buttons:** − and + (square, 40 px) around "Key 0" / "Key +2" / "Key −1" (−6 … +6). No separate
   "Key" label. The Reset button is gone; a click on the key resets it to 0 instead. On hover and keyboard focus
   the number turns into a reset icon (a phone has no hover: a tap still resets, and − / + undo it). At 0 it looks
   the same, but a click does nothing. Each song still starts in its own key (D57).

## Why

Sam: fewer controls; Vocals only was not needed by singers. Three separate 40 px buttons are easier to hit than
small buttons inside one frame.

## Consequences

- The admin review player loses Vocals only too, which D42 noted as a way to check the alignment against the voice.
  Original still plays the voice with the music.
- The controls row is shorter, so it fits on one line in more widths.
