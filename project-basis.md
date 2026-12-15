# Project Basis: Seven Coffee & Tea Ordering System (SIA project)

The client is **Seven Coffee & Tea**, a coffee and tea shop. The project is a design and project proposal, and we hope to include a prototype.

Sections to produce (Chapter 4):

- 4.1 High Level Components and Interfaces
  - 4.1.1 Components
  - 4.1.2 Interfaces (written as "4.2.2" in the original outline)
- 4.2 Physical Arrangement of Devices in a Typical Network
- 4.3 User Flow Diagram
- 4.4 Use Case Diagram
- 4.5 Context Diagram

## Decisions (2026-12-15)

- Diagrams are made in **draw.io** (editable .drawio files).
- **QuickBrew's flow will be replaced** with a new, better one. The Chapter 5 text below still says "matching/following the QuickBrew prototype" in three places (Online Ordering, Payment Integration, Menu Display). Update that wording once the new flow is settled.

Everything below is the team's own text (Chapter 5), kept word for word as the basis.

---

## 5.1 Functional Requirements

Functional requirements for the Seven Coffee & Tea Ordering System describe the exact features and functions needed to meet the needs of both customers and shop staff. Below are the functional requirements for this system.

**User Roles and Access:**
* The system should have four roles: Admin, Cashier, Barista, and Customer.
* The staff screens should only open for the shop's staff.
* The Admin should be able to add or remove staff accounts.

**Order Taking:**
* The Admin and Cashier should be able to enter orders on a tablet or phone as the main way of taking orders, instead of handwritten order slips.
* Staff should be able to choose the product, size, quantity, and add-ons.
* The system should add up the total price automatically.
* The system should show an order summary to check before the order is saved.

**Order Queue:**
* Baristas should be able to see new orders in a list.
* Baristas should be able to mark an order as being made or ready.

**Online Ordering:**
* Customers should be able to order online for pickup or delivery.
* Customers should be able to place bulk orders (10 to 30 cups).
* Customers should be able to see the status of their order across four stages (Received, Preparing, Ready, Picked up), matching the flow of the existing QuickBrew prototype.

**Payment Integration:**
* The system should record if the payment is cash, GCash, or card (card is planned for next year).
* Customers should be able to pay online, in full or as a partial down payment (for example, 50%), following the flow of the QuickBrew prototype where the shop verifies the payment before confirming.
* Staff should be able to compare the GCash payments recorded in the system with the actual GCash transactions in the GCash app at the end of the day.

**Menu Display:**
* The Admin should be able to add, change, or remove the products, prices, and pictures that customers see, as already demonstrated by the QuickBrew prototype, which shows a full drink menu with prices and categories such as Coffee, Milk tea, and Frappe.

**Inventory Management:**
* The system should keep the stock of supplies (coffee beans, milk, cups, and others).
* The stock should go down automatically when an order is made.
* The system should alert staff when a supply is low, so they can restock before it runs out.
* The system should give a weekly restock checklist.

**Sales and Reports:**
* The system should make a sales summary at the end of each day.
* The Admin should be able to record expenses.

### 5.1.1 Functional Requirement Description

**User Roles and Access:**
* Each person who uses the system has a role. The role decides what the person may see and do. The roles are access levels, not fixed people, because the shop's duties rotate.
* The Admin and Cashier functions are for Christian and Kevin, the two staff who handle the cashier. Baristas may only see the order list and the stock. All five staff are trained baristas.
* Customers may only order, pay, and track their own orders. The staff screens are only for the shop's staff, and customers cannot open them.

**Order Taking:**
* The cashier may pick the products on a tablet or phone, choose the size and add-ons, and type the quantity. This replaces handwritten order slips as the main way of taking orders.
* The system adds up the total, so staff do not need to compute by hand.
* Before the order is saved, the system shows a summary of the items, sizes, quantities, and total. The cashier checks this list and confirms it. This catches mistakes in order taking, which is when handwritten orders are most likely to be wrong.

**Order Queue:**
* After an order is saved, it goes to the barista list right away. Baristas can see what to make next.
* When a barista finishes a drink, they may mark it as being made or ready. The customer can then see the new status.

**Online Ordering:**
* Customers may choose their drinks on a phone, pick a pickup time or give a delivery address, and send the order.
* Bulk orders from students and workers (10 to 30 cups) go into the same order list as walk-in orders.
* Customers may check if their order is Received, Preparing, Ready, or Picked up. They do not need to call or message the shop.

**Payment Integration:**
* Every order records how it was paid: cash, GCash, or card later.
* Customers may pay online in full, or pay a partial down payment (for example, 50%) and upload proof of payment. The shop checks the payment before confirming the order, following the flow of the QuickBrew prototype.
* At the end of the day, staff may compare the GCash payments recorded in the system with the actual GCash transactions shown in the GCash app. The recorded total comes from the orders saved in the system, while the actual total comes from the GCash account itself. If the two numbers are different, the system shows the difference.

**Menu Display:**
* The Admin may update the menu in the system. Changes show to customers right away.
* The menu has the name, price, and picture of each drink.

**Inventory Management:**
* The system keeps a list of supplies and how much of each is left.
* Each drink has a simple recipe (for example, grams of beans per cup). When an order is made, the system lowers the stock by that amount. The Admin sets the amount for each drink.
* When a supply goes below a set level, the system shows a low-stock alert, so staff can restock before supplies run out.
* Every week, the system makes a restock checklist of what to buy. The shop restocks weekly, so this fits their routine.

**Sales and Reports:**
* At the end of the day, the system adds up all orders and shows the total, grouped by cash, GCash, and card.
* The Admin may write down expenses (date, what it was for, and how much). Expenses show in the daily summary.

---

## 5.2 Non-Functional Requirements

Non-functional requirements define guidelines for the system's functioning rather than particular actions. They include factors like performance, security, usability, dependability, and scalability. Here are the non-functional needs for the Seven Coffee & Tea Ordering System. The numbers below come from the interview: more than 100 cups a day, 5 staff, 2 staff handling the cashier, open Tuesday to Saturday from 6:30 AM to about 7 PM.

### 5.2.1 System Audit

A system audit for the Seven Coffee & Tea Ordering System is a review that checks if the system works properly and keeps data safe. Here is what the audit covers:

**Audit Trails:**
* The system should record every order, payment, stock change, and expense with the date, time, and the user who did it.
* Changes to prices, stock levels, and user roles should also be recorded.

**Reviewing Records:**
* The Admin should be able to look at the records by date or by user.
* Baristas should not be able to delete any record. Only the Admin may cancel an order, and a reason must be written.

### 5.2.2 System Control

System controls are safeguards that keep the system safe and correct. Here are the important system controls for the Seven Coffee & Tea Ordering System:

**Access Controls:**
* Role-based access should be used. The Admin has full access, the Cashier handles orders and payments, and the Barista may only see the order list and the stock.
* Only the Admin may change the menu, prices, recipes, and staff accounts.

**Order Controls:**
* The system should ask the user to confirm before an order is cancelled or the stock is changed.
* A finished and paid order should not be changed, except by the Admin.

### 5.2.3 System Security

System security protects the shop's data, keeps payments safe, and keeps the trust of customers. Here are the main areas of system security:

**Authentication and Access Control:**
* Only the shop's staff should be able to open the staff screens, and each role should only see what it needs.
* The staff screen should close by itself when it is not used for a while, so others cannot use the tablet or phone at the counter.

**Secure Communication:**
* Data moving between the device and the server should use a secure connection (HTTPS).

**Payment Safety:**
* The system should not keep card details. Card and GCash payments go through a payment service, and the system only saves the result.

**Data Protection and Privacy:**
* Customer name, phone number, and address should be used only for the order and kept private, following the Data Privacy Act of 2012.

### 5.2.4 Backup and Disaster Recovery

This section is about keeping the shop's data safe and getting the system working again after a problem.

**Automated Regular Backups:**
* The system should save a backup of its data every day after the shop closes.
* Backups from the last 30 days should be kept.

**Off-site Storage:**
* The backup should be saved in a different place (cloud storage), so it is safe if the shop's device is lost or broken.

**Disaster Recovery:**
* If the system fails, the goal is to get it working again within 4 hours.
* If the system is down, staff may write orders on paper like they do now, and type them in when the system is back.

### 5.2.5 Usability of the Requirement

Usability is about how easy the system is to use for the shop's staff and customers.

**Intuitive User Interface:**
* The system should be made for phones and tablets first, because the shop only has phones now.
* A usual order should take 3 taps or less.

**Clear Instructions:**
* Buttons should be big and labels should be clear, because the counter is busy and staff work fast.

**User Training:**
* New staff should be able to learn how to take orders in one shift, without long training.

### 5.2.6 System Availability

**Operating Hours:**
* The system should be ready during shop hours: Tuesday to Saturday, from 6:30 AM to 7 PM, and until the shop closes.
* The system targets 99% availability during shop hours.

**Scheduled Maintenance:**
* Updates and fixes should be done when the shop is closed (Sunday or Monday).

**Internet Connection:**
* The system needs an internet connection (Wi-Fi or mobile data) for online orders, payments, and the cloud database.

### 5.2.7 System Performance

**Response Time:**
* An order should be saved within 2 seconds after the user taps confirm.
* A new order should show in the barista list within 3 seconds.
* The end-of-day report should be ready within 10 seconds.

**Scalability:**
* The system should handle more than 100 cups a day, and more when the shop grows.
* The system should handle bulk orders of 10 to 30 cups in one order.

### 5.2.8 Number of Users and IT Equipment

**Number of Users:**
* Admin and Cashier: 2 users (Christian and Kevin).
* Baristas: 3 users.
* Customers: anyone who orders online. The number is not limited.

**IT Equipment:**
* Tablets or Smartphones: 2 to 3 (one at the counter, one or two for the baristas). The shop only has phones now.
* Networking Equipment: an internet connection (Wi-Fi router or mobile data).
* Server: 1 cloud server and database, to keep the data and the backups. The shop has none now.
* Payment Service: 1 service for GCash and card. The shop has GCash QR now, and card is planned for next year.
