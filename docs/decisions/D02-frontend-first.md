# D02: Frontend first, thin backend

- **Status:** decided · 2026-11-12
- **Tags:** scope
- **Code:** —
- **Related:** D06b, D28

## Decision

Build and polish the web app first. The backend stays thin.

## Why

The goal of v2 is a frontend that is good and well organised. Backend work is limited to what the frontend needs.

## Rejected

Building backend and frontend at the same depth.

## Consequences

The frontend is built against a fake `Api` first (D28). Supabase is connected later.
