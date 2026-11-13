# D34: Code style: Prettier, `type` only, arrow functions only

- **Status:** decided · 2026-11-13
- **Tags:** tooling, style
- **Code:** `.prettierrc.json`, `.oxlintrc.json`, `AGENTS.md`
- **Related:** D27

## Decision

Prettier: `printWidth` 100, double quotes, semicolons, trailing commas everywhere. `type`, not `interface`. Arrow functions, not `function`. Function-typed members as properties.

## Why

Sam's preference for readability. Enforced by lint, not by memory.

## Rejected

—

## Consequences

Exceptions where the language needs the other form (declaration merging, generators, overloads, classes): see AGENTS.md.
