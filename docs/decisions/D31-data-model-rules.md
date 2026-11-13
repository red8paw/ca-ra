# D31: Data model rules

- **Status:** partly superseded by D35 (requests, song lifecycle, profiles) · 2026-11-13
- **Tags:** data, auth, security, admin
- **Code:** `packages/supabase-api/src/dto.ts`, `domain.ts`
- **Related:** D26, D28

## Decision

Sign-in is required for everything. A song request is a YouTube link only. A song row is created on approval with `status` `processing` → `ready`. Artist is a text column. UUID ids plus a unique `youtube_video_id`. Thumbnails come from YouTube's image URL. No `originalKey`.

## Why

The pipeline needs a YouTube video, and its id stops duplicates. Title and artist come from the YouTube title when possible; otherwise the admin fills them in on approval (the lyric finder needs them). No feature needs artist pages, stored thumbnails or a musical key.

## Rejected

A public catalog for signed-out users; title + artist requests with votes; an artists table.

## Consequences

RLS: every read needs `authenticated`; users see only `ready` songs. A ready song must have a duration and all file paths (check constraint, mirrored in the DTO). Open: who reads the YouTube title (browser oEmbed or the worker).
