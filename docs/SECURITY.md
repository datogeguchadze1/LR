# CodeCraft Security

## Threat model

Actors: anonymous visitor, student, the single admin. Assets: unpublished curriculum, answer keys and solutions, student projects and notes, XP integrity, admin capabilities, Supabase secret key.

## Authentication

- Supabase Auth, email + password only. Public signup is disabled in the Supabase project (`enable_signup = false`); accounts are created only by the admin (`auth.admin.createUser`) from server code.
- Sessions are stored in cookies by `@supabase/ssr`. `proxy.ts` refreshes the session and verifies the JWT with `getClaims()`. `getSession()` is never trusted on the server.
- Suspended accounts: the admin sets a ban on the auth user (`ban_duration`) and `profiles.status = 'suspended'`; the proxy and `requireUser()` reject suspended profiles, and banned users cannot refresh tokens.
- Logout calls `signOut()`; "sign out everywhere" uses `signOut({ scope: 'global' })`.
- There are no invitation or password-reset emails. Creating a student or resetting a password generates a random password (about 79 bits) on the server, shown to the admin once and never stored by the app. Students can change it in Settings.
- `/auth/confirm` only accepts email-change links and verifies the token hash server-side.

## Single admin

- The `profiles.role` column has a partial unique index so at most one row can be `admin`.
- A trigger blocks any change to `role` or `status` unless the database role is `service_role`. Clients cannot promote themselves, even through a crafted REST call.
- `npm run admin:bootstrap` runs locally or in CI with `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. It checks `app_config.admin_bootstrapped` and the existence of an admin profile and exits without changes if either is set. It is not exposed as an HTTP endpoint.
- No UI or API creates or assigns admins.

## Authorization layers

1. `proxy.ts`: redirects anonymous users away from private routes. Public: `/`, `/login`, `/auth/*` and the lessons (`/learn`, except `/learn/projects`).
2. Server guards: lesson pages live in the `(open)` route group and use `getReader()`, which returns null for a guest; every page in `(app)` calls `requireUserPage()`. `requireUser()` and `requireAdmin()` in every Server Action and Route Handler.
3. RLS: on every table. The `anon` role can only read published lessons and the exercises and questions that belong to them; it has no grant on answer keys, solutions, drafts, exams, guided projects or personal data; policies described in DATABASE_SCHEMA.md. Tests in `tests/integration/rls.test.ts` use several accounts to try cross-user and privilege-escalation access.

## Secrets

- `SUPABASE_SECRET_KEY` and `ADMIN_*` are server-only, never prefixed with `NEXT_PUBLIC_`. The admin client module imports `server-only`, so importing it from client code fails the build.
- `.env.local` is git-ignored; `.env.example` lists the names with no values.
- A test greps the production client bundle for `sb_secret_` and the key value.

## Grading and XP integrity

- Deterministic answers (multiple choice, fill in the blanks, predict the output, quiz and exam questions) are graded on the server against admin-only answer keys. Exam attempts fix the question list and option order on the server when the attempt starts.
- Code exercises and practical exams run tests in the browser (no server-side execution, by design). The browser reports results to a server action; the server records them but **cannot prove** the tests ran honestly. A determined user could fake a pass for code exercises. This affects only that user's own XP. It is documented in PROJECT_STATUS.md and in the admin statistics view.
- XP is written only by `award_xp()` (security definer, `service_role` only). A unique key on `(user_id, source, source_id)` makes awards idempotent. Revealing a solution sets `solution_revealed`, and the award function refuses exercise XP when it is set. The admin has no API to change individual balances.

## Code execution in the browser

- Browser-mode code runs in an iframe with `sandbox="allow-scripts"` (no `allow-same-origin`), so it cannot read cookies, storage or the parent DOM. Communication uses `postMessage` with origin and message-shape checks.
- Exercise tests run in a dedicated Worker or sandboxed iframe with a timeout to stop infinite loops.
- WebContainers run Node.js inside the browser tab; they have no access to the server.

## Uploads and ZIP files

- ZIP import validates: normalised relative paths only (no `..`, no absolute paths, no drive letters, no backslashes after normalisation), max 1,000 entries, max 50 MB total uncompressed, compression ratio limit, file names under 255 characters, no symlinks. Validation runs in the browser before upload and again on the server against the manifest.
- Project saves: server checks ownership, the 20-project and 50 MB limits, path rules, then issues signed upload URLs scoped to the user's prefix. On commit the server checks the stored object sizes and rolls back on mismatch.
- Avatars: image MIME types only, 2 MB, stored under the user's own prefix.

## Web security headers

- CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, frame-ancestors none on app pages.
- Workspace routes add COOP `same-origin` and COEP `require-corp`.

## Abuse limits

- Only an email address change in Settings sends email, subject to Supabase Auth rate limits.
- Search queries are length-limited and parameterised (no SQL built from strings).

## Infrastructure owner access

The app does not give the admin access to student projects or notes. People who hold the Supabase project credentials (for example, the owner in the Supabase dashboard) can technically read any stored data. The app does not claim otherwise.
