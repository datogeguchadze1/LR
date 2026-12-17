# CodeCraft Testing Strategy

A feature counts as done only when it is tested at the right level and the test passes. Results are recorded in `docs/PROJECT_STATUS.md` exactly as run.

## Tools

- **Vitest** for unit and integration tests (`npm test`, `npm run test:integration`).
- **Playwright** for end-to-end, responsive and accessibility tests (`npm run test:e2e`), with `@axe-core/playwright`.
- **TypeScript** `tsc --noEmit` and **ESLint** with zero warnings in CI (`npm run check`).

## Unit tests (no network)

XP rules and bonus calculation, level computation, lesson completion rules, progress percentages, exam scoring and randomisation (seeded), answer normalisation for fill in the blanks and predict the output, ZIP path validation and limits, project size accounting, form schemas, i18n dictionary key parity (en and ka have the same keys), block-document validation, Markdown-to-blocks importer.

## Integration tests (real Supabase)

Run against a local Supabase stack (`npx supabase start`, needs Docker) or a dedicated test project; never production.

- Auth: admin creates a user, invites a user, signup is rejected, recovery email request.
- RLS with three accounts (admin, student A, student B): A cannot read or write B's notes, bookmarks, projects, files, progress, exam attempts; students cannot read answer keys, solutions, drafts or other profiles; students cannot change `role` or `status`; second admin insert fails; anonymous cannot read lesson bodies.
- Storage: A cannot read B's objects; direct writes to `project-files` without a signed URL fail.
- XP: `award_xp` rejected for `authenticated`; duplicate awards are no-ops; revealed solutions block XP.
- Exams: start, submit, best score, threshold change.

## End-to-end journeys (Playwright)

The 15 journeys in the specification, from the public Welcome page through admin suspend and reactivate. Email-dependent steps (invite acceptance, recovery) read the message from the local Supabase Inbucket/Mailpit inbox.

## Security tests

Unauthorized dashboard and admin route access, forged role updates, cross-user access by id, private project URLs, invitation endpoint abuse by students, recovery request throttling, ZIP slip and ZIP bomb fixtures, upload type and size checks, secret-key absence in client bundles, XP duplication by replaying server actions.

## UI, accessibility and browsers

Viewports 375, 768, 1024, 1440 px; light and dark; English and Georgian; keyboard-only navigation of main flows; axe checks on key pages. Playwright projects: Chromium (full), Firefox and WebKit (fallback behaviour for the Node workspace).

## Performance checks

Lighthouse on Welcome, Dashboard and a long lesson; query timing for search; editor with a 5,000-line file; project with 500 files; WebContainer boot time and teardown on navigation.

## What cannot be fully automated

WebContainers in production need a real deployed HTTPS origin; they are checked manually on the Vercel URL and the result is recorded with the date and browser.
