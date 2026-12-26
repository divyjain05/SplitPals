# SplitPals — Build Flow

A complete rebuild of PayPals as a Splitwise-style group expense app, designed
to be **fast on a free tier** by fixing the four things that made PayPals slow.

## What we're building

- **One admin per group.** The admin creates the group and adds people.
- **Add people by name, email optional.**
  - Email matches an existing account → they get an email saying they can view the group.
  - Email has no account → they get an email to create one, then they see the group.
  - No email → a name-only "ghost" member (counts in splits, can't log in). Same as Splitwise.
- **People are saved permanently.** Everyone you add lives in an **All Members** directory (name + optional email) — entered once, reused across every group. A group's **current members** is just a selection from that directory. Adding a person to a new group emails them about that group too.
- **Permissions controlled by the admin.** The admin toggles whether members can Add / Update / Delete. Admin can always edit.
- **Activity log** at the bottom of each group — every add/update/delete writes one log row.

## Why this stack (the lessons from PayPals)

PayPals was slow for four concrete reasons. This stack removes each one:

| PayPals problem               | Root cause                                                            | Fixed by                                                   |
| ----------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| Login every time              | Token saved but never used to skip login                              | Supabase Auth cookie sessions + route middleware           |
| Login/updates slow after idle | Render free spins down 15 min → ~1 min cold start                     | Vercel serverless (sub-second cold start, no 15-min sleep) |
| Every query slow              | Backend in Oregon, DB in Mumbai → ~220ms per query, twice per request | Vercel `bom1` + Supabase Mumbai, **co-located (~1ms)**     |
| Double entry on double-click  | Button stayed clickable during the slow request                       | DB unique constraint + idempotency + disabled submit       |

## Recommended free-tier stack

| Layer                      | Choice                               | Region / Free limit                | Why                                                                                                    |
| -------------------------- | ------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| UI + API                   | **Next.js (App Router) on Vercel**   | Function region `bom1` (Mumbai)    | One app, no separate sleeping server, no CORS, sub-second cold starts                                  |
| DB + Auth + access control | **Supabase** (Postgres + Auth + RLS) | `ap-south-1` (Mumbai); 0.5 GB free | Co-located with Vercel = ~1ms queries; auth + row security come free (matches the invite/account flow) |
| Invite emails              | **Resend**                           | 3,000/mo, 100/day free             | Reliable custom emails for "view group" / "create account"                                             |
| Keep-alive                 | **Vercel Cron** (or cron-job.org)    | free                               | Pings a health route so the free Supabase project doesn't pause after 7 days idle                      |

**Co-location rule:** Vercel function region `bom1` **and** Supabase `ap-south-1` must both be Mumbai. That keeps the per-query hop at ~1ms — the single biggest PayPals fix.

**Alternative:** prefer Neon over Supabase? Neon wakes instantly (no 7-day pause) but has **no Mumbai** region — nearest is Singapore, so set Vercel to `sin1` and Neon to Singapore to co-locate there. You'd then build auth yourself with Auth.js. Supabase is the lazier choice because auth + access control are built in.

**Caveats to know up front:**

- Vercel Hobby is **non-commercial only** — fine while this is personal; needs Pro if you monetize.
- Supabase free pauses a project after ~7 days of no activity — the keep-alive cron (step 18) handles it.

## Data model (minimal)

- `profiles` — `id` (= `auth.users.id`), name, email, currency — a real logged-in account
- `contacts` — id, `owner_id`→profiles, name, email (nullable), `linked_profile_id` (nullable)→profiles, `signup_token`, created_at — **the permanent All Members directory**, one row per person you've ever added. `UNIQUE(owner_id, email)` so the same person is never stored twice.
- `groups` — id, name, `admin_id`, `members_can_edit` (bool, admin-controlled), created_at
- `group_members` — id, group_id, `contact_id`→contacts, role (`admin`|`member`), `can_edit` (bool), created_at — the group's **current members**, each pointing at a permanent contact. `UNIQUE(group_id, contact_id)`.
- `expenses` — id, group_id, description, amount, category, `paid_by_member_id`→group_members, `created_by`, `client_token` (idempotency), created_at
- `expense_splits` — id, expense_id, member_id, share_amount
- `activity_logs` — id, group_id, `actor_profile_id`, action, entity_type, entity_id, summary, created_at

A member's **status is derived, not stored**: `linked_profile_id` set → active · email but no linked profile → invited · no email → ghost. Name and email live only on `contacts`, so they're entered once and reused.

<!-- ponytail: status derived from contacts instead of a stored column, and invites folded into contacts.signup_token — two fewer things to keep in sync. Split out a separate invites table only if invites grow their own lifecycle (expiry, resend caps). -->

## The 21-step build process

_(The permanent People directory added step 7; everything after shifted by one.)_

1. **Scaffold.** `create-next-app` in this repo — TypeScript, App Router, Tailwind. Nothing else yet.
2. **Create the Supabase project in Mumbai** (`ap-south-1`). Set the Vercel project's Function Region to `bom1`. (Verify later with the `x-vercel-id` response header.)
3. **Write the schema** as one SQL migration (tables above). Add `UNIQUE` on `contacts(owner_id, email)`, `group_members(group_id, contact_id)`, and `expenses(group_id, client_token)` — the DB-level guards against duplicate people and double-entry.
4. **Wire Supabase Auth** (email + password, plus magic link). Add a DB trigger that inserts a `profiles` row on signup.
5. **Row Level Security policies.** A user reads only their own contacts and the groups they're a member of; writes allowed only for the admin or members with `can_edit`. RLS is the safety net under the app checks.
6. **Auth pages + middleware.** Login / signup via the Supabase client (cookie sessions). Next.js middleware redirects logged-out users to login and logged-in users away from it. → fixes "login every time".
7. **People directory ("All Members").** A page that lists everyone you've saved (your `contacts`) and lets you add/edit a person: name + optional email. This is the permanent record — enter a person once here, reuse them in any group.
8. **Create Group (admin).** Pick people from your directory _or_ type new ones inline; anyone typed inline is saved to `contacts` automatically for next time. The creator becomes `admin`, and each pick becomes a `group_members` row referencing the contact.
9. **Resolve each member's contact** server-side: email matches an existing profile → set `linked_profile_id`; email with no account → keep for invite + generate `signup_token`; no email → ghost. (Status is derived from this, never stored.)
10. **Email on every group add (Resend).** Whenever a person _with an email_ is added to a group — including a brand-new group for someone already in your directory — send: existing account → "You were added to <group> — view it"; no account yet → "Create an account to join <group>" with the token link. Fires per group-add, not just the first time they're entered. Make each send idempotent.
11. **Account creation from invite.** On signup with an invited email (or via `signup_token`), set the contact's `linked_profile_id` and attach all their pending group memberships.
12. **Group detail page.** Current members, expenses, computed balances, and the **activity log pinned at the bottom**.
13. **Permission model.** Admin-only toggle `members_can_edit`. One server helper `assertCanEdit(groupId, userId)` guards every mutation; RLS enforces the same server-side.
14. **Add Expense (server action).** description, amount, category, paid-by, split-between. Generate a `client_token` on the client; the `UNIQUE` constraint + a **disabled submit button while in flight** make a double-click a no-op. → fixes double entry.
15. **Update / Delete** expense and member — permission-checked server actions. (Removing a group member never deletes the contact — the directory entry stays for reuse.)
16. **Activity logging.** One `logActivity(groupId, actor, action, entity, summary)` helper, called inside every add/update/delete. No event system. → fills the log.
17. **Balances & settlement.** Server-side "who owes whom" from expenses + splits (minimal Splitwise netting).
18. **(Optional) Realtime.** Supabase Realtime to live-refresh a group when others change it. Skip until someone actually reports stale views. <!-- ponytail: YAGNI until multi-editor friction shows up -->
19. **Keep-alive cron.** A Vercel Cron job hits a `/api/health` route daily so the free Supabase project never pauses.
20. **Deploy to Vercel** (`bom1`). Set env vars (Supabase URL/keys, Resend key). Confirm the function region in the `x-vercel-id` header.
21. **End-to-end verify.** Signup → add people to the directory → create two groups reusing the same person → both groups email them → add/edit/delete shows in the log → double-click adds only one expense → the reused person exists as a single contact row → check query latency is single-digit ms.

## Definition of done

- Persistent login (no re-login on revisit).
- First action after idle is fast (no 1-minute wait).
- Double-click never creates a duplicate.
- Admin controls who can edit; every change appears in the group's activity log.
- A person's name + email is entered once and reused across groups (one `contacts` row, no duplicates).
- Being added to any new group emails that person about it.
- Vercel function and Supabase DB confirmed in the same region.
