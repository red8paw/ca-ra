# D04: Vite + React SPA, not Next.js

- **Status:** decided · 2026-11-12
- **Tags:** stack, frontend
- **Code:** `apps/web`
- **Related:** D06b

## Decision

A client-side React app built with Vite, in strict TypeScript.

## Why

The heavy parts run in the browser: audio, AudioWorklet, WASM, canvas. No page needs SEO or server rendering. It keeps the focus on React and the browser, not on RSC, Suspense streaming and server actions.

## Rejected

Next.js App Router (used in v1).

## Consequences

All server logic lives in Supabase (D06b).
