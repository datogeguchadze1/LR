# CodeCraft

A bilingual (English and Georgian) learning platform with lessons open to everyone for professional JavaScript development: structured lessons with beginner and deep explanations, interactive visualizations, exercises with automated tests, exams, a Monaco-based playground with a Node.js runtime in the browser, private projects, notes and an admin CMS.

Status: see [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## Stack

Next.js 16 (App Router), TypeScript, Supabase (Postgres with RLS, Auth, Storage), Monaco, StackBlitz WebContainers, Tiptap, Tailwind CSS, Vitest and Playwright.

## Local development

Requirements: Node.js 20.9 or later, npm, Docker Desktop.

```bash
npm install
npx supabase start               # local Postgres, Auth, Storage and Mailpit
cp .env.example .env.local       # fill in the keys printed by `supabase start`
npx supabase db reset            # applies migrations
npm run admin:bootstrap          # creates the single admin (once)
npm run content:import           # imports the curriculum from src/content
npm run dev
```

Emails sent locally (email address changes) appear in Mailpit at http://127.0.0.1:54324.

## Commands

| Command                    | Purpose                                                             |
| -------------------------- | ------------------------------------------------------------------- |
| `npm run check`            | Type check and lint (zero warnings)                                 |
| `npm test`                 | Unit tests, including every exercise's solution against its tests   |
| `npm run test:integration` | Database security, grading and XP tests (local Supabase)            |
| `npm run test:e2e`         | Playwright end-to-end, security, accessibility and mobile tests     |
| `npm run content:import`   | Import or update curriculum content (`-- --dry-run` validates only) |
| `npm run db:types`         | Regenerate database types                                           |
| `npm run build`            | Production build                                                    |

## Documentation

- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Curriculum map](docs/CURRICULUM_MAP.md)
- [Security](docs/SECURITY.md)
- [Testing strategy](docs/TESTING_STRATEGY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Project status](docs/PROJECT_STATUS.md)
