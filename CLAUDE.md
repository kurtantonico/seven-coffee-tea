@AGENTS.md

# Seven Coffee & Tea — ordering system (SIA project)

A design document, project proposal and **working prototype** for Seven Coffee & Tea: a customer ordering site (`/`) and a staff app (`/staff`) for Admin, Cashier and Barista, sharing one hosted Supabase backend.

Read these before changing behaviour. They are the authority, in this order:
1. `project-basis.md` — the client's functional requirements (Chapter 5 text, verbatim) plus decisions taken with the user.
2. `docs/superpowers/specs/2026-12-15-seven-coffee-app-design.md` — the approved app spec.
3. `docs/superpowers/plans/2026-12-15-seven-coffee-app.md` — the 13-task implementation plan.
4. `chapter-4-design.md` and `diagrams/*.drawio` — Chapter 4 (components, network, user flow, use case, context). Diagrams are draw.io.

Current progress and next steps: `HANDOFF.md`.

## Stack

- Next.js **16** (App Router, TypeScript, Tailwind 4, Turbopack), React 19. Read `node_modules/next/dist/docs/` before using a Next API (see AGENTS.md). Known Next 16 differences used here:
  - Middleware is **`proxy.ts`** with `export function proxy(...)`.
  - `params`, `searchParams` and `cookies()` are Promises: `await` them.
  - `cacheComponents` is **off** on purpose: every screen is per-request.
  - Server Action body limit is raised to 6 MB in `next.config.ts` for proof uploads.
- Supabase (hosted project `isxzcoddlxqbgrjjrhpt`, eu-central-1): `@supabase/supabase-js` 2 + `@supabase/ssr` 0.12.
- `zod` for input validation, `vitest` for tests, `postgres` (npm) for migrations.
- PayMongo Checkout API, **test mode only**.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :3000 (also `.claude/launch.json` → `web`) |
| `npm test` | Unit tests (`tests/unit`) |
| `npm run test:int` | Integration tests against the real Supabase DB (`tests/integration`, serial) |
| `npm run db:migrate` | Apply new `supabase/migrations/*.sql` (tracked in `public.schema_migrations`) |
| `npm run db:seed` | Migrate, then run `supabase/seed.sql` (idempotent) |
| `npm run lint` / `npx tsc --noEmit` | Lint / typecheck |
| `node scripts/create-admin.mjs <username> "<name>" <6-digit PIN> [role]` | Create or update a staff account. The **user** chooses real PINs; never invent one. |
| `node scripts/upload-menu-images.mjs` | Upload `supabase/menu-images/*.webp` (the drink photos) to the `menu-images` bucket |

Before calling a change done: `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run test:int` if SQL or server code changed.

## Architecture rules (do not break)

- **Postgres is authoritative.** Prices, totals, cup limits, bulk rules, the status machine, stock deduction, permissions and audit live in `security definer` functions (`supabase/migrations/0002_functions.sql`, `0004_gateway.sql`). The app calls them with `supabase.rpc`. `lib/rules.ts` / `lib/status.ts` duplicate some rules only to show friendly errors early; keep their messages identical to the SQL ones.
- **Clients never write tables.** RLS is on everywhere; anon/authenticated have no insert/update/delete. Every write is an RPC.
- **Never delete records.** No delete grants. Staff are deactivated; only the admin cancels an order, with a reason.
- **Which client to use:**
  - `lib/supabase/server.ts` → logged-in staff (cookie session). Staff RPCs use this so `require_role` sees them.
  - `lib/supabase/admin.ts` → service role, **server only**: customer orders, proof uploads, tracking, webhooks, staff accounts.
  - `lib/supabase/browser.ts` → browser (Realtime, idle logout).
- **New SQL** goes in a new numbered migration (next free: `0006_…`; `0005_customers.sql` took the slot the plan gave Task 11, so admin is `0006` and reports `0007`). Grant execute explicitly (revoke from public, anon, authenticated first). Use `extensions.gen_random_bytes`, not bare `gen_random_bytes`.
- **Money** is integer centavos everywhere (`lib/money.ts`: `formatPeso`, `pesosToCentavos`). No floats.
- **Time** is `Asia/Manila`. Shop hours: Tue–Sat 06:30–19:00. Helpers in `lib/rules.ts` and `lib/slots.ts`.
- **Bulk orders:** 10–30 cups, at least 2 h ahead, at least 50% down (settings `bulk_lead_hours`, `min_down_percent`). Over 30 cups is refused.
- **Statuses (exact):** `awaiting_payment`, `awaiting_verification`, `received`, `preparing`, `ready`, `picked_up`, `out_for_delivery`, `delivered`, `cancelled`.
- **Roles:** `admin`, `cashier`, `barista`; the admin passes every check. Sign-in is at **`/login`** and never says "staff": the account's role decides where it lands (`roleHome`). Customers are guests with no accounts. Username + 6-digit PIN; the auth email is `<username>@staff.local`. Idle logout after 5 minutes (`settings.idle_minutes`).
- **Customer accounts** (optional; guests can still order): email sign-up or Google / Facebook / Apple via Supabase Auth (`app/login/actions.ts`, `app/auth/callback/route.ts`). Customers are authenticated users with **no** `staff_profiles` row; every staff policy and function requires a staff role, so they see none of the shop's data. Only the name is taken from a provider; mobile and address are asked once on `/account` and stored in `customer_profiles` (written only through `save_my_profile`). Signed-in orders are linked with `link_order_to_customer`; the Orders tab uses `my_orders()` plus `orders_by_tokens()` for orders saved on the phone (`lib/order-history.ts`). Social buttons appear only for providers enabled in the Supabase dashboard.
- **Order codes** are `S7-MMDD-NNN`. Customers follow an order with an unguessable `tracking_token` at `/track/<token>`.
- **Privacy notice** at checkout (exact text, must be ticked): "We use your name, mobile number and address only to prepare and deliver this order, in line with the Data Privacy Act of 2012."
- **Card payment** stays "Coming soon" and disabled.

## Security and secrets

- Secrets live only in `.env.local` (git-ignored, chmod 600). The user adds them. Never print, log, commit or echo their values: check presence or prefix only. The variable names are in `.env.example`.
- PayMongo: only `sk_test_` keys. `gatewayEnabled()` refuses anything else.
- Never store card or GCash credentials. Proof screenshots go to the private `payment-proofs` bucket; staff view them through short-lived signed URLs.
- Test staff accounts are `test-admin`, `test-cashier` and `test-barista` (PIN in `tests/integration/helpers.ts`). Test orders use names starting with `TEST `; `cleanupTestOrders()` removes them (every run deletes all `TEST %` orders).
- Tests order the hidden fixture drink `TEST Americano` (₱120 / 18 g beans), switched on only while a test file runs, so they never depend on the real menu.

## Menu

- The real menu is the shop's board: 11 drinks in Coffee, Milk tea, Refreshers, Frappe (`supabase/seed.sql`). Photos were cut from the owner's menu image into `supabase/menu-images/`. **Prices are placeholders** until the owner confirms them. Drinks that leave the menu are deactivated, never deleted.

## UI and design system

- Phone-first, big tap targets (`min-h-12`), counter ordering in 3 taps.
- Checkout is a **white** screen: wrap a subtree in `.theme-light` to flip the semantic tokens to the light palette.
- The look copies the user's reference coffee-app mockup: flat dark-green screens, white pill CTAs, solid leaf-green selected pills, mustard promo card, blush/olive product tiles, floating pill bottom nav (`components/BottomNav.tsx`), full-screen product detail (`components/ProductSheet.tsx`), line icons in `components/icons.tsx`.
- Three-layer tokens in `app/globals.css`: **primitives** (forest, sage, leaf, mustard, blush, olive, periwinkle, white — sampled from the mockup) → **semantic** Tailwind colours → **component** utilities (`btn`, `btn-primary`, `btn-accent`, `btn-ghost`, `btn-danger`, `card`, `field`, `label`). Use the semantic names in components; no raw hex.
  - `mist` page background · `card` panels · `surface` inputs/chips · `ink` text (also the cream pill) · `muted` secondary text · `brand` leaf-green action/selection · `lime` mustard highlight · `blush`, `olive` tiles · `sky` iced-category circle · `gold` faded promo type · `leaf` success · `alert` errors.
- Ordering flow follows food-delivery app patterns (GrabFood as the usability reference, not its branding): one long menu with pinned scroll-spy category chips, small promo banners (`components/AdStrip.tsx`) between the chips and the drinks, drink options in a bottom sheet (`components/BottomSheet.tsx`, `ProductSheet.tsx`: name + price on one line, "Size · Pick 1" / "Add-ons · Optional" rows), a "View basket" bar (`BasketBar.tsx`), and a single-screen checkout whose choices open bottom sheets, with a sticky "Place order" bar. `/cart` redirects to `/checkout`.
- Fonts: Anton for display headings (`h1`, `h2`, `.display`), DM Sans for body. Inside cards, unselected chips use `bg-surface` so they stand out from `bg-card`.
- Tailwind 4: custom classes that `@apply` each other must be declared with `@utility`, not plain classes.

## Working conventions

- Branch `feat/ordering-app`; leave `main` alone. Don't push, merge or deploy without the user's go-ahead.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Write the failing test first (unit for pure logic, integration for SQL/RPC behaviour).
- The user prefers building over screenshot checks for now; save browser walk-throughs for the end.
