# `src/` layout

Domain-oriented structure. The dependency direction is one-way:

```
app/  →  features/  →  server/  →  lib/
                  ↘  components/ (ui, presentational only)
```

- **`app/`** — Next.js App Router. Routes, layouts, and route handlers only. Keep
  these thin: they wire a feature to a URL and nothing more.
- **`components/`** — reusable, presentational UI. No data fetching, no business
  rules. `components/ui/` holds primitives (button, input, modal).
- **`features/`** — one folder per domain slice (`auth`, `members`, `groups`,
  `expenses`, `activity`). A slice owns its components, hooks, and view logic.
- **`server/`** — server-only code: server actions (mutations), the data-access
  layer, and auth/permission guards. All writes route through here so they're
  validated and logged in one place.
- **`lib/`** — shared infrastructure: Supabase clients, the Resend email client,
  small utilities. No domain logic.
- **`types/`** — shared TypeScript types used across features.
- **`config/`** — constants and typed access to environment variables.
