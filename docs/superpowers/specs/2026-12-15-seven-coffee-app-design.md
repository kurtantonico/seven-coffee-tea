# Seven Coffee & Tea Ordering System: Working Prototype Design

Date: 2026-12-15
Basis: `project-basis.md` (Chapter 5 requirements) and `chapter-4-design.md` (Chapter 4 design, including the gaps-filled appendix).

## 1. Intent and the why

The SIA team needs a **working** prototype of the system described in the proposal. It must have real logins, a real cloud database, and orders that move live between real phones. Its job is to prove, in front of the instructor and the shop, that the Chapter 4 design works end to end. The team should be able to deploy it at a real web address that the shop's 5 staff and outside customers can open on their phones.

The prototype must follow the proposal exactly. Anyone comparing the app to Chapter 4 should find the same components, the same roles, the same flows and the same statuses.

## 2. Goals, non-goals, anti-goals

**Goals (everything in 5.1 and 5.2, as resolved in Chapter 4):**
- **Four roles** (Admin, Cashier, Barista, Customer) with role-based access. The Admin inherits everything the Cashier can do.
- **Counter order taking:** a typical order takes ≤ 3 taps, the total is computed automatically, and a summary is confirmed before saving.
- **Barista queue:** live updates (≤ 3 s), with Preparing and Ready buttons, sorted by pickup time.
- **Online ordering:** pickup or delivery, bulk orders of 10–30 cups (scheduled ≥ 2 h ahead, ≥ 50% down payment), and live tracking.
- **Payments:**
  - Every order records its method (cash, GCash, or card, which is shown as "coming soon").
  - GCash QR with proof upload, which the cashier verifies.
  - PayMongo gateway in **test mode**. It is enabled only when keys are configured, and it confirms orders automatically.
- **Admin features:**
  - Menu management (products, categories, sizes, add-ons, prices, pictures).
  - Recipes and stock: automatic deduction, low-stock alerts, and a weekly restock checklist.
  - Daily sales summary by payment method, with expenses.
  - GCash reconciliation that shows the difference.
  - Staff accounts.
  - The audit log, filtered by date or user.
- **Controls:**
  - Records are never deleted.
  - Only the Admin cancels an order, and must give a reason.
  - A confirm dialog appears before a cancel or a stock change.
  - Once an order is paid and finished, only the Admin can edit it.
- **Security:**
  - HTTPS everywhere.
  - Staff screens log out automatically after 5 minutes idle.
  - No card data is stored.
  - Customer details are used only for the order, and a Data Privacy Act notice is shown at checkout.
- **Backups:** a nightly backup job that keeps 30 days, stored off-site.

**Non-goals:**
- Live card payments (planned for next year).
- Courier integration.
- SMS or email notifications.
- Native iOS or Android apps.
- Receipt printing.
- Multiple branches.
- Customer accounts or passwords.
- Offline mode (the paper fallback in 5.2.4 covers outages).

**Anti-goals** (failures even if the app technically works):
- A counter order that is slower than writing a slip.
- A customer reaching any staff screen or data.
- An order being changed or lost with no audit trail.
- Real payment credentials or card data anywhere in the code or database.

## 3. Constraints

- **Devices:** phones first (the shop has only phones today), and tablets must work. Large tap targets.
- **Timing:** an order is saved in ≤ 2 s, reaches the barista queue in ≤ 3 s, and the end-of-day report is ready in ≤ 10 s.
- **Load:** more than 100 cups a day.
- **Shop hours:** Tuesday to Saturday, 6:30 AM – 7 PM, Asia/Manila time. Online orders can be placed and scheduled only within these hours.
- **Currency:** Philippine pesos (₱). Every amount is stored as a whole number of centavos.
- **Tooling:** this machine has Node 24 and npm, but no Docker or Supabase CLI. Development therefore runs against a **hosted Supabase project** (free tier), which the team must create. Deployment to **Vercel** needs a Vercel account, also created by the team. Database changes are kept as SQL migration files in the repository and applied to the hosted project.
- **Menu:** the shop's real menu and prices aren't available yet. Seed realistic sample data in the Coffee, Milk tea and Frappe categories. The Admin can replace it from the app.

## 4. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| **Next.js + Supabase on Vercel** | One codebase for both apps. Supabase supplies Postgres, auth, storage and realtime. The free tiers are enough. Backups need our own scheduled job. | **Chosen by the team.** |
| Laravel + MySQL | Familiar in PH IT programs. Realtime needs extra services, and hosting is more setup. | Not chosen. |
| Node/Express + PostgreSQL + Socket.IO + React | Mirrors the component diagram most literally, but needs the most code and adds nothing for the demo. | Not chosen. |

## 5. Decided parts of the how

### 5.1 Stack
- **Front end and server:** Next.js (App Router) with TypeScript and Tailwind CSS.
- **Supabase:** Postgres, Auth, Storage and Realtime, using the `@supabase/ssr` client.
- **Hosting:** Vercel.

### 5.2 Mapping to Chapter 4 components

| Chapter 4 | In the app |
|---|---|
| C1 Staff App | `/staff/*` routes (login, counter, verify, queue, stock, admin pages). Protected by middleware and RLS. |
| C2 Customer Ordering Site | Public routes: `/` (menu), `/cart`, `/checkout`, `/track/[token]` |
| C3 API layer + services | Next.js server actions and route handlers, plus Postgres functions for the operations that must be atomic (confirm order + deduct stock, cancel + restore stock, status changes) |
| Real-time Notification | Supabase Realtime on `orders` for staff screens. The customer tracking page polls a route handler every 3 s, because customers are anonymous. |
| C4 Cloud Database | Supabase Postgres with RLS on every table |
| C5 File Storage | Supabase Storage buckets: `menu-images` (public read), `payment-proofs` (private; staff read through signed URLs) |
| C6 Backup Storage | A GitHub Actions nightly job (8:00 PM Manila) that runs `pg_dump` and stores the dump as an artifact kept for 30 days. GitHub's storage is separate from Supabase's, which makes it off-site. |
| E1 Payment Gateway | PayMongo Checkout Sessions (GCash) in test mode, with a webhook route that verifies the signature |
| Audit Log Service | Postgres triggers write to `audit_log` on every insert or update of orders, payments, stock, prices, expenses and staff roles |

### 5.3 Roles and login
- Staff log in with a **username and a 6-digit PIN**. Under the hood this is Supabase email/password auth, using a hidden email `username@staff.local` with the PIN as the password.
- Each staff account has a profile with its `role`: `admin`, `cashier` or `barista`. The Admin creates and deactivates accounts. Accounts are deactivated, never deleted, to keep the audit trail. The first Admin is created by a seed script.
- Customers never log in. A customer order is created through a server action, and the customer receives an unguessable tracking token (`/track/<token>`). That token is their only way to see their own order.

### 5.4 Order statuses
`awaiting_payment` → `awaiting_verification` (QR path only) → `received` → `preparing` → `ready` → `picked_up`, or `out_for_delivery` → `delivered`. `cancelled` is reachable from any status before `preparing`, by the Admin only, with a reason.

- **Walk-in orders** are created directly as `received`, once the payment is recorded or marked to collect at hand-over.
- **Gateway orders** move to `received` when the PayMongo webhook confirms payment.
- **QR orders** move to `received` when the cashier accepts the proof. A rejected proof returns the order to `awaiting_payment` with the reason shown on the tracking page.
- **Stock** is deducted in the same transaction that moves an order to `received`, and restored if the order is cancelled before `preparing`.

### 5.5 Data model (main tables)
- `staff_profiles`
- `categories`
- `products`: name, category, picture, active.
- `product_sizes`: e.g. Regular / Large, each with its price.
- `addons`: name, price.
- `supplies`: name, unit, quantity, low-stock level.
- `recipes`: product, size, supply, amount per cup. Add-ons may also have recipe rows.
- `stock_movements`
- `orders`: code, tracking token, channel (walk-in or online), fulfilment (pickup or delivery), pickup time, address, customer name and phone, status, total, amount paid, balance, is_bulk, cancel reason.
- `order_items`, `order_item_addons`
- `payments`: method, path (counter / qr / gateway), amount, status, proof path, gateway reference, verified_by.
- `expenses`
- `gcash_reconciliations`: date, recorded total, actual total, difference, note.
- `audit_log`
- `settings`: bulk lead hours = 2, minimum down payment = 50%, shop hours, delivery fee, delivery service-area note, idle timeout = 5 min.

### 5.6 Rules settled in Chapter 4 (carry over as is)
- Defaults of regular size, quantity 1 and no add-ons keep a typical order to 3 taps.
- The Cashier marks the hand-over.
- Delivery uses a courier the staff book manually. The app only records the address and the status.
- The weekly restock checklist is generated for Saturday. Each low or below-target supply is listed with a suggested quantity: the target level minus the current quantity, where the target level is set per supply.
- Reconciliation: the recorded GCash total is the sum of the day's GCash payments that land in the shop's own GCash account. That means counter GCash QR payments plus verified online QR proofs. **Gateway payments are excluded**, because PayMongo pays them out separately. The daily summary shows them as their own line, "GCash via gateway". The Admin types the actual total from the GCash app and the app shows the difference.

### 5.7 Builder-check calls (settled by Claude; the team can override)
- **Online partial payment:** any online order may pay in full or 50%. Bulk orders must pay at least 50%. The balance is due at hand-over.
- **Walk-in payment:** recorded at the counter before saving, either cash or GCash QR. A walk-in can also be saved as "pay at pickup", and the cashier records the payment at hand-over. An order can't be marked picked up while it still has a balance.
- **Delivery balance:** the cashier records the balance collected when marking the order Delivered. The courier collects it in cash.
- **Sizes:** each product has one or more sizes. A product with a single size (for example, a frappe sold in one size only) skips the size choice, which keeps the order at 3 taps.
- **Proof check:** the cashier sees the proof image, the amount and the customer's reference number side by side.

## 6. Left to the builder
- File and folder layout, component library choices within Tailwind, and naming.
- Exact screen layouts, as long as they are phone-first with large tap targets.
- The test approach: unit tests for pricing, bulk rules and stock deduction, plus a browser run of every Chapter 4 flow.
- Seed data contents: about 12 products across the three categories, sizes, add-ons, about 10 supplies, and recipes.
- Delivery fee and service-area wording: placeholder settings the Admin can edit.

## 7. What the team must provide before building can be finished
1. A free **Supabase** project. Send the project URL, the anon key, the service-role key and the database connection string. They go in `.env.local`, which is never committed.
2. *(Optional, for the gateway path)* a **PayMongo** account's **test** secret key and webhook secret.
3. *(At deploy time)* a **Vercel** account, and a **GitHub** repository for hosting the code and the backup job.
