# D78: The signed-in user's Google name and photo

- **Status:** decided (Sam: "full name is fine, photo in header OK") · 2026-11-19
- **Tags:** auth, frontend, security, images
- **Code:** `packages/supabase-api/src/dto.ts` (`userMetadataSchema`), `packages/supabase-api/src/mappers.ts`
  (`toProfile`), `apps/web/src/components/avatar.tsx`, `apps/web/src/songs/greeting.tsx`,
  `apps/web/src/ui/account-menu.tsx`, `apps/web/public/_headers`
- **Related:** D16, D21, D45, D50, D66, D67

## Decision

1. **Source:** the session's `user_metadata`, which Google fills at sign-in: `full_name` and `avatar_url`.
   `getCurrentProfile` parses it with zod and adds `name` and `avatarUrl` (both nullable) to `Profile`. No table
   column, no migration.
2. **Lenient parse:** a missing or bad value (blank name, a photo URL that isn't https) becomes `null`. It never
   blocks sign-in. Test users (D45) have no metadata, so they get `null`.
3. **The full name, as Google gives it:** "Hi <mark>Sam Doan</mark>," above the home page's title. We don't cut
   a first name.
4. **The photo** sits in the header's Account button and at the top of the Account popover, next to the full
   name. No photo, or it fails to load: the name's first letter on Memphis yellow; no name either: the person icon.
5. **CSP and privacy:** `img-src` allows `https://lh3.googleusercontent.com`. The image has
   `referrerpolicy="no-referrer"` (Google refuses some requests with a Referer) and `alt=""` (the name or the
   button's label says who it is).

## Why

The app feels personal, and Google already gives both values: reading them from the session costs no request
and no schema change. The full name is correct for every name order: in "Nguyễn Văn An" the first word is the
family name, so a cut "first name" would greet the wrong part.

## Rejected

- **A `display_name` / `avatar_url` column on `profiles`** (copied by a trigger): only needed when other users
  must see the name (for example, room members). Nobody asked for that yet.
- **Cutting a first name:** wrong for Vietnamese names (see Why).

## Consequences

- One more third party (Google's photo host) on every signed-in page.
- The fake has names but no photos: dev and tests show the first letter.
- If rooms ever show members' names, this moves into a table (and RLS decides who sees them).
