-- Delivery addresses come from the map: each delivery order keeps its pin and road distance,
-- addresses outside the delivery radius are refused, and the ETA history includes the distance.

alter table public.orders add column delivery_lat numeric, add column delivery_lng numeric, add column delivery_km numeric;
alter table public.settings
  add column shop_lat numeric not null default 14.62639,
  add column shop_lng numeric not null default 121.061,
  add column delivery_max_km numeric not null default 5 check (delivery_max_km > 0);
-- The radius is now enforced, so the customer-facing text says the same.
update public.settings set service_area = 'Within 5 km of the shop' where service_area = 'Within 3 km of the shop';

create or replace view public.public_settings as
  select delivery_fee, service_area, bulk_lead_hours, min_down_percent, gcash_name, gcash_qr_path,
         shop_lat, shop_lng, delivery_max_km
  from public.settings where id = 1;
grant select on public.public_settings to anon, authenticated;

create or replace function public.distance_km(lat1 numeric, lng1 numeric, lat2 numeric, lng2 numeric) returns numeric
language sql immutable as $$
  select (2 * 6371 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))))::numeric
$$;

create or replace function public.place_online_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  st public.settings; v_order uuid; v_code text; v_token text; v_totals jsonb;
  v_fulfil text := p->>'fulfilment'; v_pickup timestamptz := nullif(p->>'pickup_at', '')::timestamptz;
  v_fee int := 0; v_total int; v_bulk boolean;
  v_lat numeric := nullif(p->>'lat', '')::numeric; v_lng numeric := nullif(p->>'lng', '')::numeric;
  v_km numeric; v_straight numeric;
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
    if v_lat is null or v_lng is null or v_lat not between -90 and 90 or v_lng not between -180 and 180 then
      raise exception 'Pick your address from the suggestions so we can find you on the map.';
    end if;
    v_straight := public.distance_km(st.shop_lat, st.shop_lng, v_lat, v_lng);
    if v_straight > st.delivery_max_km then
      raise exception 'That address is outside our delivery area (within % km of the shop).', st.delivery_max_km;
    end if;
    -- road distance from the app's router; never shorter than the straight line, never absurd
    v_km := nullif(p->>'km', '')::numeric;
    if v_km is null or v_km < v_straight or v_km > v_straight * 4 then v_km := round(v_straight * 1.4, 2); end if;
    v_fee := st.delivery_fee;
  end if;

  v_code := public.next_order_code();
  v_token := encode(extensions.gen_random_bytes(18), 'hex');
  insert into public.orders (code, tracking_token, channel, fulfilment, pickup_at, address,
                             customer_name, customer_phone, status, subtotal, delivery_fee, total,
                             delivery_lat, delivery_lng, delivery_km)
  values (v_code, v_token, 'online', v_fulfil, v_pickup, nullif(trim(p->>'address'), ''),
          trim(p->>'customer_name'), trim(p->>'customer_phone'), 'awaiting_payment', 0, v_fee, 0,
          case when v_fulfil = 'delivery' then v_lat end, case when v_fulfil = 'delivery' then v_lng end,
          case when v_fulfil = 'delivery' then v_km end)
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

-- ---------- ETA history ----------
-- One row per order with the time it reached each stage (from the audit log) and its basket.
-- queue_cups: cups of other orders already waiting at the bar when this one was received.
drop function public.eta_history(int);
create function public.eta_history(p_days int default 90)
returns table (order_id uuid, fulfilment text, received_at timestamptz, ready_at timestamptz, out_at timestamptz,
               delivered_at timestamptz, cups int, lines int, addons int, queue_cups int, km numeric)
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
    select o.id, o.fulfilment, o.delivery_km, coalesce(sum(oi.qty), 0)::int cups, count(oi.id)::int lines,
      (select count(*)::int from public.order_item_addons a join public.order_items i on i.id = a.order_item_id where i.order_id = o.id) addons
    from public.orders o left join public.order_items oi on oi.order_id = o.id
    where o.status <> 'cancelled' group by o.id
  )
  select t.oid, b.fulfilment, t.received_at, t.ready_at, t.out_at, t.delivered_at, b.cups, b.lines, b.addons,
    (select coalesce(sum(b2.cups), 0)::int from t t2 join b b2 on b2.id = t2.oid
     where t2.oid <> t.oid and t2.received_at < t.received_at and coalesce(t2.ready_at, 'infinity') > t.received_at),
    b.delivery_km
  from t join b on b.id = t.oid
  where t.received_at is not null and t.ready_at is not null
  order by t.received_at desc limit 2000
$$;


create or replace function public.update_settings(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if (p->>'delivery_fee')::int < 0 then raise exception 'The delivery fee cannot be negative.'; end if;
  if (p->>'idle_minutes')::int not between 1 and 60 then raise exception 'Idle logout must be 1 to 60 minutes.'; end if;
  if (p->>'delivery_max_km')::numeric not between 0.5 and 30 then raise exception 'The delivery radius must be 0.5 to 30 km.'; end if;
  update public.settings set
    delivery_fee = coalesce((p->>'delivery_fee')::int, delivery_fee),
    service_area = coalesce(nullif(trim(p->>'service_area'), ''), service_area),
    gcash_name = coalesce(nullif(trim(p->>'gcash_name'), ''), gcash_name),
    gcash_qr_path = case when p ? 'gcash_qr_path' then nullif(p->>'gcash_qr_path', '') else gcash_qr_path end,
    idle_minutes = coalesce((p->>'idle_minutes')::int, idle_minutes),
    delivery_max_km = coalesce((p->>'delivery_max_km')::numeric, delivery_max_km)
  where id = 1;
end $$;

do $$
declare f text;
begin
  foreach f in array array['place_online_order(jsonb)', 'eta_history(int)', 'update_settings(jsonb)', 'distance_km(numeric, numeric, numeric, numeric)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.place_online_order(jsonb) to service_role;
grant execute on function public.eta_history(int) to service_role;
grant execute on function public.update_settings(jsonb) to authenticated;
