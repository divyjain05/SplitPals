# SplitPals

A Splitwise-style group expense splitter. One admin per group, a permanent
**All Members** directory reused across groups, email invites for existing and
new users, per-group edit permissions, and an activity log on every change.

Built to be fast on free tiers — see [`docs/flow.md`](docs/flow.md) for the full
build plan, tech-stack rationale, and the 21-step delivery sequence.

## Tech stack

| Layer     | Choice                                       | Notes                                                   |
| --------- | -------------------------------------------- | ------------------------------------------------------- |
| UI + API  | Next.js (App Router) + TypeScript + Tailwind | one app, no separate backend                            |
| DB + Auth | Supabase (Postgres + Auth + RLS)             | region `ap-south-1` (Mumbai)                            |
| Email     | Resend                                       | group invite emails                                     |
| Hosting   | Vercel                                       | function region `bom1` (Mumbai), co-located with the DB |

## Project structure

```
src/
  app/              Next.js App Router — routes only (pages, layouts, route handlers)
    api/health/     liveness + keep-alive endpoint (cron pings this)
  components/ui/    reusable presentational primitives (no business logic)
  features/         self-contained domain slices: auth, members, groups, expenses, activity
  lib/              shared infrastructure clients & helpers (supabase, email, utils)
  server/           server-only logic: server actions, data access, auth/permission guards
  types/            shared TypeScript types
  config/           app constants and typed env access
docs/               flow.md (build plan) and ADRs
```

Each `src/` folder has a `README.md` describing what belongs in it. The rule of
thumb: **routes stay thin** (`app/`), **UI stays dumb** (`components/`), and all
data access and mutations live in `server/` so they can be reused and guarded in
one place.

## Getting started

```bash
nvm use                 # Node version from .nvmrc
npm install
cp .env.example .env.local   # then fill in Supabase + Resend keys
npm run dev                  # http://localhost:3000
```

## Scripts

| Command                | Purpose                    |
| ---------------------- | -------------------------- |
| `npm run dev`          | Start the dev server       |
| `npm run build`        | Production build           |
| `npm run start`        | Serve the production build |
| `npm run lint`         | ESLint                     |
| `npm run typecheck`    | `tsc --noEmit`             |
| `npm run format`       | Prettier write             |
| `npm run format:check` | Prettier check (CI)        |

## Environment

All config is read from environment variables; see [`.env.example`](.env.example)
for the full contract. Never commit `.env.local`.
