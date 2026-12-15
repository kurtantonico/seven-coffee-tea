# Chapter 4: System Design

Seven Coffee & Tea Ordering System

The diagrams for this chapter are draw.io files in the `diagrams/` folder. Open them at app.diagrams.net or in the draw.io app, then export each one as PNG to insert into the paper.

| Section | File |
|---|---|
| 4.1 | `diagrams/4.1-components-and-interfaces.drawio` |
| 4.2 | `diagrams/4.2-physical-network.drawio` |
| 4.3 | `diagrams/4.3-user-flow.drawio` (3 pages: Customer, Staff, Admin) |
| 4.4 | `diagrams/4.4-use-case.drawio` |
| 4.5 | `diagrams/4.5-context-diagram.drawio` |

---

## 4.1 High-Level Components and Interfaces

The Seven Coffee & Tea Ordering System is a web-based system that runs on phones and tablets. It is split into three tiers: the **client tier** (the screens people use), the **application tier** (the cloud server that holds the business rules), and the **data tier** (the cloud database and storage). Two outside services work with the system: a payment gateway and the shop's own GCash app.

*(Insert Figure 4.1: High-Level Components and Interfaces)*

### 4.1.1 Components

| ID | Component | Description | Used by |
|---|---|---|---|
| C1 | **Staff App** | A mobile-first web app that opens only for logged-in staff. It has the counter Order Taking screen, the Barista Order Queue, the Payment Verification list, Inventory with low-stock alerts, and the Admin Console (menu, recipes, staff accounts, expenses, daily and weekly reports, GCash reconciliation, audit log). Each role sees only its own screens, and the app logs out by itself after a few idle minutes. | Admin, Cashier, Barista |
| C2 | **Customer Ordering Site** | A mobile web page that needs no app install. Customers browse the menu by category, build a cart, choose pickup or delivery, place bulk orders, pay online or upload proof of payment, and track their order live. | Customer |
| C3 | **API Layer** | The single entry point to the server. It checks each user's login and role before any request reaches a service, and it carries both the normal requests (HTTPS) and the live updates (WSS). | All |
| — | **Order Service** | Saves orders, works out totals (product, size, add-ons, quantity), applies the bulk-order rules (10–30 cups, 2-hour lead time, 50% down payment), and moves orders through their statuses. | C1, C2 |
| — | **Real-time Notification Service** | Pushes new orders to the barista queue within 3 seconds and pushes status changes to the customer's tracking page. | C1, C2 |
| — | **Menu Service** | Keeps products, categories, sizes, add-ons, prices and pictures. Changes by the Admin show to customers right away. | C1, C2 |
| — | **Payment Service** | Records the payment method (cash, GCash, card later) and the amount paid. It talks to the payment gateway and stores only the result, never card details. It also keeps proof-of-payment uploads for staff to check. | C1, C2 |
| — | **Inventory Service** | Keeps supply levels. It deducts stock using each drink's recipe when an order is confirmed, puts the stock back if an order is cancelled before it is made, raises low-stock alerts, and builds the weekly restock checklist. | C1 |
| — | **Reporting & Reconciliation Service** | Builds the end-of-day sales summary (grouped by cash, GCash and card, with expenses) within 10 seconds. It compares the recorded GCash total with the actual total the staff enter and shows any difference. | C1 (Admin) |
| — | **Audit Log Service** | Records every order, payment, stock change, expense, price change and role change with the date, time and user. The Admin can filter the log by date or user. Records cannot be deleted. | C1 (Admin) |
| — | **Backup Scheduler** | Runs a full backup every night after closing and keeps the last 30 days. | System |
| C4 | **Cloud Database** | Stores orders, menu, recipes, stock, users, payments, expenses and the audit log. | C3 services |
| C5 | **File Storage** | Stores drink pictures and proof-of-payment images. | C3 services |
| C6 | **Backup Storage** | Off-site cloud storage in a different region from the database, so data survives if the main server fails. | Backup Scheduler |
| E1 | **Payment Gateway** *(external)* | An outside payment service that accepts GCash now and cards next year. It tells the system whether a payment succeeded. | Payment Service |
| E2 | **Shop's GCash App** *(external)* | The shop's own GCash account. It has no direct link to the system. Staff read the day's actual GCash total from it and type the total into the Staff App. | Admin / Cashier |

### 4.1.2 Interfaces

| ID | From → To | What passes through | How |
|---|---|---|---|
| I1 | Staff App → API Layer | Login, new orders, status changes, payment records, verification decisions, menu, recipe, stock and account changes, expenses, report requests | HTTPS (REST / JSON) |
| I2 | Customer Ordering Site → API Layer | Menu requests, new online orders, delivery address or pickup time, proof-of-payment upload, tracking requests | HTTPS (REST / JSON) |
| I3 | API Layer → Staff App and Customer Ordering Site | Live updates: new orders in the barista queue (≤ 3 s), status changes on the tracking page, low-stock alerts | Secure WebSocket (WSS) |
| I4 | Application server ↔ Cloud Database | Reading and saving all records | Encrypted database connection (TLS) |
| I5 | Application server ↔ File Storage | Uploading and loading drink pictures and proofs of payment | HTTPS |
| I6 | Payment Service ↔ Payment Gateway | The system sends a payment request (amount, order number). The gateway sends back the result (paid or failed) by webhook. No card data is stored. | HTTPS API + webhook |
| I7 | Cloud Database → Backup Storage | Nightly full backup after closing, 30-day retention | Scheduled encrypted copy |
| I8 | Shop's GCash App → Staff App | Staff read the actual GCash total and type it into the reconciliation screen | Manual entry (no direct link) |

**User interface.** Both apps are designed for touch screens first. Buttons are large and labels are clear. A usual walk-in order takes 3 taps or fewer: tap a drink (default size, quantity 1), tap **Add**, tap **Confirm**. Size, add-ons and quantity are changed only when needed.

---

## 4.2 Physical Arrangement of Devices in a Typical Network

*(Insert Figure 4.2: Physical Arrangement of Devices)*

The shop does not keep a server on-site. All data lives in the cloud, so the shop needs only its phones or tablets and an internet connection.

**At the shop**

- **Counter phone or tablet (1):** used by the Admin or Cashier to take walk-in orders, record payments, verify online proofs of payment, and hand over orders. The shop's GCash app is also on this device for end-of-day checking.
- **Barista tablet or phone (1–2):** shows the live order queue and stock levels. The barista marks orders Preparing and Ready.
- **Wi-Fi router (1):** connects the shop's devices to the internet through the shop's ISP line (fiber or DSL), secured with WPA2.
- **Mobile data (backup):** if the Wi-Fi goes down, the devices switch to mobile data so the shop can keep taking orders.

**In the cloud**

- **Application server:** runs the Staff App, the Customer Ordering Site and the API.
- **Database:** keeps all records.
- **File storage:** keeps pictures and proofs of payment.
- **Backup storage:** in a separate region, holding 30 days of nightly backups.

**Outside the shop**

- **Customers' smartphones:** reach the ordering site over their own mobile data or any Wi-Fi.
- **Payment gateway:** connects to the application server over the internet.

All traffic between devices and the server uses HTTPS. This matches the equipment list in 5.2.8: 2–3 phones or tablets, a router or mobile data, 1 cloud server and database, and 1 payment service.

---

## 4.3 User Flow Diagram

*(Insert Figures 4.3a, 4.3b and 4.3c: User Flow Diagrams)*

This is a new flow that replaces the QuickBrew flow. It also fixes three gaps found while checking the requirements.

### 4.3a Customer Online Ordering

1. The customer opens the ordering site, browses the menu by category, and adds drinks with size, add-ons and quantity.
2. The customer chooses **pickup** (as soon as possible or a later time) or **delivery** (an address inside the service area).
3. If the order is a **bulk order (10–30 cups)**, it must be scheduled at least **2 hours ahead** and needs at least a **50% down payment**.
4. The customer enters their name and mobile number, accepts the Data Privacy notice, and reviews the order summary and total.
5. The customer pays in one of two ways:
   - **Payment gateway** (GCash now, card next year), in full or 50%. The order is confirmed automatically once the payment succeeds.
   - **Shop's GCash QR**, then **upload proof of payment**. The order waits as *Awaiting verification* until the Cashier checks it. A rejected proof goes back to the customer with a reason so they can upload it again.
6. Once confirmed, the order is **Received** and stock is deducted. The customer then watches it move to **Preparing** and **Ready**.
7. The order ends as **Picked up** (any balance is paid at the counter) or **Out for delivery → Delivered** (any balance is collected on delivery).

### 4.3b Staff Order Handling (Cashier and Barista)

- **Cashier, walk-in:** log in with a staff PIN, tap the drinks, review the order summary, record the payment (cash or GCash QR), and confirm. The order is saved, stock is deducted, and the order goes to the barista queue.
- **Cashier, online proofs:** open the *To verify* list and check the amount and reference number in the shop's GCash app. Accept the payment (the order becomes Received and goes to the queue), or reject it with a reason.
- **Barista:** the queue updates live and is sorted by pickup time. Scheduled bulk orders appear when it is time to make them. The barista marks the order **Preparing**, makes the drinks, then marks it **Ready**.
- **Hand-over:** the Cashier collects any balance and marks the order **Picked up**, or books a courier and marks it **Out for delivery → Delivered**.
- Staff screens log out automatically when left idle.

### 4.3c Admin End of Day and Weekly Restock

1. After closing (about 7 PM), the Admin opens the daily sales summary, grouped by cash, GCash and card.
2. The Admin records the day's expenses.
3. The Admin types in the **actual GCash total** from the shop's GCash app. If it does not match the recorded total, the system shows the difference. The Admin then checks the GCash orders and the audit log and writes a note.
4. The Admin saves the end-of-day report.
5. On **Saturday**, the last open day of the week, the Admin reviews the automatic **weekly restock checklist**. Restocking happens on the days off, and the deliveries are recorded so stock levels update.
6. The nightly backup runs automatically.

---

## 4.4 Use Case Diagram

*(Insert Figure 4.4: Use Case Diagram)*

**Actors:** Customer, Cashier, Barista, Admin, and Payment Gateway (an outside system). The Admin **inherits** every Cashier use case, which the generalization arrow shows. This matches 5.1.1: Christian and Kevin handle both the Admin and Cashier functions.

| Actor | Use cases |
|---|---|
| Customer | Browse Menu; Place Online Order («include» Pay Online); Place Bulk Order («extend» Place Online Order); Upload Proof of Payment («extend» Pay Online); Track Order Status |
| Cashier | Log In; Take Walk-in Order («include» Review Order Summary, Record Payment, Deduct Stock); Verify Online Payment; Hand Over Order (Picked up / Delivered) |
| Barista | Log In; View Order Queue; Update Order Status (Preparing / Ready); View Stock & Low-stock Alerts |
| Admin | All Cashier use cases, plus: Manage Staff Accounts; Manage Menu, Prices & Pictures; Manage Recipes; Update Stock / Restock; Get Weekly Restock Checklist; View Daily Sales Summary; Reconcile GCash Payments; Record Expenses; Cancel Order (with reason); View Audit Log |
| Payment Gateway | Pay Online |

---

## 4.5 Context Diagram

*(Insert Figure 4.5: Context Diagram)*

The context diagram (Level 0) shows the whole system as one process and the data that flows between it and each outside entity.

| Entity | Data into the system | Data out of the system |
|---|---|---|
| Customer | Order details (drinks, size, add-ons, quantity); pickup time or delivery address; name and mobile number; proof of payment | Menu and prices; order summary and total; payment confirmation; order status updates |
| Cashier | Walk-in order; payment record (cash or GCash); payment verification decision; hand-over (picked up or delivered) | Order summary and total; online payments to verify; orders ready for hand-over |
| Barista | Order status updates (Preparing, Ready) | Order queue; stock levels and low-stock alerts |
| Admin | Menu, prices and pictures; recipes and stock updates; staff accounts; expenses; actual GCash total; order cancellation and reason | Daily sales summary; GCash difference; weekly restock checklist; low-stock alerts; audit log |
| Payment Gateway | Payment result (paid or failed) | Payment request (amount, order number) |

The shop's GCash app and delivery couriers are outside the system and exchange no data with it directly. Staff use them on their own and type the results into the system.

---

## Appendix: Gaps Filled and Suggested Chapter 5 Wording

I checked the requirements again and found these problems. Chapter 4 fixes each one as follows.

| # | Problem in the requirements | Decision used in Chapter 4 |
|---|---|---|
| 1 | The four statuses end at "Picked up", so a delivery order has no last step. | Delivery orders go Received → Preparing → Ready → **Out for delivery → Delivered**. |
| 2 | 5.1.1 says customers upload proof and the shop checks it, but 5.2.3 says GCash payments go through a payment service. | Both are supported. Gateway payments confirm automatically. A manual GCash QR payment needs a proof upload that the Cashier verifies. |
| 3 | Bulk orders (10–30 cups) have no lead time, so a 30-cup order could be due in minutes. | Bulk orders must be scheduled **at least 2 hours ahead** and need a **50% down payment**. *(Confirm the 2 hours with the shop.)* |
| 4 | Baristas mark only "being made" and "ready", so no one marks an order Picked up or Delivered. | The **Cashier** marks the hand-over (Picked up, or Out for delivery → Delivered). |
| 5 | Who delivers is not stated. | The shop books a third-party courier. The system records the address and status but does not connect to the courier. |
| 6 | It is not clear when stock goes down, or what happens on a cancellation. | Stock is deducted when the order is **Received** (confirmed) and returned if the Admin cancels before it is made. |
| 7 | "3 taps or less" conflicts with choosing size, add-ons and quantity. | Defaults (regular size, quantity 1, no add-ons) make a usual order 3 taps. Changes add taps only when needed. |
| 8 | Online orders could be placed outside shop hours. | Orders can only be scheduled for shop hours (Tuesday to Saturday, 6:30 AM – 7 PM). |
| 9 | Customer accounts are not defined. | Customers order with a name and mobile number and track the order from their order page. No password is needed. |

**Suggested wording to replace the QuickBrew mentions in Chapter 5:**

- *Online Ordering:* "Customers should be able to see the status of their order: Received, Preparing, Ready, and then Picked up, or Out for delivery and Delivered."
- *Payment Integration:* "Customers should be able to pay online, in full or as a partial down payment (for example, 50%), either through the payment service or by paying the shop's GCash QR and uploading proof of payment, which the shop verifies before confirming the order."
- *Menu Display:* "The Admin should be able to add, change, or remove the products, prices, and pictures that customers see, grouped by categories such as Coffee, Milk tea, and Frappe."
- *5.1.1 Payment Integration:* replace "following the flow of the QuickBrew prototype" with "Payments made through the payment service are confirmed automatically."
