# D66: The app looks Memphis; the logo is the chicken in any Memphis colour

- **Status:** decided (Sam, 2026-11-18) · player controls in D69
- **Tags:** styling, frontend, brand
- **Code:** `apps/web/src/index.css`, `apps/web/src/components/` (`controls.ts`, `logo-mark.tsx`, `section-heading.tsx`,
  `memphis-shapes.tsx`, `alert.tsx`, `google-button.tsx`), `apps/web/src/auth/sign-in.tsx`,
  `apps/web/src/routes/__root.tsx`
- **Related:** D20, D52, D54, D55

## Decision

1. **Memphis design** (1980s Memphis Group), from `brand-guide/memphis-design.md`: bold geometric shapes, hard
   offset shadows, tilted cards, stripes, squiggles, confetti dots on a paper background. Built page by page; the
   sign-in page first.
2. **Colours:** the Memphis palette (pink, yellow, teal, periwinkle, coral, aqua) is the same in both themes and is
   for fills, shapes and borders. Text on it is `on-pop` (dark ink, 4.5:1 or more on every one). Text on the paper
   uses `ink`, `ink-muted`, and the `accent` / `danger` / `success` text colours, which keep 4.5:1 in both themes.
3. **Dark mode stays (D54):** a "night paper" (deep navy) with the same bright shapes; shadows and borders use `ink`,
   so they turn light. Tokens stay `light-dark()`.
4. **Logo:** the singing chicken shape only (`LogoMark`, from `brand-guide/logo/c-ra-icon-color.svg`), in any
   Memphis colour. The AI-made logo's orange and navy were random, not brand colours. Next to it, the name "Cà Ra".
5. **Font:** League Spartan (Fontsource, self-hosted like D55): close to Futura and it has Vietnamese letters (Jost,
   the guide's choice, has none).
6. **Interaction:** buttons lift on hover (the hard shadow grows) and press into the page on click; focus is a dashed
   ink ring. Movement only without reduced motion. Decorative motion that starts by itself stops within 5 s
   (WCAG 2.2.2).
7. **Errors say what to do next:** `Alert` has a title (what went wrong), a hint (what to try), and an optional
   action button.
8. **Folder:** shared, visual-only components live in `apps/web/src/components/`.
9. **The player keeps its look (D52):** no dots, the system font (also the lyrics' Default font).
10. **Shared looks** in `components/controls.ts` and `components/`: `field` (ink frame, small shadow),
    `segmentGroup` / `segment` (a row of choices, the current one filled with ink), `SectionHeading` (a coloured
    diamond before an uppercase title). Song cards: the picture in an ink frame that lifts and tilts on hover; search
    matches on a yellow marker. `chip` stays as it was: the player's sound switch uses it (D52).

## Why

The first UI was clean but plain: no shared hover and press feedback, little brand, errors without a next step.
Memphis fits a karaoke app (music, playful, young). Sam picked the dark variant, League Spartan and the folder from
Claude's options.

## Rejected

- **Memphis light only** (drop D54): dark-mode users lose it.
- **Lexend** (installed already): less bold, less 80s. **Baloo 2:** friendlier, less Memphis.
- **Logo orange + navy as the brand colours:** random AI colours (Sam).
- **The bright palette as text colours:** most are below 3:1 on the paper (WCAG AA).

## Consequences

- Token changes are global: every page gets the new font, colours, focus ring and buttons now; each page's layout is
  restyled in its own slice.
- The lyrics setting "accent" sung colour is now pink.
- `index.html`'s `theme-color` follows the system theme only, not a theme picked in the app.
