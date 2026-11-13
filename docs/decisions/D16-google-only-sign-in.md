# D16: Google-only sign-in; E2E signs in without Google

- **Status:** decided (Google-only) · proposed (test sign-in) · 2026-11-13
- **Tags:** auth, security, testing
- **Code:** —
- **Related:** D05

## Decision

The UI offers Google sign-in only. E2E tests create test users and sessions programmatically with the Supabase admin API.

## Why

Google-only is common for a small app. Google blocks automated logins, and E2E tests shouldn't test a third party's login page.

## Rejected

Email + password in the UI.

## Consequences

The service-role key lives only in CI secrets, never in the app. Open: the exact Supabase method for creating a session in tests.
