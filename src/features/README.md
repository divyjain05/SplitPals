# `features/`

One self-contained folder per domain slice. Each slice owns its UI, hooks, and
view logic; shared data access and mutations live in `server/`.

Planned slices (created as each is built — see `docs/flow.md`):

- `auth/` — login, signup, session handling (steps 4, 6, 11)
- `members/` — the permanent All Members directory (step 7)
- `groups/` — create group, group detail, permissions (steps 8, 12, 13)
- `expenses/` — add/update/delete expenses, splits, balances (steps 14–17)
- `activity/` — the per-group activity log (step 16)
