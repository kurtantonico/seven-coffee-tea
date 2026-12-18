# Hand-off — Seven Coffee & Tea app

_Last updated 2026-12-18. Branch `feat/ordering-app` (pushed to GitHub; Vercel deploys it to https://seven-coffee-tea-red.vercel.app)._

## Where things stand

**Proposal work: done.** `project-basis.md`, `chapter-4-design.md` and `diagrams/*.drawio` (4.1–4.5).

**App: Tasks 1–12 of 13 are done and pushed**, plus a delivery arrival estimate (GrabFood-style stage model), ASAP-only delivery and per-drink add-ons (`0008_delivery_eta.sql`), and map-based delivery addresses with autosuggest, route distance and a 5 km radius (`0009_map_delivery.sql`). Only Task 13 (backup job, README, walk-through) and the final review are left.

| Task | What | Status |
|---|---|---|
| 1 | Next.js scaffold, money helpers | ✅ |
| 2 | Pure rules: pricing, shop hours, bulk, status machine, restock | ✅ |
| 3 | Schema, migration runner, seed menu (12 drinks, 4 add-ons, 10 supplies) | ✅ |
| 4 | Order and payment functions in Postgres | ✅ |
| 5 | RLS, audit triggers, storage buckets, realtime | ✅ |
| 6 | Staff login (username + PIN), role guard, staff layout, idle logout | ✅ |
| 7 | Customer site: menu, cart, checkout, GCash QR proof, tracking page | ✅ |
| 8 | PayMongo GCash gateway (test mode), webhook, status sync | ✅ |
| — | Redesign: light coffee-app look (white screens, black notched nav, pastel tiles), customer accounts | ✅ |
| 9 | Cashier screens: counter, verify, hand-over | ✅ |
| 10 | Barista queue (realtime) and stock view | ✅ |
| 11 | Admin: menu, recipes, stock adjust, staff accounts, settings + GCash QR upload (`0006_admin.sql`) | ✅ |
| 12 | Reports: daily summary, GCash reconciliation (excluding gateway payments), expenses, restock checklist, audit log, cancel (`0007_reports.sql`) | ✅ |
| 13 | Backup workflow (`.github/workflows/backup.yml`, daily pg_dump, 30-day artifact), README, full walk-through | ⏳ next |
| — | Final whole-branch review, then finish the branch | ⏳ |

Tests at hand-off: **67 unit** and **56 integration** pass. Typecheck, lint and `next build` are clean.

The plan (`docs/superpowers/plans/2026-12-15-seven-coffee-app.md`) has each remaining task's files, interfaces and steps. Work through it in order.

## What works today

- **Customer** (`/`): menu with category tabs → product sheet (default size preselected, add-ons, qty) → cart (bulk badge at 10+ cups) → checkout (pickup or delivery, ASAP or a scheduled slot, PH mobile check, privacy tick, GCash online or GCash QR with screenshot, card disabled) → `/track/<token>` (polls every 3 s, status stepper, re-upload after a rejected proof).
- **Sign-in** (`/login`, role-neutral): the role decides the landing screen; 5-minute idle logout.
- **Staff screens** (`app/staff/(app)/…`, white app style, black pill tabs, toasts, cards that fold away when done):
  - Cashier: **Counter** (tap drink → Review → Confirm; hold or "Options" for sizes/add-ons; Cash with change, GCash, Pay at pickup; order-saved splash), **Verify** (GCash screenshots, Accept / Reject with a reason), **Hand-over** (collect balance, Picked up / Out for delivery / Delivered).
  - Barista: **Queue** (live via Realtime: New and Making columns, Start / Ready, BULK tag, "Scheduled later" for bulk orders due > 1 h away, red low-stock banner), **Stock** (read only).
  - Admin (sees everything): **Reports** (day picker, sales by method, expenses, net, GCash check), **Orders** (search, cancel with reason), **Menu** (drinks, sizes, prices, photos, on/off, add-ons), **Recipes** (sizes × supplies grid), **Restock** (printable), **Staff** (add, role, PIN reset, switch off — banned in Auth too), **Settings** (delivery fee, area, GCash name + QR upload, idle minutes), **Audit log** (date range, person, 50 per page), Stock adjust / delivery / edit.
- **Payments:**
  - QR: the order is created, the screenshot is uploaded to `payment-proofs/<order_id>/…`, and the order waits for the cashier (`verify_payment`).
  - Gateway: `start_gateway_payment` → PayMongo checkout → the webhook (`/api/paymongo/webhook`) or the tracking page's sync calls `mark_gateway_paid`. That call is idempotent, so stock is deducted once.

## Key files

- `lib/` — `rules.ts`, `status.ts`, `pricing.ts`, `money.ts`, `slots.ts`, `cart.ts` (localStorage `s7-cart`), `reprice.ts`, `proof.ts` / `proof-server.ts`, `tracking.ts`, `paymongo.ts`, `gateway-server.ts`, `menu.ts`, `shop.ts`, `auth.ts` / `staff.ts`, `supabase/{server,admin,browser}.ts`
- `app/(customer)/…`, `app/staff/login`, `app/staff/(app)/…`, `app/api/track/[token]`, `app/api/paymongo/webhook`
- `components/` — `ProductSheet`, `StatusBadge`, `Peso`, `DrinkImage`, `CartButton`, `StaffNav`, `IdleLogout`
- `supabase/migrations/0001–0004`, `supabase/seed.sql`, `scripts/migrate.mjs`, `scripts/create-admin.mjs`

## Open items for the user

1. **GitHub.** `gh` is installed but not logged in. Run `gh auth login --hostname github.com --git-protocol https --web` and finish in the browser. Then create a **private** repo and push `feat/ordering-app`. The history was scanned and has no secrets.
2. **Vercel.** Import the GitHub repo at vercel.com, then add the env vars from `.env.example` in the Vercel dashboard (the user pastes the secret values). Set `NEXT_PUBLIC_SITE_URL` to the Vercel URL.
3. **PayMongo webhook.** After the deploy, register `https://<vercel-url>/api/paymongo/webhook` for event `checkout_session.payment.paid`. Put its `whsk_` secret in `PAYMONGO_WEBHOOK_SECRET` (locally and on Vercel).
4. **Real admin account.** The user runs `node scripts/create-admin.mjs <username> "<name>" <PIN> admin` and picks the PIN themselves.
5. **GCash QR image.** Upload it in Staff → Settings (stored in bucket `menu-images`, path in `settings.gcash_qr_path`).
6. **Test data.** Every integration-test run deletes all `TEST %` orders, so there is no sample order waiting in Verify; place one from the customer site to try Task 9.
7. **Menu prices.** The 11 drinks and photos come from the owner's menu board; their prices are placeholders to confirm.

8. **Social sign-in.** Code is ready; each provider needs switching on in Supabase → Authentication → Providers (Google: Google Cloud OAuth client; Facebook: Meta app; Apple: paid Apple Developer account). In Authentication → URL Configuration set Site URL to the Vercel domain and add `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs. Buttons appear automatically once a provider is enabled.

## Decisions made along the way (rulings)

- vite added as a dev dependency (vitest 4 peer).
- `validatePickupTime` checks past → bulk lead time → shop hours, the same order as the SQL.
- Order code is `S7-MMDD-NNN`; a bare daily counter would repeat across days.
- `cacheComponents` turned off; Next 16 `proxy.ts` used instead of `middleware.ts`.
- Pure staff helpers live in `lib/staff.ts`, so unit tests don't import `next/headers`.
- Checkout re-prices the saved cart against the live menu and drops discontinued items.
- Pickup slots are the next 7 open days, every 15 minutes from 06:30 to 18:45; today is skipped after 18:45.
- QR orders are saved before the upload. A failed upload sends the customer to tracking with a re-upload form.
- Balance due is hidden while a payment is awaiting verification.
- The tracking page asks PayMongo for the payment status while a gateway payment is pending, as a backup for the webhook (it also makes localhost work).
- Staff pages are checked by loading each one per role (200 / redirect); the RPCs behind them are covered by integration tests (`admin.test.ts`, `reports.test.ts`). The full browser walk-through is saved for Task 13.
- Add-on recipes (`addon_recipes`) have no editor yet; the Recipes screen covers drink sizes only.
- Browser checks for Tasks 7–8 were trimmed at the user's request (build first, walk through later). Covered instead by unit and integration tests, including a live PayMongo test checkout session.

## Build notes for the next session

- **Done in Tasks 9–12** (kept for reference):
- **Task 9 plan:**
  - Server pages plus a small client `LiveRefresh` component that subscribes to Realtime `postgres_changes` on `orders` and calls `router.refresh()`. The same pattern works for Task 10's queue.
  - Server actions call the RPCs through `createServerSupabase()`: `create_walkin_order`, `verify_payment`, `record_payment`, `set_order_status`.
  - Proof images come from `createSignedUrl(path, 60)` on `payment-proofs`.
- **Counter:** tap 1 adds the default size, tap 2 opens Review, tap 3 confirms. Payment is Cash (amount received, change shown), GCash at the counter (`method: 'gcash'`), or Pay at pickup (`payment: null`). Show the code for 2 s, then clear.
- **Hand-over:** `ready` / `out_for_delivery` orders. Collect the balance (`record_payment`) before `picked_up` / `delivered`; the SQL refuses otherwise.
- **Realtime:** the publication covers only `orders` and `supplies`. Payment changes always update the order row as well, so subscribing to `orders` is enough.
- Stale staff tabs get "Order already moved to …" from `set_order_status`. Show it as a toast.
