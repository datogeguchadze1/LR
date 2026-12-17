# CodeCraft Deployment

## Local development

Requirements: Node.js 20.9+ (tested on 24), npm, Docker Desktop (for the local Supabase stack).

```bash
npm install
cp .env.example .env.local        # fill in values
npx supabase start                # local Postgres, Auth, Storage, Mailpit
npx supabase db reset             # applies migrations + seed
npm run admin:bootstrap           # creates the single admin once
npm run content:import            # imports curriculum from src/content
npm run dev
```

Commands: `npm run check` (types + lint), `npm test`, `npm run test:integration`, `npm run test:e2e`, `npm run build`.

## Environment variables

| Name                                   | Where           | Purpose                                   |
| -------------------------------------- | --------------- | ----------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | client + server | Supabase project URL                      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | `sb_publishable_...` key                  |
| `SUPABASE_SECRET_KEY`                  | server only     | `sb_secret_...` key; bypasses RLS         |
| `NEXT_PUBLIC_SITE_URL`                 | client + server | Base URL for auth redirects               |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`        | bootstrap only  | One-time admin creation; remove after use |

## Supabase project setup

1. Create the project; link it: `npx supabase link --project-ref <ref>`.
2. Push migrations: `npx supabase db push`.
3. Auth settings: disable "Allow new users to sign up"; enable email confirmations; set Site URL and redirect URLs (`<site>/auth/confirm`, `<site>/auth/callback`); customise the Invite and Reset Password templates to link to `/auth/confirm?token_hash={{ .TokenHash }}&type=invite|recovery`.
4. Configure custom SMTP for production email (the built-in sender is rate-limited and meant for testing).
5. Storage buckets and policies are created by migrations.
6. Run `npm run admin:bootstrap` once with production env values, then delete `ADMIN_PASSWORD` from wherever it was stored.

## Vercel

1. Import the GitHub repo; framework preset Next.js.
2. Set the environment variables above for Production and Preview (`SUPABASE_SECRET_KEY` never marked as exposed).
3. Headers for cross-origin isolation are set in `next.config.ts` for `/playground` and `/projects/:path*`.
4. After deploy, open `/playground` on desktop Chrome and confirm `crossOriginIsolated === true` and that the Node workspace boots. Record the result in PROJECT_STATUS.md.

## Backups (Supabase native only)

- Supabase Free does not include automatic daily database backups. Daily backups and Point-in-Time Recovery require a paid plan; retention depends on the plan. Check the current details at https://supabase.com/docs/guides/platform/backups and https://supabase.com/pricing.
- Restoring is done from the Supabase dashboard (Database > Backups) and replaces the database state.
- **Database backups do not include Storage objects.** Student project files in Storage are not covered. The per-project ZIP export is a personal export, not a backup system.

## Costs and limits to review

Supabase plan limits (database size, Storage size, egress, monthly active users, email), Vercel plan limits (function duration, bandwidth, commercial use on Hobby), custom SMTP provider. Use the official pricing pages; prices are not repeated here.

## WebContainers licensing

Using the WebContainer API in production for a commercial, for-profit product requires a commercial license from StackBlitz (https://webcontainers.io/enterprise). Non-commercial, prototype and evaluation use are covered by their standard terms. CodeCraft is **not cleared for commercial production** until the owner confirms the license. Nothing has been purchased.

Browser support: full support targets desktop Chromium browsers. Firefox and Safari support is partial or in beta according to https://webcontainers.io/guides/browser-support; the app detects capability and falls back to the browser JavaScript editor.
