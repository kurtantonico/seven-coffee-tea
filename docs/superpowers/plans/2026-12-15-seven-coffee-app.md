# Seven Coffee & Tea Ordering System — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working, deployable ordering system for Seven Coffee & Tea: a staff app (Admin, Cashier, Barista) and a customer ordering site that share one hosted Supabase backend.

**Architecture:** A Next.js App Router app serves the customer site at `/` and the staff app at `/staff`. All rules that must hold under concurrency or tampering live in Postgres: prices, the status machine, stock deduction, permissions and the audit log. They are implemented as `security definer` functions that the app calls with `supabase.rpc`. RLS makes every table read-only (or closed) to clients. The UI is phone-first, with Supabase Realtime for staff screens and 3-second polling on the customer tracking page.

**Tech Stack:**
- Next.js 16 (App Router, TypeScript, Tailwind)
- `@supabase/supabase-js` 2.x and `@supabase/ssr` 0.12.x
- Postgres (hosted Supabase project `isxzcoddlxqbgrjjrhpt`)
- `postgres` (npm) for migrations
- `zod` for input validation
- `vitest` for tests
- PayMongo Checkout API (test mode)
- GitHub Actions for backups

**Spec:** `docs/superpowers/specs/2026-12-15-seven-coffee-app-design.md`. It builds on `chapter-4-design.md` and `project-basis.md`.

## Global Constraints

- **Money:** whole centavos (integer) everywhere, displayed as `₱1,234.50`. Never use floats for money.
- **Time zone:** `Asia/Manila` for shop hours, the daily summary, the reconciliation date and pickup times. The server runs in UTC.
- **Shop hours:** Tuesday to Saturday, 06:30 to 19:00 Manila time. Closed Sunday and Monday.
- **Bulk orders:**
  - 10 to 30 cups, counted as the sum of item quantities. More than 30 cups is rejected with "For orders above 30 cups, please message the shop."
  - Must be scheduled at least **2 hours** ahead (setting `bulk_lead_hours = 2`).
  - Down payment of at least **50%** (setting `min_down_percent = 50`), rounded up to the centavo.
- **Online orders:** pay either in full or the 50% minimum. The balance is due at hand-over.
- **Performance targets:**
  - Order save ≤ 2 s.
  - New order visible in the barista queue ≤ 3 s.
  - End-of-day report ≤ 10 s.
- **Staff screens:**
  - The staff screen logs out after **5 minutes** idle.
  - Staff log in with a username and a 6-digit PIN. The auth email is `<username>@staff.local`.
- **Roles:** `admin`, `cashier`, `barista`. The admin passes every cashier check.
- **Records are never deleted:**
  - No `delete` grant or policy on any app table.
  - Staff accounts are deactivated, never deleted.
  - Only the admin cancels an order, and a reason is required.
- **Payments:** card is shown as "Coming soon" and disabled. No card or GCash credentials are ever stored. Only PayMongo **test** keys are used.
- **Secrets:** they live only in `.env.local`, which is never committed. The variable names are:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SECRET_KEY`
  - `DATABASE_URL`
  - `PAYMONGO_SECRET_KEY`
  - `PAYMONGO_WEBHOOK_SECRET`
  - `NEXT_PUBLIC_SITE_URL`
- **Privacy:** checkout shows this notice, and the customer must tick it before placing the order: "We use your name, mobile number and address only to prepare and deliver this order, in line with the Data Privacy Act of 2012."
- **Status values (exact):** `awaiting_payment`, `awaiting_verification`, `received`, `preparing`, `ready`, `picked_up`, `out_for_delivery`, `delivered`, `cancelled`.

## Review Focus

1. **Tampered client input.** A customer edits the price, quantity or product IDs in the request. The server must recompute every total from the database and reject a quantity below 1 or a cup count above 30. *Owner: Task 4, test `place_online_order ignores client prices and rejects qty 0`.*
2. **Duplicate confirmation.** PayMongo retries a webhook, or a cashier double-taps Accept. The order must be confirmed once and stock deducted once. *Owner: Task 4, test `confirm_order twice deducts stock once`.*
3. **Manila day boundary.** An order paid at 23:30 UTC on Dec 15 is 07:30 Manila time on Dec 16. It must count in the Dec 16 summary and reconciliation, not Dec 15. *Owner: Task 2 (`manilaDay`) and Task 12 (`daily_summary uses Manila day`).*
4. **Racing staff taps.** Two baristas tap Preparing on the same order, or someone taps a stale button after the status has moved on. The second call must fail cleanly ("Order already moved to preparing") and change nothing. *Owner: Task 4, test `set_order_status rejects a stale from-status`.*
5. **Bad proof uploads.** A customer uploads a PDF, a 20 MB photo, or nothing. Only `image/jpeg`, `image/png` and `image/webp` up to 5 MB are accepted, with a clear message. *Owner: Task 7, test `validateProofFile`.*

---

## File Structure

```
app/
  layout.tsx · globals.css
  (customer)/layout.tsx              customer header + cart badge
  (customer)/page.tsx                menu by category
  (customer)/cart/page.tsx
  (customer)/checkout/page.tsx       + checkout/actions.ts (placeOnlineOrder)
  (customer)/track/[token]/page.tsx  + TrackClient.tsx (polls)
  api/track/[token]/route.ts         GET status JSON · POST proof re-upload
  api/paymongo/webhook/route.ts
  staff/login/page.tsx               + actions.ts (staffLogin, staffLogout)
  staff/(app)/layout.tsx             role nav + <IdleLogout/>
  staff/(app)/counter/page.tsx       + actions.ts
  staff/(app)/verify/page.tsx        + actions.ts
  staff/(app)/handover/page.tsx      + actions.ts
  staff/(app)/queue/page.tsx         + QueueClient.tsx (realtime)
  staff/(app)/stock/page.tsx
  staff/(app)/admin/menu/page.tsx    + actions.ts
  staff/(app)/admin/recipes/page.tsx + actions.ts
  staff/(app)/admin/staff/page.tsx   + actions.ts
  staff/(app)/admin/orders/page.tsx  + actions.ts (cancel)
  staff/(app)/admin/reports/page.tsx + actions.ts (expenses, reconciliation)
  staff/(app)/admin/restock/page.tsx
  staff/(app)/admin/audit/page.tsx
components/   ProductSheet.tsx · OrderCard.tsx · StatusBadge.tsx · Peso.tsx · ConfirmButton.tsx · IdleLogout.tsx
lib/
  money.ts · pricing.ts · rules.ts · status.ts · restock.ts · proof.ts · types.ts
  cart.ts                    client cart (localStorage)
  supabase/browser.ts · server.ts · admin.ts
  auth.ts                    requireStaff()
  paymongo.ts
middleware.ts
supabase/migrations/0001_schema.sql · 0002_functions.sql · 0003_security.sql · 0004_gateway.sql · 0005_admin.sql · 0006_reports.sql
supabase/seed.sql
scripts/migrate.mjs · scripts/create-admin.mjs
.github/workflows/backup.yml
tests/unit/*.test.ts · tests/integration/*.test.ts · tests/integration/helpers.ts
README.md
```

---

### Task 1: Scaffold the project, tooling and money helpers

**Files:**
- Create: the Next.js app (via `create-next-app`), `vitest.config.ts`, `.env.example`, `lib/money.ts`, `tests/unit/money.test.ts`
- Modify: `.gitignore` (ensure `.env*` except `.env.example`), `package.json` scripts

**Interfaces:**
- Produces: `formatPeso(centavos: number): string` and `pesosToCentavos(input: string): number` in `lib/money.ts`
- Produces: npm scripts `test` (vitest run tests/unit), `test:int` (vitest run tests/integration), `db:migrate` (node scripts/migrate.mjs), `db:seed` (node scripts/migrate.mjs --seed)

- [ ] **Step 1:** `git init` in `/Users/kurtantonico/7evev_tea`. Then run `npx create-next-app@latest app-tmp --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm` and move the contents to the repo root. Keep the existing `project-basis.md`, `chapter-4-design.md`, `diagrams/`, `docs/` and `.env.local`.
- [ ] **Step 2:** `npm i @supabase/supabase-js @supabase/ssr zod postgres` and `npm i -D vitest dotenv`. Add the scripts listed above.
- [ ] **Step 3:** Write `.env.example`. It holds every key from Global Constraints with empty values. Confirm `git check-ignore .env.local` prints `.env.local`.
- [ ] **Step 4: Write the failing test** `tests/unit/money.test.ts`:

```ts
expect(formatPeso(12000)).toBe("₱120.00");
expect(formatPeso(123450)).toBe("₱1,234.50");
expect(formatPeso(0)).toBe("₱0.00");
expect(pesosToCentavos("120")).toBe(12000);
expect(pesosToCentavos("49.50")).toBe(4950);
expect(() => pesosToCentavos("-1")).toThrow();
expect(() => pesosToCentavos("abc")).toThrow();
```

- [ ] **Step 5:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 6:** Implement `lib/money.ts` with `Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" })`. `pesosToCentavos` parses at most 2 decimals with string math, not float multiplication.
- [ ] **Step 7:** Run `npm test`. Expected: PASS. Run `npm run build`. Expected: success.
- [ ] **Step 8:** Commit "scaffold Next.js app with money helpers".

### Task 2: Pure domain rules (pricing, shop hours, bulk, status, restock)

**Files:**
- Create: `lib/types.ts`, `lib/pricing.ts`, `lib/rules.ts`, `lib/status.ts`, `lib/restock.ts`
- Test: `tests/unit/pricing.test.ts`, `rules.test.ts`, `status.test.ts`, `restock.test.ts`

**Interfaces:**
- Produces in `lib/types.ts`:
  - `OrderStatus` (the union of the 9 exact values)
  - `Role = "admin" | "cashier" | "barista"`
  - `Fulfilment = "pickup" | "delivery"`
  - `PayMethod = "cash" | "gcash" | "card"`
  - `PayPath = "counter" | "qr" | "gateway"`
  - `CartLine = { productId: string; sizeId: string; addonIds: string[]; qty: number }`
- Produces in `lib/pricing.ts`:
  - `lineTotal(sizePrice: number, addonPrices: number[], qty: number): number`
  - `orderTotal(lines: number[], deliveryFee: number): number`
- Produces in `lib/rules.ts`:
  - `manilaDay(d: Date): string`, returning `YYYY-MM-DD`
  - `isWithinShopHours(d: Date): boolean`
  - `cupCount(lines: {qty:number}[]): number`
  - `isBulk(cups: number): boolean`
  - `validateCups(cups: number): string | null`, returning an error message or null
  - `minDownPayment(total: number, percent = 50): number`
  - `validatePickupTime(pickup: Date, now: Date, bulk: boolean, leadHours = 2): string | null`
- Produces in `lib/status.ts`:
  - `canTransition(role: Role, from: OrderStatus, to: OrderStatus): boolean`
  - `nextActions(role: Role, status: OrderStatus, fulfilment: Fulfilment): OrderStatus[]`
- Produces in `lib/restock.ts`:
  - `restockList(supplies: {id:string;name:string;unit:string;qty:number;target:number}[]): {id:string;name:string;unit:string;qty:number;suggested:number}[]`

- [ ] **Step 1: Write the failing tests** with these exact cases.

```ts
// pricing
expect(lineTotal(12000, [2000, 1500], 2)).toBe(31000);
expect(orderTotal([31000, 9000], 5000)).toBe(45000);
// rules — 2026-12-15 is a Tuesday
expect(manilaDay(new Date("2026-12-15T23:30:00Z"))).toBe("2026-12-16");
expect(isWithinShopHours(new Date("2026-12-15T06:29:00+08:00"))).toBe(false);
expect(isWithinShopHours(new Date("2026-12-15T06:30:00+08:00"))).toBe(true);
expect(isWithinShopHours(new Date("2026-12-15T18:59:00+08:00"))).toBe(true);
expect(isWithinShopHours(new Date("2026-12-15T19:00:00+08:00"))).toBe(false);
expect(isWithinShopHours(new Date("2026-12-14T10:00:00+08:00"))).toBe(false); // Monday
expect(isWithinShopHours(new Date("2026-12-20T10:00:00+08:00"))).toBe(false); // Sunday
expect(isBulk(9)).toBe(false); expect(isBulk(10)).toBe(true);
expect(validateCups(0)).toBe("Add at least one drink.");
expect(validateCups(31)).toBe("For orders above 30 cups, please message the shop.");
expect(validateCups(30)).toBeNull();
expect(minDownPayment(31000)).toBe(15500); expect(minDownPayment(31001)).toBe(15501);
const now = new Date("2026-12-15T09:00:00+08:00");
expect(validatePickupTime(new Date("2026-12-15T10:59:00+08:00"), now, true))
  .toBe("Bulk orders must be scheduled at least 2 hours ahead.");
expect(validatePickupTime(new Date("2026-12-15T11:00:00+08:00"), now, true)).toBeNull();
expect(validatePickupTime(new Date("2026-12-15T19:30:00+08:00"), now, false))
  .toBe("Please choose a time within shop hours (Tue–Sat, 6:30 AM–7:00 PM).");
expect(validatePickupTime(new Date("2026-12-15T08:00:00+08:00"), now, false))
  .toBe("Pickup time is in the past.");
// status
expect(canTransition("barista", "received", "preparing")).toBe(true);
expect(canTransition("barista", "preparing", "ready")).toBe(true);
expect(canTransition("barista", "ready", "picked_up")).toBe(false);
expect(canTransition("cashier", "ready", "picked_up")).toBe(true);
expect(canTransition("cashier", "ready", "out_for_delivery")).toBe(true);
expect(canTransition("cashier", "out_for_delivery", "delivered")).toBe(true);
expect(canTransition("cashier", "received", "cancelled")).toBe(false);
expect(canTransition("admin", "received", "cancelled")).toBe(true);
expect(canTransition("admin", "preparing", "cancelled")).toBe(false);
expect(canTransition("admin", "received", "preparing")).toBe(true); // admin may cover barista
expect(nextActions("cashier", "ready", "delivery")).toEqual(["out_for_delivery"]);
expect(nextActions("cashier", "ready", "pickup")).toEqual(["picked_up"]);
// restock
expect(restockList([{id:"a",name:"Milk",unit:"L",qty:3,target:10},{id:"b",name:"Cups",unit:"pcs",qty:200,target:150}]))
  .toEqual([{id:"a",name:"Milk",unit:"L",qty:3,suggested:7}]);
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the five files. Time zone logic uses `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", ... })` to get the Manila date parts. Add no date library. The transition table is an explicit map.
  - **Barista:** received→preparing, preparing→ready.
  - **Cashier:** ready→picked_up, ready→out_for_delivery, out_for_delivery→delivered.
  - **Admin:** everything a barista or cashier can do, plus cancelled from awaiting_payment, awaiting_verification or received.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "add domain rules".

### Task 3: Database schema, migration runner and seed data

**Files:**
- Create: `supabase/migrations/0001_schema.sql`, `supabase/seed.sql`, `scripts/migrate.mjs`, `tests/integration/helpers.ts`, `tests/integration/schema.test.ts`

**Interfaces:**
- **Tables** (all `id uuid primary key default gen_random_uuid()`, plus `created_at timestamptz default now()`):
  - `staff_profiles(id uuid pk references auth.users, username text unique, display_name text, role text check in ('admin','cashier','barista'), active bool default true)`
  - `categories(name text unique, sort int)`
  - `products(category_id, name, description, image_path text null, active bool default true, sort int)`
  - `product_sizes(product_id, name text, price int check (price >= 0), is_default bool)`
  - `addons(name, price int, active bool)`
  - `supplies(name unique, unit text, qty numeric not null, low_level numeric, target_level numeric)`
  - `recipes(product_size_id, supply_id, amount numeric > 0, unique(product_size_id, supply_id))`
  - `addon_recipes(addon_id, supply_id, amount)`
  - `stock_movements(supply_id, delta numeric, reason text, order_id null, actor uuid null)`
  - `orders`:
    - `code text unique` (format `S7-` plus a 4-digit daily counter, e.g. `S7-0007`)
    - `tracking_token text unique`
    - `channel text check in ('walk_in','online')`, `fulfilment text check in ('pickup','delivery')`
    - `pickup_at timestamptz null`, `address text null`, `customer_name text`, `customer_phone text`
    - `status text check in (the 9 values)`
    - `subtotal int`, `delivery_fee int`, `total int`, `amount_paid int default 0`
    - `is_bulk bool`, `cancel_reason text null`, `stock_deducted bool default false`
    - `created_by uuid null`, `updated_at timestamptz`
  - `order_items(order_id, product_size_id, product_name text, size_name text, unit_price int, qty int check (qty >= 1), line_total int)`
  - `order_item_addons(order_item_id, addon_id, name, price)`
  - `payments`:
    - `order_id`, `method text check in ('cash','gcash','card')`, `path text check in ('counter','qr','gateway')`, `amount int > 0`
    - `status text check in ('pending','verified','rejected','paid')`
    - `proof_path text null`, `reference text null`, `gateway_ref text null unique`
    - `reject_reason text null`, `verified_by uuid null`, `paid_at timestamptz null`
  - `expenses(spent_on date, purpose text, amount int > 0, created_by uuid)`
  - `gcash_reconciliations(day date unique, recorded int, actual int, difference int, note text, created_by uuid)`
  - `audit_log(at timestamptz default now(), actor uuid null, actor_label text, table_name text, row_id uuid, action text, old jsonb, new jsonb)`
  - `settings`: a single row with `id int primary key default 1 check (id = 1)` and:
    - `bulk_lead_hours int default 2`, `min_down_percent int default 50`
    - `delivery_fee int default 5000`, `service_area text default 'Within 3 km of the shop'`
    - `idle_minutes int default 5`, `gcash_qr_path text null`, `gcash_name text default 'Seven Coffee & Tea'`
- Produces in `scripts/migrate.mjs`: applies `supabase/migrations/*.sql` in name order. It records applied files in `public.schema_migrations(name text pk, applied_at)`. With `--seed`, it also runs `supabase/seed.sql`. It reads `DATABASE_URL` from `.env.local` via dotenv.
- Produces in `tests/integration/helpers.ts`:
  - `admin()`, a supabase-js client using `SUPABASE_SECRET_KEY`
  - `anon()`, using the publishable key
  - `signInAs(role: Role): Promise<SupabaseClient>`, which signs in seeded test staff `test-admin`, `test-cashier` and `test-barista`, all with PIN `246810`, created on demand
  - `cleanupTestOrders()`, which removes orders whose `customer_name` starts with `TEST ` (and their items, payments, stock movements and audit rows) by direct SQL through `DATABASE_URL`, used only in tests. This is the only delete anywhere, and it exists only for test data

- [ ] **Step 1: Pre-check.** `.env.local` must have `DATABASE_URL` and `SUPABASE_SECRET_KEY` filled. If either is empty, stop and ask the user to add it (the dashboard paths are in the `.env.local` comments). Never print their values.
- [ ] **Step 2: Write the failing test** `schema.test.ts`. After migrate and seed:
  - `categories` has exactly `Coffee`, `Milk tea` and `Frappe`.
  - There are at least 12 active products.
  - Every product has exactly one `is_default` size.
  - Every size has at least one recipe row.
  - The `settings` row has `bulk_lead_hours = 2` and `min_down_percent = 50`.
- [ ] **Step 3:** Run `npm run test:int -- schema`. Expected: FAIL.
- [ ] **Step 4:** Write `0001_schema.sql`, `seed.sql` and `migrate.mjs`.
  - Seed 12 products (4 per category) with peso prices of ₱90–₱180, so Regular and Large sizes run 9000–18000 centavos.
  - Seed the add-ons Extra shot ₱25, Pearls ₱15, Oat milk ₱30 and Whipped cream ₱20.
  - Seed 10 supplies with realistic `qty`, `low_level` and `target_level`: coffee beans (g), fresh milk (ml), oat milk (ml), tea leaves (g), pearls (g), sugar syrup (ml), frappe base (g), whipped cream (g), 16 oz cups (pcs) and 22 oz cups (pcs).
  - Seed recipes for every size.
- [ ] **Step 5:** Run `npm run db:seed`, then `npm run test:int -- schema`. Expected: PASS. A second `npm run db:migrate` prints "0 migrations applied".
- [ ] **Step 6:** Commit "add schema, migration runner and seed".

### Task 4: Order and payment functions in Postgres

**Files:**
- Create: `supabase/migrations/0002_functions.sql`, `tests/integration/orders.test.ts`

**Interfaces** (all are `security definer`, set `search_path = public`, and raise exceptions with user-readable messages):
- `current_role_name() returns text`: the active staff role of `auth.uid()`, or null.
- `place_online_order(p jsonb) returns jsonb` → `{order_id, code, tracking_token, total, min_down}`.
  - Input `p`: `{fulfilment, pickup_at, address, customer_name, customer_phone, items:[{size_id, addon_ids[], qty}]}`.
  - Recomputes every price from the database.
  - Applies the cup limits, the bulk flag and the delivery fee.
  - Sets status `awaiting_payment`.
  - Granted to `service_role` only.
- `create_walkin_order(p jsonb) returns jsonb` → `{order_id, code}`.
  - Input `p`: `{items, customer_name?, payment: {method:'cash'|'gcash', amount} | null}`.
  - Requires role cashier or admin.
  - Inserts a `counter` payment (status `paid`) when `payment` is not null.
  - Calls `confirm_order`.
- `confirm_order(p_order uuid) returns void`.
  - Idempotent: does nothing if `stock_deducted` is already true.
  - Sets status `received`.
  - Deducts stock from `recipes × qty` plus `addon_recipes × qty`, writing `stock_movements` rows. Stock may go negative.
  - Not granted to clients; it is called only by the other functions.
- `submit_qr_proof(p_token text, p_amount int, p_reference text, p_proof_path text) returns void`.
  - `service_role` only.
  - Requires `p_amount` ≥ min down and ≤ remaining balance.
  - Inserts a payment (`qr`, `pending`) and sets the order to `awaiting_verification`.
- `verify_payment(p_payment uuid, p_accept bool, p_reason text) returns void`.
  - Cashier or admin.
  - On accept: payment `verified`, `amount_paid += amount`, then `confirm_order`.
  - On reject: requires a reason. Payment `rejected`, order back to `awaiting_payment`.
- `mark_gateway_paid(p_gateway_ref text, p_amount int) returns void`.
  - `service_role` only.
  - Idempotent on `gateway_ref`: sets the payment to `paid`, adds to `amount_paid`, then calls `confirm_order`.
- `set_order_status(p_order uuid, p_from text, p_to text) returns void`.
  - Checks the role and transition with the same table as `lib/status.ts`.
  - `UPDATE … WHERE status = p_from`. If 0 rows change, it raises `Order already moved to <current status>`.
  - `picked_up` and `delivered` require `amount_paid = total`.
- `record_payment(p_order uuid, p_method text, p_amount int) returns void`.
  - Cashier or admin. Inserts a `counter` `paid` payment and caps it at the balance.
- `cancel_order(p_order uuid, p_reason text) returns void`.
  - Admin only, and the reason must have at least 5 characters.
  - Allowed only from awaiting_payment, awaiting_verification or received.
  - If `stock_deducted`, writes reversing `stock_movements` rows.
- `adjust_stock(p_supply uuid, p_delta numeric, p_reason text) returns void`: admin only.

- [ ] **Step 1: Write the failing tests** in `orders.test.ts`. Each test uses `TEST ` customer names, and `afterAll` calls `cleanupTestOrders()`.
  - `place_online_order ignores client prices and rejects qty 0`: send an extra `price: 1` field. The returned total equals the database prices. `qty: 0` raises "Add at least one drink." 31 cups raises "For orders above 30 cups, please message the shop."
  - `bulk order needs 2h lead`: 10 cups with `pickup_at` = now + 1 h raises "Bulk orders must be scheduled at least 2 hours ahead."
  - `walk-in order deducts stock`: record a beans quantity, create a walk-in with 2 × Americano Regular (recipe 18 g each). Beans drops by exactly 36 and the status is `received`.
  - `confirm_order twice deducts stock once`: call `mark_gateway_paid` twice with the same ref. Stock drops once and `amount_paid` counts once.
  - `qr proof flow`: submit a proof of half the total → `awaiting_verification`. Reject without a reason raises an error. Reject with a reason → `awaiting_payment`. Submit again and accept → `received`, with `amount_paid` = half.
  - `set_order_status rejects a stale from-status`: the barista moves received→preparing. Calling with from=`received` again raises "Order already moved to preparing".
  - `barista cannot cancel; admin cancel restores stock`: the barista's `cancel_order` raises a permission error. The admin cancels a `received` order with reason "Customer left", and stock returns to its starting value.
  - `cannot hand over with balance`: a pickup order with half paid → `picked_up` raises "Collect the remaining balance first." After `record_payment` for the rest, it succeeds.
- [ ] **Step 2:** Run `npm run test:int -- orders`. Expected: FAIL.
- [ ] **Step 3:** Write `0002_functions.sql`. Revoke `execute` from `public` and `anon` on every function, then grant exactly as listed. Apply it with `npm run db:migrate`.
- [ ] **Step 4:** Run `npm run test:int -- orders`. Expected: PASS.
- [ ] **Step 5:** Commit "add order and payment functions".

### Task 5: Security, audit, storage and realtime

**Files:**
- Create: `supabase/migrations/0003_security.sql`, `tests/integration/security.test.ts`

**Interfaces:**
- **RLS** is enabled on every table.
  - **Staff** (`current_role_name() is not null`) can `select` everything except `audit_log`, which is admin only.
  - **anon** can `select` only active `categories`, `products`, `product_sizes` and `addons`, plus the public `settings` columns, through the view `public_settings(delivery_fee, service_area, bulk_lead_hours, min_down_percent, gcash_name, gcash_qr_path)`.
  - There are no `insert`, `update` or `delete` policies for `anon` or `authenticated`. All writes go through the Task 4 functions or the Task 11 admin functions.
- **Audit:** `audit_row()` is a trigger on `orders`, `payments`, `stock_movements`, `product_sizes`, `addons`, `products`, `recipes`, `expenses`, `staff_profiles`, `gcash_reconciliations` and `settings`. It writes `actor = auth.uid()` and `actor_label` = the staff username, or `'customer'` for service-role writes with no user, or `'system'`.
- **Storage:** the bucket `menu-images` is public read. The bucket `payment-proofs` is private and limited to 5 MB and the types `image/jpeg`, `image/png` and `image/webp`. Only staff may read it.
- **Realtime:** `alter publication supabase_realtime add table orders, supplies;`

- [ ] **Step 1: Write the failing tests:**
  - `anon cannot read orders or payments`: the select returns 0 rows or an error.
  - `anon can read menu`: at least 12 products.
  - `staff cannot update orders directly`: the barista's `update orders set status='ready'` affects 0 rows.
  - `audit row on cancel`: after the admin cancels, `audit_log` has an `orders` row with `actor_label = 'test-admin'`, and `new->>'status' = 'cancelled'`.
  - `cashier cannot read audit_log`: 0 rows.
- [ ] **Step 2:** Run `npm run test:int -- security`. Expected: FAIL.
- [ ] **Step 3:** Write and apply `0003_security.sql`.
- [ ] **Step 4:** Run `npm run test:int`. Expected: all PASS, including Task 4 (no regressions).
- [ ] **Step 5:** Commit "add RLS, audit triggers, storage and realtime".

### Task 6: Supabase clients, staff login, role guard and idle logout

**Files:**
- Create: `lib/supabase/browser.ts`, `lib/supabase/server.ts`, `lib/supabase/admin.ts`, `lib/auth.ts`, `middleware.ts`, `app/staff/login/page.tsx`, `app/staff/login/actions.ts`, `app/staff/(app)/layout.tsx`, `components/IdleLogout.tsx`, `scripts/create-admin.mjs`, `tests/unit/auth.test.ts`

**Interfaces:**
- Produces:
  - `createBrowserSupabase()` in `lib/supabase/browser.ts`
  - `createServerSupabase(): Promise<SupabaseClient>` (cookie-based, `@supabase/ssr`) in `lib/supabase/server.ts`
  - `createAdminSupabase()` in `lib/supabase/admin.ts`, server-only and using the secret key
- Produces in `lib/auth.ts`:
  - `staffEmail(username: string): string`, returning `${username.toLowerCase()}@staff.local`
  - `requireStaff(allowed: Role[]): Promise<{ userId: string; username: string; role: Role }>`. It redirects to `/staff/login` when there is no session or the account is inactive, and to the role's home when the role isn't allowed. The admin always passes a check that includes cashier.
  - `roleHome(role: Role): string`: admin → `/staff/admin/reports`, cashier → `/staff/counter`, barista → `/staff/queue`
- Produces in `app/staff/login/actions.ts`: `staffLogin(form: FormData)` with fields `username` and `pin` (exactly 6 digits), and `staffLogout()`
- Produces: `<IdleLogout minutes={5} />`, which resets on pointer or key events and calls `staffLogout` at the timeout
- Produces: `node scripts/create-admin.mjs <username> <display name> <pin>`

- [ ] **Step 1: Write the failing test** `auth.test.ts`:
  - `staffEmail("Kevin")` returns `"kevin@staff.local"`.
  - `roleHome("barista")` returns `"/staff/queue"`.
  - The PIN schema accepts `"123456"` and rejects `"12345"`, `"abcdef"` and `"1234567"`.
- [ ] **Step 2:** Run it to verify it fails, implement it, then run it to verify it passes.
- [ ] **Step 3:** Build the login page and the staff layout. The layout shows nav links filtered by role: Counter, Verify, Hand-over, Queue and Stock for staff; Admin links for the admin. `middleware.ts` refreshes the session and redirects unauthenticated `/staff/*` requests (except `/staff/login`) to the login page.
- [ ] **Step 4:** Run `node scripts/create-admin.mjs admin "Shop Admin" <6-digit PIN chosen by the user>`. Ask the user for the PIN, or let them run the command themselves. Never invent or echo a real PIN. For browser testing, use the `test-admin` account from Task 3, PIN `246810`.
- [ ] **Step 5: Browser check** (`npm run dev`, built-in browser):
  - `/staff/queue` while logged out redirects to `/staff/login`.
  - Logging in as `test-barista` lands on `/staff/queue` and shows no Admin links.
  - Opening `/staff/admin/reports` as the barista redirects to `/staff/queue`.
  - With the timeout temporarily set to 0.1 minutes, the screen returns to login on its own. Then restore 5.
- [ ] **Step 6:** Commit "add staff auth, role guard and idle logout".

### Task 7: Customer ordering site (menu, cart, checkout, QR proof, tracking)

**Files:**
- Create:
  - `app/(customer)/layout.tsx`, `page.tsx`, `cart/page.tsx`, `checkout/page.tsx`, `checkout/actions.ts`, `track/[token]/page.tsx`, `track/[token]/TrackClient.tsx`
  - `app/api/track/[token]/route.ts`
  - `components/ProductSheet.tsx`, `StatusBadge.tsx`, `Peso.tsx`
  - `lib/cart.ts`, `lib/proof.ts`
  - `tests/unit/proof.test.ts`, `tests/unit/cart.test.ts`

**Interfaces:**
- Produces in `lib/cart.ts`: `useCart()`, returning `{ lines: CartLine[], add(line), setQty(index, qty), remove(index), clear() }`, persisted in `localStorage` key `s7-cart`. Adding an identical product, size and add-ons combination increases the quantity.
- Produces in `lib/proof.ts`: `validateProofFile(f: { type: string; size: number } | null): string | null`.
- Produces in `checkout/actions.ts`:
  - `placeOnlineOrder(input) → { trackingToken } | { error }`
  - Input: `{ fulfilment, pickupAt, address, name, phone, lines: CartLine[], payPath: 'qr' | 'gateway', payAmount: 'full' | 'min', privacyAccepted: true }`
  - It validates with zod and `lib/rules.ts` first, giving friendly errors, then calls `place_online_order` through the admin client.
  - For `qr`, it uploads the proof to `payment-proofs/<order_id>/<uuid>.<ext>` and calls `submit_qr_proof`.
  - For `gateway`, it returns `{ redirectUrl }` from Task 8.
- Produces in `api/track/[token]`:
  - `GET → { code, status, fulfilment, total, amountPaid, balance, rejectReason | null, items: [...] }`
  - `POST (multipart: proof, amount, reference)` re-uploads a proof when the status is `awaiting_payment`

- [ ] **Step 1: Write the failing tests.**
  - `validateProofFile(null)` returns `"Please attach a screenshot of your GCash payment."`.
  - `{type:"application/pdf",size:1000}` returns `"Upload a JPG, PNG or WEBP image."`.
  - `{type:"image/png",size:5*1024*1024+1}` returns `"The image must be 5 MB or smaller."`.
  - `{type:"image/jpeg",size:200000}` returns null.
  - The cart merges identical lines: adding the same line twice gives one line with qty 2.
- [ ] **Step 2:** Run them to verify they fail, implement them, then run them to verify they pass.
- [ ] **Step 3: Build the screens.**
  - **Menu:** category tabs and product cards with pictures. Tapping a card opens `ProductSheet` with the default size preselected, quantity 1 and an **Add** button. A product with a single size hides the size row.
  - **Cart:** line edits, the cup count and a "Bulk order" badge at 10 or more cups.
  - **Checkout:**
    - The pickup or delivery choice. Delivery shows the address field, the service area and the fee.
    - The pickup time: "As soon as possible", or a time picker limited to shop hours.
    - The bulk notice.
    - Name and mobile number. The phone is validated as PH mobile, `09XXXXXXXXX` or `+639XXXXXXXXX`.
    - The privacy checkbox with the exact text from Global Constraints.
    - Payment: GCash gateway (hidden when `PAYMONGO_SECRET_KEY` is empty), GCash QR (shows the QR image from settings, an amount choice of Full or 50%, the reference number and the file input), and Card ("Coming soon", disabled).
    - When the shop is closed, ASAP is disabled and the page shows "We're closed right now — you can schedule for our next opening."
  - **Tracking:** a status stepper (Received → Preparing → Ready → Picked up, or → Out for delivery → Delivered). It polls `GET` every 3 s, shows the balance due, and shows the reject reason with a re-upload form.
- [ ] **Step 4: Browser check** at a mobile viewport (375×812):
  - Place a pickup QR order as "TEST Ana", uploading a small PNG. The tracking page shows "Awaiting verification".
  - Place a 10-cup order with pickup in 1 h, and check that the bulk error shows.
  - Confirm that the card option is disabled.
- [ ] **Step 5:** Commit "add customer ordering site".

### Task 8: PayMongo gateway (test mode)

**Files:**
- Create: `lib/paymongo.ts`, `app/api/paymongo/webhook/route.ts`, `supabase/migrations/0004_gateway.sql`, `tests/unit/paymongo.test.ts`
- Modify: `app/(customer)/checkout/actions.ts`

**Interfaces:**
- Produces in `lib/paymongo.ts`:
  - `gatewayEnabled(): boolean`, true when `PAYMONGO_SECRET_KEY` starts with `sk_test_`. Live keys are refused.
  - `createCheckout(order: { id: string; code: string; amount: number }): Promise<{ checkoutId: string; url: string }>`. It POSTs `https://api.paymongo.com/v1/checkout_sessions` with `payment_method_types: ["gcash"]`, one line item of the chosen amount, `success_url = ${SITE_URL}/track/<token>` and `metadata.order_id`.
  - `verifySignature(rawBody: string, header: string, secret: string): boolean`. It parses `t=…,te=…,li=…`, computes HMAC-SHA256 of `${t}.${rawBody}`, and compares it with `te` in constant time.
- The webhook handles `checkout_session.payment.paid`: it calls `mark_gateway_paid(checkoutId, amount)`. Any other event returns 200 and is ignored. A bad signature returns 401.
- Before redirecting, the checkout inserts a `payments` row (`gcash`, `gateway`, `pending`, `gateway_ref = checkoutId`) through a small `service_role` function `start_gateway_payment(p_order uuid, p_ref text, p_amount int)`, in a new migration `supabase/migrations/0004_gateway.sql`.

- [ ] **Step 1: Write the failing tests:**
  - `verifySignature` is true for a body and header built in the test with secret `whsk_test_x`, and false when the body changes by one character.
  - `gatewayEnabled()` is false for `sk_live_abc` and for an empty value, and true for `sk_test_abc`.
- [ ] **Step 2:** Run them to verify they fail, implement them, then run them to verify they pass.
- [ ] **Step 3:** Run `npm run test:int` to check that the migration didn't break the order tests.
- [ ] **Step 4:** If the user has added test keys, run a browser check. Pay with PayMongo's test GCash page and confirm the tracking page reaches `Received`. To deliver the webhook to localhost, the user registers the deployed URL, or runs a tunnel only if they ask for one. If no keys are set, confirm that the gateway option is hidden, and note in the final report that this path was not exercised.
- [ ] **Step 5:** Commit "add PayMongo test-mode gateway".

### Task 9: Cashier screens (counter, verify, hand-over)

**Files:**
- Create: `app/staff/(app)/counter/page.tsx`, `counter/actions.ts`, `verify/page.tsx`, `verify/actions.ts`, `handover/page.tsx`, `handover/actions.ts`, `components/OrderCard.tsx`, `components/ConfirmButton.tsx`

**Interfaces:**
- Consumes: `requireStaff(["cashier"])` (the admin passes), and the Task 4 functions through `createServerSupabase()`.
- Produces in the counter actions: `saveWalkin({ lines: CartLine[], customerName?: string, payment: { method: 'cash' | 'gcash'; amount: number } | null })`, which calls `create_walkin_order`.
- Produces in the verify actions: `decidePayment(paymentId: string, accept: boolean, reason?: string)`, which calls `verify_payment`. Proof images are shown through 60-second signed URLs.
- Produces in the hand-over actions: `collectBalance(orderId, method, amount)` and `advance(orderId, from, to)`.
- Produces: `<ConfirmButton message=…>`, which wraps any destructive or stock-changing action in a confirm dialog.

- [ ] **Step 1: Build the counter.**
  - A product grid. **Tap 1** adds a product with its default size and quantity 1. A long press, or the "options" chip, opens `ProductSheet`.
  - **Tap 2** opens the summary: items, sizes, quantities, add-ons and the total.
  - The summary has payment buttons: Cash (with an amount-received field and change shown), GCash QR, and Pay at pickup.
  - **Tap 3** confirms. A typical cash order is: tap the drink → tap Review → tap Confirm.
  - After saving, the screen shows the order code for 2 seconds, then clears.
- [ ] **Step 2: Build Verify.** A list of `pending` QR payments, each showing the proof image, amount, reference and order code, with Accept and Reject buttons. Reject requires a reason.
- [ ] **Step 3: Build Hand-over.** Orders in `ready` or `out_for_delivery`, each showing the balance. Pickup orders show "Collect ₱X" and then "Picked up". Delivery orders show "Out for delivery" and then "Delivered", with the balance collected at that point.
- [ ] **Step 4: Browser check** at the tablet viewport, logged in as `test-cashier`:
  - A 2 × Americano cash order is saved in 3 taps, and the Task 7 QR proof appears in Verify.
  - Rejecting it with the reason "Amount does not match" shows that reason on the customer tracking page (second tab).
  - After the customer re-uploads, accepting it makes the order `Received`.
  - Time the counter save: it is ≤ 2 s from tap to code shown.
- [ ] **Step 5:** Commit "add cashier counter, verify and hand-over screens".

### Task 10: Barista queue (realtime) and stock view

**Files:**
- Create: `app/staff/(app)/queue/page.tsx`, `queue/QueueClient.tsx`, `queue/actions.ts`, `stock/page.tsx`

**Interfaces:**
- Consumes: `createBrowserSupabase()` Realtime `postgres_changes` on `orders` and `supplies`, and `set_order_status`.
- Produces in the queue actions: `advance(orderId: string, from: OrderStatus, to: OrderStatus)`. A failure shows the database message as a toast.
- The queue lists `received` and `preparing` orders, sorted by `coalesce(pickup_at, created_at)`. A bulk order with `pickup_at` more than 60 minutes away goes into a collapsed "Scheduled later" group. Low-stock supplies (`qty <= low_level`) show as a red banner at the top.

- [ ] **Step 1:** Build the queue. Each card shows the code, items, sizes, add-ons, quantities, pickup or delivery, the pickup time and a BULK tag. It has one large button: **Start** (→ preparing) or **Ready** (→ ready).
- [ ] **Step 2:** Build the stock page. It lists supplies with their quantity, unit and level colour. The barista can read only. The admin sees "Adjust" (Task 11).
- [ ] **Step 3: Browser check** with two tabs: barista queue and customer checkout.
  - Place an order and confirm it. It appears in the queue within 3 s without a reload.
  - Tap Start in one tab while a second barista tab still shows the old state. Tapping Start there shows "Order already moved to preparing".
  - Lower one supply below `low_level` through `adjust_stock` as the admin. The banner appears live.
- [ ] **Step 4:** Commit "add realtime barista queue and stock view".

### Task 11: Admin management (menu, recipes, stock, staff accounts)

**Files:**
- Create: `app/staff/(app)/admin/menu/page.tsx` + `actions.ts`, `admin/recipes/page.tsx` + `actions.ts`, `admin/staff/page.tsx` + `actions.ts`; `supabase/migrations/0005_admin.sql`; `tests/integration/admin.test.ts`
- Modify: `app/staff/(app)/stock/page.tsx` (adds the Adjust and Record delivery controls for the admin)

**Interfaces:**
- SQL (admin only, `security definer`):
  - `upsert_product(p jsonb) returns uuid`, covering the category, name, description, image path, active flag and sizes `[{id?, name, price, is_default}]`
  - `upsert_addon(p jsonb) returns uuid`
  - `set_recipe(p_size uuid, p_supply uuid, p_amount numeric) returns void` (amount 0 removes the row)
  - `upsert_supply(p jsonb) returns uuid`
  - `update_settings(p jsonb) returns void`
  - `set_staff_profile(p_user uuid, p_username text, p_display text, p_role text, p_active bool) returns void`
- Server actions:
  - `createStaffAccount({ username, displayName, role, pin })`, which uses `auth.admin.createUser({ email: staffEmail(username), password: pin, email_confirm: true })` and then `set_staff_profile`
  - `deactivateStaff(userId)`, which sets `active = false` and signs the user out of all sessions
  - `resetPin(userId, pin)`
  - `uploadMenuImage(file)`, which uploads to `menu-images` (same validation as `validateProofFile`)

- [ ] **Step 1: Write the failing tests** in `admin.test.ts`:
  - `cashier cannot upsert_product`: a permission error.
  - `admin price change is audited`: after `upsert_product` changes Americano Regular from 12000 to 13000, `audit_log` has a `product_sizes` row with old price 12000 and new price 13000. A new anon menu read shows 13000. Restore it to 12000.
  - `deactivated staff fails requireStaff`: after deactivation, that user's `current_role_name()` returns null.
- [ ] **Step 2:** Run them to verify they fail, write and apply `0005_admin.sql`, then run them to verify they pass.
- [ ] **Step 3:** Build the menu editor (products, sizes, prices, pictures, add-ons and active toggles), the recipe editor (a grid of sizes × supplies), stock Adjust and Record delivery (with `ConfirmButton`), and staff accounts (create, reset PIN, deactivate). The settings form covers the delivery fee, service area, the GCash QR image and the GCash account name.
- [ ] **Step 4: Browser check** as `test-admin`:
  - Change a price, and the customer menu shows it after a reload.
  - Create a barista account, and that account can log in.
  - Deactivate it, and it is logged out and blocked.
- [ ] **Step 5:** Commit "add admin menu, recipe, stock and staff management".

### Task 12: Admin reports (daily summary, reconciliation, expenses, restock, audit, cancel)

**Files:**
- Create: `supabase/migrations/0006_reports.sql`; `app/staff/(app)/admin/reports/page.tsx` + `actions.ts`, `admin/restock/page.tsx`, `admin/audit/page.tsx`, `admin/orders/page.tsx` + `actions.ts`; `tests/integration/reports.test.ts`

**Interfaces:**
- SQL (admin only):
  - `daily_summary(p_day date) returns jsonb` → `{ orders, cups, gross, by_method: { cash, gcash_shop, gcash_gateway, card }, expenses_total, net, cancelled }`.
    - Days are Manila days: `(paid_at at time zone 'Asia/Manila')::date = p_day`.
    - `gcash_shop` is the `gcash` payments with path `counter` or `qr` and status `paid` or `verified`.
    - `gcash_gateway` is path `gateway`, status `paid`.
    - `net = gross - expenses_total`.
  - `save_reconciliation(p_day date, p_actual int, p_note text) returns jsonb` → `{ recorded, actual, difference }`, where `recorded = by_method.gcash_shop` and `difference = actual - recorded`. It upserts on `day`.
  - `add_expense(p_day date, p_purpose text, p_amount int) returns uuid`
  - `restock_checklist() returns table(id uuid, name text, unit text, qty numeric, suggested numeric)`, using the same rule as `lib/restock.ts`
- Pages:
  - **Reports:** a date picker (default today, Manila time), the summary cards, the expenses form and list, and the reconciliation form that shows the difference in red when it isn't zero.
  - **Restock:** the checklist, printable via `window.print`.
  - **Audit:** filters by date range and by user, paginated 50 at a time.
  - **Orders:** search by code, with cancel (`ConfirmButton`, reason required) for eligible statuses.

- [ ] **Step 1: Write the failing tests:**
  - `daily_summary uses Manila day`: a test cash payment with `paid_at = '2026-12-15T23:30:00Z'` counts in `daily_summary('2026-12-16')` and not in `'2026-12-15'`. Set `paid_at` directly through `DATABASE_URL` in the test.
  - `reconciliation excludes gateway`: one day has counter GCash ₱100, a verified QR ₱200 and a gateway payment ₱300. `save_reconciliation(day, 25000, '')` returns `{ recorded: 30000, actual: 25000, difference: -5000 }`.
  - `expenses reduce net`: `add_expense` of 5000 lowers `net` by 5000.
  - `restock_checklist matches rule`: a supply with qty 3 and target 10 is listed with `suggested = 7`.
- [ ] **Step 2:** Run them to verify they fail, write and apply the migration, then run them to verify they pass.
- [ ] **Step 3:** Build the four pages. Time `daily_summary` for a day with about 150 seeded test orders: it must take ≤ 10 s, and in practice should be well under 1 s. Add an index on `payments(paid_at)` if it isn't.
- [ ] **Step 4: Browser check** as `test-admin`: today's summary includes the orders from earlier tasks. Entering an actual GCash total that differs shows the difference. Cancel a `received` test order with a reason, check that the audit page lists it under `test-admin`, and check that the stock page shows the stock restored.
- [ ] **Step 5:** Commit "add admin reports, reconciliation, restock and audit".

### Task 13: Backup job, README and a full Chapter 4 walk-through

**Files:**
- Create: `.github/workflows/backup.yml`, `README.md`

**Interfaces:**
- `backup.yml`:
  - `on: schedule: - cron: "0 12 * * *"` (20:00 Manila) and `workflow_dispatch`.
  - Installs `postgresql-client-17`.
  - Runs `pg_dump "$DATABASE_URL" --no-owner --format=custom -f backup-$(date +%F).dump`, with `DATABASE_URL` from repository secrets.
  - Uploads it with `actions/upload-artifact@v4`, setting `retention-days: 30`.
- `README.md` covers:
  - Local setup (`.env.local` keys and where to find them).
  - `npm run db:seed` and creating the first admin.
  - Deploying to Vercel: import the repo, set the same environment variables, and set `NEXT_PUBLIC_SITE_URL`.
  - Registering the PayMongo webhook `https://<domain>/api/paymongo/webhook` for `checkout_session.payment.paid`.
  - Setting the `DATABASE_URL` GitHub secret for backups.
  - The paper fallback from 5.2.4.

- [ ] **Step 1:** Write both files. Validate the workflow YAML with `npx --yes yaml-lint .github/workflows/backup.yml`, or parse it with node `yaml`. Expected: no errors.
- [ ] **Step 2:** Run `npm test && npm run test:int && npm run build`. Expected: all pass and the build succeeds.
- [ ] **Step 3: Full walk-through** in the built-in browser, against `npm run build && npm start`, following `chapter-4-design.md` §4.3a–c in order:
  - A customer pickup QR order.
  - A customer delivery order paying 50%.
  - A 12-cup bulk order scheduled 3 hours ahead.
  - The cashier verifies the proofs, the barista moves the orders through the queue, and the cashier hands them over and collects the balances.
  - The admin end of day: summary, expenses, reconciliation and restock checklist.
  - Screenshot each role's main screen for the user.
- [ ] **Step 4:** Remove the test orders with `cleanupTestOrders()`, but leave the seed menu in place.
- [ ] **Step 5:** Commit "add nightly backup workflow and README".
