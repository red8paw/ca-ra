# D67: Language and theme sit in the header; an Account menu holds the rest

- **Status:** decided (Sam, 2026-11-18)
- **Tags:** frontend, i18n, styling
- **Code:** `apps/web/src/routes/__root.tsx`, `apps/web/src/i18n/language-switch.tsx`, `apps/web/src/ui/theme-button.tsx`,
  `apps/web/src/ui/account-menu.tsx`, `apps/web/src/components/tooltip.tsx`
- **Related:** D13, D54, D66

## Decision

1. **The header, left to right:** the logo, the language switch, the theme button, the Account menu (Start a room
   moved to the home page, D68). Signed out: the logo, the language switch, the theme button.
2. **Language: two codes, `EN | VI`**, the current one filled (a `fieldset` of two pressed buttons). Each button's
   name is the code plus the language in itself ("VI Tiếng Việt").
3. **Theme: one button cycles System → Light → Dark** (D54's three choices). The icon shows the current theme.
4. **Account menu** (a popover, signed in only): "Admin dashboard" (admins only, the only way to the admin pages) and
   Sign out.
5. **Tooltips** on the icon controls: on hover after 300 ms and on keyboard focus; Escape hides them (WCAG 1.4.13).
   The control's accessible name carries the same text.
6. **One row on every phone:** below 360 px the logo shows only the chicken. Hidden text stays for screen readers.
7. **The browser tab:** "Cà Ra", "Cà Ra - Songs", "Cà Ra - Admin", "Cà Ra - [song]" (player and room).

## Why

Two settings behind a Settings button were hard to find and cost a click; a visitor can now switch language on the
sign-in page in one tap. Sam picked the cycle button for the theme.

## Rejected

- **Flags for languages:** a flag is a country, and English has many.
- **One language toggle button:** unclear whether it shows the current language or the next one.
- **A light ⇄ dark toggle:** drops "System" (D54). **Three theme icons side by side:** too wide for a phone header.
- **Admin in the header on wide screens and in the menu on phones:** the same link twice; it now lives in the menu.
- **The native `title` tooltip:** not shown on keyboard focus.

## Consequences

- No tooltip on touch screens; the icons and their accessible names have to be clear on their own.
