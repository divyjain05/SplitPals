# `server/`

Server-only logic. Never imported by client components.

- `actions/` — Next.js server actions (all mutations: add/update/delete). Each
  validates input, checks permissions, performs the write, and logs activity.
- `db/` — the data-access layer: typed queries against Supabase/Postgres.
- `auth/` — session helpers and permission guards (e.g. `assertCanEdit`).

All writes route through here so validation, permission checks, and activity
logging happen in exactly one place.
