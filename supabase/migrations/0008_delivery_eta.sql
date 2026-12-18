-- Delivery is as soon as possible only (no scheduled or bulk deliveries), add-ons are chosen
-- per drink, and the history the delivery ETA model learns from.

-- ---------- add-ons per drink ----------
create table public.product_addons (
  product_id uuid not null references public.products (id),
  addon_id uuid not null references public.addons (id),
  created_at timestamptz not null default now(),
  primary key (product_id, addon_id)
);
alter table public.product_addons enable row level security;
revoke insert, update, delete, truncate on public.product_addons from anon, authenticated;
create policy menu_read on public.product_addons for select to anon, authenticated using (true);
-- Every existing drink keeps offering every add-on it offered before.
insert into public.product_addons (product_id, addon_id) select p.id, a.id from public.products p cross join public.addons a
on conflict do nothing;

create or replace function public.add_order_items(p_order uuid, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; v_qty int; v_size record; v_addon record; v_item uuid;
  v_unit int; v_subtotal int := 0; v_cups int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one drink.';
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((it->>'qty')::int, 0);
    if v_qty < 1 then raise exception 'Add at least one drink.'; end if;
    v_cups := v_cups + v_qty;
  end loop;
  if v_cups > 30 then raise exception 'For orders above 30 cups, please message the shop.'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := (it->>'qty')::int;
    select s.id, s.name size_name, s.price, p.name product_name, p.id product_id into v_size
    from public.product_sizes s join public.products p on p.id = s.product_id
    where s.id = (it->>'size_id')::uuid and p.active;
    if not found then raise exception 'One of the drinks is no longer on the menu.'; end if;

    v_unit := v_size.price;
    insert into public.order_items (order_id, product_size_id, product_name, size_name, unit_price, qty, line_total)
    values (p_order, v_size.id, v_size.product_name, v_size.size_name, 0, v_qty, 0)
    returning id into v_item;

    if exists (
      select 1 from jsonb_array_elements_text(coalesce(it->'addon_ids', '[]'::jsonb)) x(id)
      where not exists (select 1 from public.product_addons pa join public.addons a on a.id = pa.addon_id
                        where pa.product_id = v_size.product_id and pa.addon_id = x.id::uuid and a.active)
    ) then
      raise exception 'That add-on is not available for this drink.';
    end if;
    for v_addon in
      select a.id, a.name, a.price from public.addons a
      where a.active and a.id in (select (jsonb_array_elements_text(coalesce(it->'addon_ids', '[]'::jsonb)))::uuid)
    loop
      insert into public.order_item_addons (order_item_id, addon_id, name, price)
      values (v_item, v_addon.id, v_addon.name, v_addon.price);
      v_unit := v_unit + v_addon.price;
    end loop;

    update public.order_items set unit_price = v_unit, line_total = v_unit * v_qty where id = v_item;
    v_subtotal := v_subtotal + v_unit * v_qty;
  end loop;
  return jsonb_build_object('subtotal', v_subtotal, 'cups', v_cups);
end $$;


create or replace function public.place_online_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  st public.settings; v_order uuid; v_code text; v_token text; v_totals jsonb;
  v_fulfil text := p->>'fulfilment'; v_pickup timestamptz := nullif(p->>'pickup_at', '')::timestamptz;
  v_fee int := 0; v_total int; v_bulk boolean;
begin
  select * into st from public.settings where id = 1;
  if v_fulfil not in ('pickup', 'delivery') then raise exception 'Choose pickup or delivery.'; end if;
  if coalesce(trim(p->>'customer_name'), '') = '' then raise exception 'Enter your name.'; end if;
  if coalesce(trim(p->>'customer_phone'), '') !~ '^(09|\+639)\d{9}$' then
    raise exception 'Enter a mobile number like 09171234567.';
  end if;
  if v_fulfil = 'delivery' then
    if coalesce(trim(p->>'address'), '') = '' then raise exception 'Enter a delivery address.'; end if;
    if v_pickup is not null then
      raise exception 'Delivery goes out as soon as your order is ready. Scheduling is for pickup.';
    end if;
    v_fee := st.delivery_fee;
  end if;

  v_code := public.next_order_code();
  v_token := encode(extensions.gen_random_bytes(18), 'hex');
  insert into public.orders (code, tracking_token, channel, fulfilment, pickup_at, address,
                             customer_name, customer_phone, status, subtotal, delivery_fee, total)
  values (v_code, v_token, 'online', v_fulfil, v_pickup, nullif(trim(p->>'address'), ''),
          trim(p->>'customer_name'), trim(p->>'customer_phone'), 'awaiting_payment', 0, v_fee, 0)
  returning id into v_order;

  v_totals := public.add_order_items(v_order, p->'items');
  v_bulk := (v_totals->>'cups')::int >= 10;
  v_total := (v_totals->>'subtotal')::int + v_fee;

  if v_fulfil = 'delivery' and v_bulk then
    raise exception 'Bulk orders are pickup only, scheduled at least % hours ahead.', st.bulk_lead_hours;
  end if;
  if v_pickup is null then
    if v_bulk then raise exception 'Bulk orders must be scheduled at least % hours ahead.', st.bulk_lead_hours; end if;
    if not public.is_shop_open(now()) then
      raise exception 'We''re closed right now — you can schedule for our next opening.';
    end if;
  else
    if v_pickup < now() then raise exception 'Pickup time is in the past.'; end if;
    if v_bulk and v_pickup < now() + make_interval(hours => st.bulk_lead_hours) then
      raise exception 'Bulk orders must be scheduled at least % hours ahead.', st.bulk_lead_hours;
    end if;
    if not public.is_shop_open(v_pickup) then
      raise exception 'Please choose a time within shop hours (Tue–Sat, 6:30 AM–7:00 PM).';
    end if;
  end if;

  update public.orders set subtotal = (v_totals->>'subtotal')::int, total = v_total, is_bulk = v_bulk
  where id = v_order;

  return jsonb_build_object('order_id', v_order, 'code', v_code, 'tracking_token', v_token,
    'total', v_total, 'min_down', ceil(v_total * st.min_down_percent / 100.0)::int);
end $$;


-- upsert_product also takes `addon_ids` (the add-ons this drink offers). Leave it out to keep them.
create or replace function public.set_product_addons(p_product uuid, p_addons jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  delete from public.product_addons where product_id = p_product
    and addon_id not in (select (jsonb_array_elements_text(p_addons))::uuid);
  insert into public.product_addons (product_id, addon_id)
  select p_product, (jsonb_array_elements_text(p_addons))::uuid on conflict do nothing;
end $$;

do $$
declare src text;
begin
  -- wrap the existing upsert_product so the add-on list is saved in the same call
  if not exists (select 1 from pg_proc where proname = 'upsert_product_core') then
    alter function public.upsert_product(jsonb) rename to upsert_product_core;
  end if;
end $$;

create or replace function public.upsert_product(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  v_id := public.upsert_product_core(p);
  if jsonb_typeof(p->'addon_ids') = 'array' then perform public.set_product_addons(v_id, p->'addon_ids'); end if;
  return v_id;
end $$;

-- ---------- ETA history ----------
-- One row per order with the time it reached each stage (from the audit log) and its basket.
-- queue_cups: cups of other orders already waiting at the bar when this one was received.
create or replace function public.eta_history(p_days int default 90)
returns table (order_id uuid, fulfilment text, received_at timestamptz, ready_at timestamptz, out_at timestamptz,
               delivered_at timestamptz, cups int, lines int, addons int, queue_cups int)
language sql stable security definer set search_path = public as $$
  with t as (
    select l.row_id oid,
      min(l.at) filter (where l.new->>'status' = 'received') received_at,
      min(l.at) filter (where l.new->>'status' = 'ready') ready_at,
      min(l.at) filter (where l.new->>'status' = 'out_for_delivery') out_at,
      min(l.at) filter (where l.new->>'status' = 'delivered') delivered_at
    from public.audit_log l
    where l.table_name = 'orders' and l.action = 'update' and l.at > now() - make_interval(days => p_days)
      and l.new->>'status' is distinct from l.old->>'status'
    group by l.row_id
  ), b as (
    select o.id, o.fulfilment, coalesce(sum(oi.qty), 0)::int cups, count(oi.id)::int lines,
      (select count(*)::int from public.order_item_addons a join public.order_items i on i.id = a.order_item_id where i.order_id = o.id) addons
    from public.orders o left join public.order_items oi on oi.order_id = o.id
    where o.status <> 'cancelled' group by o.id
  )
  select t.oid, b.fulfilment, t.received_at, t.ready_at, t.out_at, t.delivered_at, b.cups, b.lines, b.addons,
    (select coalesce(sum(b2.cups), 0)::int from t t2 join b b2 on b2.id = t2.oid
     where t2.oid <> t.oid and t2.received_at < t.received_at and coalesce(t2.ready_at, 'infinity') > t.received_at)
  from t join b on b.id = t.oid
  where t.received_at is not null and t.ready_at is not null
  order by t.received_at desc limit 2000
$$;

do $$
declare f text;
begin
  foreach f in array array['add_order_items(uuid, jsonb)', 'place_online_order(jsonb)', 'set_product_addons(uuid, jsonb)',
                           'upsert_product_core(jsonb)', 'upsert_product(jsonb)', 'eta_history(int)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.place_online_order(jsonb) to service_role;
grant execute on function public.upsert_product(jsonb) to authenticated;
grant execute on function public.eta_history(int) to service_role;

create trigger audit after insert or update or delete on public.product_addons
  for each row execute function public.audit_row();
