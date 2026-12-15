-- Seven Coffee & Tea Ordering System: tables
-- Money is whole centavos (int). Times are timestamptz; the shop day is Asia/Manila.

create extension if not exists pgcrypto;

create table public.staff_profiles (
  id uuid primary key references auth.users (id),
  username text not null unique,
  display_name text not null,
  role text not null check (role in ('admin', 'cashier', 'barista')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id),
  name text not null,
  description text not null default '',
  image_path text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  name text not null,
  price int not null check (price >= 0),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, name)
);
create unique index product_sizes_one_default on public.product_sizes (product_id) where is_default;

create table public.addons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  price int not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.supplies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  unit text not null,
  qty numeric not null default 0,
  low_level numeric not null default 0,
  target_level numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  product_size_id uuid not null references public.product_sizes (id),
  supply_id uuid not null references public.supplies (id),
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (product_size_id, supply_id)
);

create table public.addon_recipes (
  id uuid primary key default gen_random_uuid(),
  addon_id uuid not null references public.addons (id),
  supply_id uuid not null references public.supplies (id),
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (addon_id, supply_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  tracking_token text not null unique,
  channel text not null check (channel in ('walk_in', 'online')),
  fulfilment text not null check (fulfilment in ('pickup', 'delivery')),
  pickup_at timestamptz,
  address text,
  customer_name text not null default '',
  customer_phone text not null default '',
  status text not null check (status in (
    'awaiting_payment', 'awaiting_verification', 'received', 'preparing', 'ready',
    'picked_up', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal int not null check (subtotal >= 0),
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  total int not null check (total >= 0),
  amount_paid int not null default 0 check (amount_paid >= 0),
  is_bulk boolean not null default false,
  cancel_reason text,
  stock_deducted boolean not null default false,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders (status);
create index orders_created_idx on public.orders (created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  product_size_id uuid not null references public.product_sizes (id),
  product_name text not null,
  size_name text not null,
  unit_price int not null check (unit_price >= 0),
  qty int not null check (qty >= 1),
  line_total int not null check (line_total >= 0),
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_item_addons (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id),
  addon_id uuid not null references public.addons (id),
  name text not null,
  price int not null check (price >= 0),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  method text not null check (method in ('cash', 'gcash', 'card')),
  path text not null check (path in ('counter', 'qr', 'gateway')),
  amount int not null check (amount > 0),
  status text not null check (status in ('pending', 'verified', 'rejected', 'paid')),
  proof_path text,
  reference text,
  gateway_ref text unique,
  reject_reason text,
  verified_by uuid references auth.users (id),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_paid_at_idx on public.payments (paid_at);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  supply_id uuid not null references public.supplies (id),
  delta numeric not null,
  reason text not null,
  order_id uuid references public.orders (id),
  actor uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  purpose text not null,
  amount int not null check (amount > 0),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.gcash_reconciliations (
  id uuid primary key default gen_random_uuid(),
  day date not null unique,
  recorded int not null,
  actual int not null,
  difference int not null,
  note text not null default '',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor uuid,
  actor_label text not null,
  table_name text not null,
  row_id uuid,
  action text not null,
  old jsonb,
  new jsonb
);
create index audit_log_at_idx on public.audit_log (at);
create index audit_log_actor_idx on public.audit_log (actor);

create table public.settings (
  id int primary key default 1 check (id = 1),
  bulk_lead_hours int not null default 2,
  min_down_percent int not null default 50,
  delivery_fee int not null default 5000,
  service_area text not null default 'Within 3 km of the shop',
  idle_minutes int not null default 5,
  gcash_qr_path text,
  gcash_name text not null default 'Seven Coffee & Tea'
);
insert into public.settings (id) values (1);

-- Daily order counter for codes like S7-0007 (Manila day).
create table public.order_counters (
  day date primary key,
  last int not null default 0
);
