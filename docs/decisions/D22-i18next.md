# D22: i18next for translations

- **Status:** decided · 2026-11-13
- **Tags:** i18n, frontend
- **Code:** `apps/web/src/i18n`
- **Related:** D13

## Decision

react-i18next.

## Why

The most used option. Typed keys from the English resources.

## Rejected

FormatJS.

## Consequences

Typed keys use declaration merging (`interface CustomTypeOptions`), like D18.

- Catalogs are TypeScript files: `en.ts` is the source, `vi.ts` is typed `typeof en`, so a missing Vietnamese text
  is a type error. Both are bundled (no loading step).
- The language: a saved choice (localStorage), then the browser's languages, then English. A small pure function
  (`pickLanguage`), not `i18next-browser-languagedetector`.
