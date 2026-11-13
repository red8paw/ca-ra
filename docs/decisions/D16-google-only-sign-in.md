# D16: Google-only sign-in; E2E signs in without Google

- **Status:** decided · 2026-11-13 · test sign-in method in D45
- **Tags:** auth, security, testing
- **Code:** —
- **Related:** D05, D45

## Decision

The UI offers Google sign-in only. E2E tests create test users and sessions programmatically with the Supabase admin API.

## Why

Google-only is common for a small app. Google blocks automated logins, and E2E tests shouldn't test a third party's login page.

## Rejected

Email + password in the UI.

## Consequences

The service-role key lives only in CI secrets, never in the app. Test sessions: a magic-link token from the admin API, exchanged with `verifyOtp` (D45).
