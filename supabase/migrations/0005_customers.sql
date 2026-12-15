-- Customer accounts (email sign-up, Google, Facebook, Apple) and order history.
-- Customers are authenticated users WITHOUT a staff_profiles row; every staff policy and
-- function already requires a staff role, so customers see none of the shop's data.

create table public.customer_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  address text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;
revoke insert, update, delete, truncate on public.customer_profiles from anon, authenticated;
create policy own_profile on public.customer_profiles for select to authenticated using (id = auth.uid());
create trigger audit_customer_profiles after insert or update on public.customer_profiles
  for each row execute function public.audit_row();

alter table public.orders add column customer_id uuid references auth.users (id);
create index orders_customer_idx on public.orders (customer_id, created_at desc);

-- A customer creates or updates their own profile. Phone and address may be left empty
-- (filled in at first checkout); a phone, when given, must be a PH mobile number.
create or replace function public.save_my_profile(p_name text, p_phone text, p_address text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if exists (select 1 from public.staff_profiles where id = auth.uid()) then
    raise exception 'Staff accounts don''t have a customer profile.';
  end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Enter your name.'; end if;
  if coalesce(trim(p_phone), '') <> '' and trim(p_phone) !~ '^(09|\+639)\d{9}$' then
    raise exception 'Enter a mobile number like 09171234567.';
  end if;
  insert into public.customer_profiles (id, full_name, phone, address)
  values (auth.uid(), left(trim(p_name), 80), coalesce(trim(p_phone), ''), left(coalesce(trim(p_address), ''), 300))
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone,
    address = excluded.address, updated_at = now();
end $$;

-- Server only: attaches a just-placed online order to the signed-in customer.
create or replace function public.link_order_to_customer(p_order uuid, p_customer uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.staff_profiles where id = p_customer) then return; end if;
  update public.orders set customer_id = p_customer
  where id = p_order and channel = 'online' and customer_id is null;
end $$;

-- What the Orders tab shows: newest first, with what's needed to list and open each one.
create or replace function public.order_summaries(p_ids uuid[])
returns table (code text, tracking_token text, status text, fulfilment text, total int,
               created_at timestamptz, pickup_at timestamptz, items text)
language sql stable security definer set search_path = public as $$
  select o.code, o.tracking_token, o.status, o.fulfilment, o.total, o.created_at, o.pickup_at,
         (select string_agg(oi.qty || '× ' || oi.product_name, ', ' order by oi.created_at)
            from public.order_items oi where oi.order_id = o.id)
  from public.orders o where o.id = any (p_ids)
  order by o.created_at desc
$$;

create or replace function public.my_orders()
returns table (code text, tracking_token text, status text, fulfilment text, total int,
               created_at timestamptz, pickup_at timestamptz, items text)
language sql stable security definer set search_path = public as $$
  select * from public.order_summaries(array(
    select id from public.orders where customer_id = auth.uid() and auth.uid() is not null
    order by created_at desc limit 50))
$$;

-- Server only: a guest's history from the tracking tokens saved on their phone.
create or replace function public.orders_by_tokens(p_tokens text[])
returns table (code text, tracking_token text, status text, fulfilment text, total int,
               created_at timestamptz, pickup_at timestamptz, items text)
language sql stable security definer set search_path = public as $$
  select * from public.order_summaries(array(
    select id from public.orders where tracking_token = any (p_tokens[1:50])))
$$;

revoke all on function public.save_my_profile(text, text, text) from public, anon;
revoke all on function public.link_order_to_customer(uuid, uuid) from public, anon, authenticated;
revoke all on function public.order_summaries(uuid[]) from public, anon, authenticated;
revoke all on function public.my_orders() from public, anon;
revoke all on function public.orders_by_tokens(text[]) from public, anon, authenticated;
grant execute on function public.save_my_profile(text, text, text) to authenticated;
grant execute on function public.my_orders() to authenticated;
grant execute on function public.link_order_to_customer(uuid, uuid) to service_role;
grant execute on function public.order_summaries(uuid[]) to service_role;
grant execute on function public.orders_by_tokens(text[]) to service_role;
