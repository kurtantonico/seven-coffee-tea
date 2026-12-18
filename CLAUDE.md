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
- **New SQL** goes in a new numbered migration (next free: `0011_…`; `0010_advisor_fixes.sql` fixed Supabase advisor warnings (fixed search_path on helpers, `public_settings` is `security_invoker` with column grants for anon); `0009_map_delivery.sql` added map pins, road distance and the delivery radius; `0008_delivery_eta.sql` added ASAP-only delivery, per-drink add-ons and `eta_history`; `0005_customers.sql` took the slot the plan gave Task 11, so admin is `0006_admin.sql` and reports `0007_reports.sql`). Grant execute explicitly (revoke from public, anon, authenticated first). Use `extensions.gen_random_bytes`, not bare `gen_random_bytes`.
- **Money** is integer centavos everywhere (`lib/money.ts`: `formatPeso`, `pesosToCentavos`). No floats.
- **Time** is `Asia/Manila`. Shop hours: Tue–Sat 06:30–19:00. Helpers in `lib/rules.ts` and `lib/slots.ts`.
- **Bulk orders:** 10–30 cups, at least 2 h ahead, at least 50% down (settings `bulk_lead_hours`, `min_down_percent`). Over 30 cups is refused. Bulk orders are **pickup only**.
- **Delivery is as soon as possible only** (no scheduled deliveries), and only while the shop is open. `validateDelivery` in `lib/rules.ts` mirrors the SQL messages; scheduling is for pickup.
- **Delivery ETA** (`lib/eta.ts`, pure + unit tested; `lib/eta-server.ts` feeds it): a GrabFood-style stage model — preparation (Bayesian ridge regression on cups, lines, add-ons, queued cups, peak hour, weekend, with barista-rule-of-thumb priors) + hand-off + ride (learned averages shrunk toward priors), trained on `eta_history()` (stage times from the audit log, last 90 days), cached 10 min. Shown as a range on `/track` for delivery orders and as a preview at checkout; the admin Reports page shows what it has learned. Pickup orders get no ETA.
- **Maps (no paid key):** address autosuggest and reverse lookup via Photon (OpenStreetMap), road routes via OSRM, both proxied and cached in `lib/maps-server.ts` (`/api/places`, `/api/places/reverse`, `/api/route`; override with `PHOTON_URL` / `OSRM_URL`). The map is MapLibre GL with OpenFreeMap's Positron style recoloured from our primitives (`components/DeliveryMap.tsx`, loaded with `next/dynamic` only when needed). The café is at `CAFE` in `lib/geo.ts` (Aurora Plaza, 936 Aurora Blvd, Project 4, QC: 14.62639, 121.061) and in `settings.shop_lat/shop_lng`. Delivery orders must carry a pin (`delivery_lat/lng`); SQL refuses pins beyond `settings.delivery_max_km` (default 5) and stores `delivery_km` (server-routed, never below the straight line). The ETA ride stage is a regression on road km + rush hour. Riders get a Google Maps directions link (a plain URL, no API) on Hand-over.
- **Add-ons per drink:** `product_addons` (admin picks them in Menu → Add a drink / edit; `upsert_product` takes `addon_ids`). `add_order_items` refuses an add-on the drink does not offer; `MenuProduct.addonIds` filters the sheet.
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
- The nav's curved notch is a fixed 120px SVG piece between two stretchy halves (`BottomNav.tsx`), so it never distorts; the orange button's centre sits 4px below the bar top inside an r=37 cradle.
- After a successful order, `OrderSplash` plays (orange wash from the Place order button, check draw, dot burst, order code), then goes to tracking or GCash.
- The look follows the user's latest reference (light coffee-app mockup): **oat-white screens**, a charcoal floating nav with a curved notch and a raised **teal** basket button in the logo colour `pine` (#034c53, `components/BottomNav.tsx`), teal selected pills, pastel drink tiles (peach, rose, sage, taro, mist teal, butter — `lib/tiles.ts`), and a charcoal cart sheet with swipe-to-checkout (`app/(customer)/cart`, `components/SwipeToConfirm.tsx`).
- Screens: **Home** `/` (greeting, search, cover-flow `HeroCarousel`, small `AdStrip` promos, then the full menu by category under **sticky scroll-spy chips**), **Explore** `/explore` (staggered two-column grid, item count + filter sheet), **Favorites** `/favorites` (hearts saved on the phone, `lib/favorites.ts`), **Cart** `/cart` → **Checkout** `/checkout` (details + payment in bottom sheets, sticky Place order), **Orders** `/orders`, **Profile** `/account`. No star ratings: the shop has no real reviews.
- **Colour contract:** `.tastemaker/style-lock.md` records every legal colour pairing (from tastemaker's `check_contrast.py --matrix`). Add a new pairing only if it is listed there or re-checked; never oat text on caramel (2.84).
- **Colour palette: the Seven brand palette** (the user's "Brand & UI Color Palette", anchored on Deep Café Teal). Three-layer tokens in `app/globals.css`: **primitives** (`--teal-900` #034C53 Deep Café Teal, sampled from the logo (pressed `--teal-950` #023E44), `--jade-700` #0E6D6D Brewed Jade, `--teal-100` #D5EBE9 Mist Teal, `--charcoal-900` #111616 Espresso Charcoal, `--slate-500` #5A6464 Slate Roast, `--cream-100` #F2EDE4 Steamed Cream, `--oat-50` #FAF8F5 Oat Milk White, pastels `--peach-200` #F5DFC8 / `--rose-200` #F2D8DD / `--sage-200` #DCE8CE / `--taro-200` #E2DDF0, `--caramel-500` #D97D48 Burnt Caramel (fills only; labels on it are `ink`), `--caramel-700` #AA5423 caramel text/icons, `--red-600` #CB2D2D errors; shadows `--shadow-hairline/float/pin` tinted charcoal; derived `--cream-200/300`, `--butter-200`) → **semantic** Tailwind colours → **component** utilities (`btn`, `btn-primary` (teal), `btn-accent`, `btn-ghost`, `btn-danger`, `card`, `field`, `label`, `press`). Use the semantic names in components; no raw hex.
  - `mist` oat page / light text on dark · `card` steamed cream panels · `surface` raised controls · `field` white, for anything you type into (`field`, `field-shell`) · `ink` espresso charcoal text, nav bar, dark pills, cart sheet · `muted` slate · `brand` deep teal selection + primary buttons · `pine` deep teal (basket, profile art `components/ProfileArt.tsx`) · `leaf` brewed jade success/progress · `tint` mist teal · `lime` burnt caramel accent (badges, live dot) · `gold` deeper caramel · `peach`, `blush`, `mint` (sage), `lavender` (taro), `sky` (mist teal), `olive` (butter) tiles · `alert` errors.
- Font: Plus Jakarta Sans for everything (headings 700, tight tracking).
- Motion uses `--ease-out`, `--ease-in-out`, `--ease-drawer`; every animation has a `prefers-reduced-motion` fallback in `globals.css`.
- Tailwind 4: custom classes that `@apply` each other must be declared with `@utility`, not plain classes; global element styles live in `@layer base` so utilities can override them.

## Staff screens

- Shared pieces in `components/staff/`: `Toast` (provider in the staff layout, `useToast()`), `ConfirmButton` (confirm sheet, optional reason), `Fold` (card folds away), `LiveRefresh` (Realtime on `orders`/`supplies` → `router.refresh()`, plus a 30 s fallback), `PageTitle`/`Empty`, `Stat`, `OrderItems`. Order loading for staff lists: `lib/staff-orders.ts`. Image uploads to `menu-images`: `lib/menu-image-server.ts`.
- Motion for staff lists lives in `globals.css` under "Staff screens" (`.fold`, `.arrive`, `.bar-fill`, `.line-in`, `.open-rows`), each with a reduced-motion fallback.

## Working conventions

- Branch `feat/ordering-app`; leave `main` alone. Don't push, merge or deploy without the user's go-ahead.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Write the failing test first (unit for pure logic, integration for SQL/RPC behaviour).
- The user prefers building over screenshot checks for now; save browser walk-throughs for the end.
