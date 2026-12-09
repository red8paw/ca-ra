# Accounts: sign-in, roles, profile, favourites

Sessions and RLS are in [`backend-and-security.md`](backend-and-security.md) (D45).

## D16 · Google-only sign-in

- Sign-in is required for everything. The UI offers Google only (the email provider is on for tests, D45). E2E signs
  in without Google: Google blocks automated logins, and tests shouldn't test a third party's page.
- The secret key lives only in CI secrets, the root `.env` (tests) and `services/song-library/.env`, never in the app.
- **Rejected:** email + password in the UI; a public catalogue for signed-out users.

## D47 · The admin role: RLS is the guard; no admin pages yet

- Code: `supabase/migrations` (`profiles.role`, `private.is_admin`), `packages/backend-api/src/domain.ts` (`roles`),
  `fake/fake-api.ts` (`signedInAs`).
- **RLS is the guard:** an admin reads every song, published or not, and gets its files (a preview); a user only
  published songs (contract tests, D46). A new user is a `user`; admins are promoted by hand in SQL (D45).
- **No admin pages yet** (Sam, 2026-12-08): they come back later with a new UX, for editing lyrics and aligning
  again (D35). The app's pages show published songs only, for admins too.
- **The fake app signs in as a user.** The fake Api can still sign in as an admin (`signedInAs: "admin"`), for the
  contract tests.
- **Rejected:** a true/false `isAdmin` (the domain's `roles` already lists the values).

## D78 · The user's Google name and photo

- Code: `packages/backend-api/src/dto.ts` (`userMetadataSchema`), `mappers.ts` (`toProfile`),
  `apps/web/src/components/avatar.tsx`, `apps/web/src/songs/greeting.tsx`, `apps/web/src/ui/account-menu.tsx`,
  `apps/web/public/_headers`.
- **Source:** the session's `user_metadata` (`full_name`, `avatar_url`), parsed with zod into `Profile.name` and
  `Profile.avatarUrl`. No column, no migration. A missing or bad value (blank, not https) is `null` and never blocks
  sign-in. Test users have none.
- **The full name as Google gives it:** "Hi <mark>Sam Doan</mark>," above the home title. No "first name": in "Nguyễn
  Văn An" the first word is the family name.
- **The photo** in the Account button and at the top of the Account popover, next to the name. No photo or it fails:
  the name's first letter on Memphis yellow; no name: the person icon.
- **CSP and privacy:** `img-src` allows `https://lh3.googleusercontent.com`; `referrerpolicy="no-referrer"`; `alt=""`.
- If rooms ever show members' names, this moves into a table (RLS decides who sees them).
- **Rejected:** `display_name` / `avatar_url` columns copied by a trigger (only needed when others see the name).

## D53 · Favourites are a table, private to each user

- Code: `supabase/migrations`, `Api` (`listFavoriteSongIds`, `setFavorite`),
  `apps/web/src/player/song-actions.tsx`, `apps/web/src/songs/favorites-query.ts`, `favorite-songs.tsx`.
  Claude's recommendation, accepted.
- **Table** `favorites`: `(user_id, song_id)` key, `user_id` defaults to `auth.uid()`, both cascade on delete, an
  index on `song_id`.
- **RLS:** a user reads, adds and removes only their own rows, and stars only a song they can see. The app checks
  nothing more.
- **Api:** starring twice is `on conflict do nothing`, unstarring twice deletes nothing, so a double click can't get
  the star out of step.
- **UI:** the star on the player updates at once (optimistic) and rolls back on an error; saves run in click order. A
  "Your favourites" row on the home page matches the ids against the loaded published songs (an unpublished starred
  song drops out by itself).
- **Rejected:** `localStorage` (per device, nothing to test against the database); a column or array on `profiles`.
