# Entity Relationship Diagram

The database of the Seven Coffee & Tea ordering system. GitHub draws this diagram from the text below, so to change it, edit the text and commit.

- **PK** = primary key, **FK** = foreign key, **UK** = unique.
- Money is stored in whole centavos (₱120.00 is `12000`).
- `auth_users` is Supabase's own sign-in table (`auth.users`). Only its key is shown.

```mermaid
---
title: 4.7 Entity Relationship Diagram
config:
  theme: base
  look: classic
  fontFamily: Helvetica
  themeVariables:
    fontFamily: Helvetica
    fontSize: 15px
    primaryColor: "#ECECFF"
    mainBkg: "#ECECFF"
    primaryTextColor: "#333333"
    primaryBorderColor: "#333333"
    nodeBorder: "#333333"
    lineColor: "#333333"
    textColor: "#333333"
    titleColor: "#000000"
    tertiaryColor: "#E8E8E8"
    edgeLabelBackground: "#E8E8E8"
    rowOdd: "#FFFFFF"
    rowEven: "#FFFFFF"
---
erDiagram
    auth_users ||--o| staff_profiles : "is a staff member"
    auth_users ||--o| customer_profiles : "is a customer"
    auth_users |o--o{ orders : "places or records"
    auth_users |o--o{ payments : "verifies"
    auth_users |o--o{ stock_movements : "makes"
    auth_users |o--o{ expenses : "records"
    auth_users |o--o{ gcash_reconciliations : "records"

    categories ||--o{ products : "groups"
    products ||--o{ product_sizes : "comes in"
    products ||--o{ product_addons : "offers"
    addons ||--o{ product_addons : "offered on"
    product_sizes ||--o{ recipes : "is made with"
    supplies ||--o{ recipes : "used in"
    addons ||--o{ addon_recipes : "is made with"
    supplies ||--o{ addon_recipes : "used in"

    orders ||--o{ order_items : "contains"
    product_sizes ||--o{ order_items : "ordered as"
    order_items ||--o{ order_item_addons : "has"
    addons ||--o{ order_item_addons : "added as"
    orders ||--o{ payments : "is paid by"
    supplies ||--o{ stock_movements : "changes through"
    orders |o--o{ stock_movements : "deducts"

    auth_users {
        uuid id PK
    }
    staff_profiles {
        uuid id PK, FK
        text username UK
        text display_name
        text role "admin, cashier or barista"
        boolean active
        timestamptz created_at
    }
    customer_profiles {
        uuid id PK, FK
        text full_name
        text phone
        text address
        timestamptz created_at
        timestamptz updated_at
    }
    categories {
        uuid id PK
        text name UK
        int sort
        timestamptz created_at
    }
    products {
        uuid id PK
        uuid category_id FK
        text name
        text description
        text image_path
        boolean active
        int sort
        timestamptz created_at
    }
    product_sizes {
        uuid id PK
        uuid product_id FK
        text name
        int price
        boolean is_default
        timestamptz created_at
    }
    addons {
        uuid id PK
        text name UK
        int price
        boolean active
        timestamptz created_at
    }
    product_addons {
        uuid product_id PK, FK
        uuid addon_id PK, FK
        timestamptz created_at
    }
    supplies {
        uuid id PK
        text name UK
        text unit
        numeric qty
        numeric low_level
        numeric target_level
        timestamptz created_at
    }
    recipes {
        uuid id PK
        uuid product_size_id FK
        uuid supply_id FK
        numeric amount
        timestamptz created_at
    }
    addon_recipes {
        uuid id PK
        uuid addon_id FK
        uuid supply_id FK
        numeric amount
        timestamptz created_at
    }
    orders {
        uuid id PK
        text code UK "S7-MMDD-NNN"
        text tracking_token UK
        text channel "walk_in or online"
        text fulfilment "pickup or delivery"
        timestamptz pickup_at
        text address
        text customer_name
        text customer_phone
        text status
        int subtotal
        int delivery_fee
        int total
        int amount_paid
        boolean is_bulk
        text cancel_reason
        boolean stock_deducted
        uuid created_by FK "staff, empty if online"
        uuid customer_id FK "empty for guests"
        numeric delivery_lat
        numeric delivery_lng
        numeric delivery_km
        timestamptz created_at
        timestamptz updated_at
    }
    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_size_id FK
        text product_name
        text size_name
        int unit_price
        int qty
        int line_total
        timestamptz created_at
    }
    order_item_addons {
        uuid id PK
        uuid order_item_id FK
        uuid addon_id FK
        text name
        int price
        timestamptz created_at
    }
    payments {
        uuid id PK
        uuid order_id FK
        text method "cash, gcash or card"
        text path "counter, qr or gateway"
        int amount
        text status "pending, verified, rejected or paid"
        text proof_path
        text reference
        text gateway_ref UK
        text reject_reason
        uuid verified_by FK
        timestamptz paid_at
        timestamptz created_at
    }
    stock_movements {
        uuid id PK
        uuid supply_id FK
        numeric delta
        text reason
        uuid order_id FK "empty for restocks and counts"
        uuid actor FK
        timestamptz created_at
    }
    expenses {
        uuid id PK
        date spent_on
        text purpose
        int amount
        uuid created_by FK
        timestamptz created_at
    }
    gcash_reconciliations {
        uuid id PK
        date day UK
        int recorded
        int actual
        int difference
        text note
        uuid created_by FK
        timestamptz created_at
    }
```

## Tables with no relationships

These are real tables with no foreign keys, so they are drawn separately.

```mermaid
---
title: 4.7 Entity Relationship Diagram (Tables with No Relationships)
config:
  theme: base
  look: classic
  fontFamily: Helvetica
  themeVariables:
    fontFamily: Helvetica
    fontSize: 15px
    primaryColor: "#ECECFF"
    mainBkg: "#ECECFF"
    primaryTextColor: "#333333"
    primaryBorderColor: "#333333"
    nodeBorder: "#333333"
    lineColor: "#333333"
    textColor: "#333333"
    titleColor: "#000000"
    tertiaryColor: "#E8E8E8"
    edgeLabelBackground: "#E8E8E8"
    rowOdd: "#FFFFFF"
    rowEven: "#FFFFFF"
---
erDiagram
    audit_log {
        uuid id PK
        timestamptz at
        uuid actor "who did it"
        text actor_label
        text table_name
        uuid row_id
        text action
        jsonb old
        jsonb new
    }
    settings {
        int id PK "always 1"
        int bulk_lead_hours
        int min_down_percent
        int delivery_fee
        text service_area
        int idle_minutes
        text gcash_qr_path
        text gcash_name
        numeric shop_lat
        numeric shop_lng
        numeric delivery_max_km
    }
    order_counters {
        date day PK
        int last "last order number that day"
    }
```
