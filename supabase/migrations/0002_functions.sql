-- Order and payment logic. All writes go through these functions (security definer).
-- Error messages are shown to people as-is.

-- ---------- helpers ----------

create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff_profiles where id = auth.uid() and active
$$;

-- Raises unless the caller has one of the roles. The admin always passes.
create or replace function public.require_role(variadic roles text[]) returns void
language plpgsql stable security definer set search_path = public as $$
declare v_role text := public.current_role_name();
begin
  if v_role is null or not (v_role = 'admin' or v_role = any (roles)) then
    raise exception 'You do not have permission to do this.' using errcode = '42501';
  end if;
end $$;

create or replace function public.peso(c int) returns text
language sql immutable as $$ select '₱' || to_char(c / 100.0, 'FM999,999,990.00') $$;

create or replace function public.manila_day(ts timestamptz) returns date
language sql immutable as $$ select (ts at time zone 'Asia/Manila')::date $$;

-- Tue–Sat, 06:30–19:00 Manila.
create or replace function public.is_shop_open(ts timestamptz) returns boolean
language sql immutable as $$
  select extract(isodow from ts at time zone 'Asia/Manila') between 2 and 6
     and (ts at time zone 'Asia/Manila')::time >= time '06:30'
     and (ts at time zone 'Asia/Manila')::time < time '19:00'
$$;

-- Codes like S7-1216-007 (Manila day + daily counter).
create or replace function public.next_order_code() returns text
language plpgsql security definer set search_path = public as $$
declare v_day date := public.manila_day(now()); v_n int;
begin
  insert into public.order_counters (day, last) values (v_day, 1)
  on conflict (day) do update set last = public.order_counters.last + 1
  returning last into v_n;
  return 'S7-' || to_char(v_day, 'MMDD') || '-' || lpad(v_n::text, 3, '0');
end $$;

-- Prices the items from the database and inserts them for the order. Returns {subtotal, cups}.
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
    select s.id, s.name size_name, s.price, p.name product_name into v_size
    from public.product_sizes s join public.products p on p.id = s.product_id
    where s.id = (it->>'size_id')::uuid and p.active;
    if not found then raise exception 'One of the drinks is no longer on the menu.'; end if;

    v_unit := v_size.price;
    insert into public.order_items (order_id, product_size_id, product_name, size_name, unit_price, qty, line_total)
    values (p_order, v_size.id, v_size.product_name, v_size.size_name, 0, v_qty, 0)
    returning id into v_item;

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

-- Moves an order to received and deducts stock exactly once.
create or replace function public.confirm_order(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.orders set status = 'received', stock_deducted = true, updated_at = now()
  where id = p_order and not stock_deducted and status in ('awaiting_payment', 'awaiting_verification');
  if not found then return; end if;

  insert into public.stock_movements (supply_id, delta, reason, order_id, actor)
  select supply_id, -sum(amount), 'order', p_order, auth.uid() from (
    select r.supply_id, r.amount * oi.qty amount
    from public.order_items oi join public.recipes r on r.product_size_id = oi.product_size_id
    where oi.order_id = p_order
    union all
    select ar.supply_id, ar.amount * oi.qty
    from public.order_items oi
    join public.order_item_addons oia on oia.order_item_id = oi.id
    join public.addon_recipes ar on ar.addon_id = oia.addon_id
    where oi.order_id = p_order
  ) x group by supply_id;

  update public.supplies s set qty = s.qty + m.delta
  from public.stock_movements m
  where m.order_id = p_order and m.reason = 'order' and m.supply_id = s.id;
end $$;

-- ---------- ordering ----------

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

create or replace function public.create_walkin_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_order uuid; v_code text; v_totals jsonb; v_total int; v_pay int;
begin
  perform public.require_role('cashier');
  v_code := public.next_order_code();
  insert into public.orders (code, tracking_token, channel, fulfilment, customer_name, status,
                             subtotal, total, created_by)
  values (v_code, encode(extensions.gen_random_bytes(18), 'hex'), 'walk_in', 'pickup',
          coalesce(trim(p->>'customer_name'), ''), 'awaiting_payment', 0, 0, auth.uid())
  returning id into v_order;

  v_totals := public.add_order_items(v_order, p->'items');
  v_total := (v_totals->>'subtotal')::int;
  update public.orders set subtotal = v_total, total = v_total, is_bulk = (v_totals->>'cups')::int >= 10
  where id = v_order;

  if p->'payment' is not null and jsonb_typeof(p->'payment') = 'object' then
    if p->'payment'->>'method' not in ('cash', 'gcash') then raise exception 'Choose cash or GCash.'; end if;
    v_pay := least(coalesce((p->'payment'->>'amount')::int, 0), v_total);
    if v_pay <= 0 then raise exception 'Enter the amount received.'; end if;
    insert into public.payments (order_id, method, path, amount, status, paid_at, verified_by)
    values (v_order, p->'payment'->>'method', 'counter', v_pay, 'paid', now(), auth.uid());
    update public.orders set amount_paid = v_pay where id = v_order;
  end if;

  perform public.confirm_order(v_order);
  return jsonb_build_object('order_id', v_order, 'code', v_code, 'total', v_total);
end $$;

-- ---------- payments ----------

create or replace function public.submit_qr_proof(p_token text, p_amount int, p_reference text, p_proof_path text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; v_min int; v_balance int;
begin
  select * into o from public.orders where tracking_token = p_token for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.status <> 'awaiting_payment' then raise exception 'This order is not waiting for payment.'; end if;
  if coalesce(trim(p_proof_path), '') = '' then raise exception 'Please attach a screenshot of your GCash payment.'; end if;
  v_balance := o.total - o.amount_paid;
  v_min := greatest(0, ceil(o.total * (select min_down_percent from public.settings where id = 1) / 100.0)::int - o.amount_paid);
  if p_amount < v_min then raise exception 'Pay at least %.', public.peso(v_min); end if;
  if p_amount > v_balance then raise exception 'The amount is more than the balance of %.', public.peso(v_balance); end if;

  insert into public.payments (order_id, method, path, amount, status, reference, proof_path)
  values (o.id, 'gcash', 'qr', p_amount, 'pending', nullif(trim(p_reference), ''), p_proof_path);
  update public.orders set status = 'awaiting_verification', updated_at = now() where id = o.id;
end $$;

create or replace function public.verify_payment(p_payment uuid, p_accept boolean, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare pay public.payments;
begin
  perform public.require_role('cashier');
  select * into pay from public.payments where id = p_payment for update;
  if not found or pay.status <> 'pending' or pay.path <> 'qr' then
    raise exception 'This payment was already checked.';
  end if;
  if p_accept then
    update public.payments set status = 'verified', verified_by = auth.uid(), paid_at = now() where id = pay.id;
    update public.orders set amount_paid = amount_paid + pay.amount, updated_at = now() where id = pay.order_id;
    perform public.confirm_order(pay.order_id);
  else
    if length(coalesce(trim(p_reason), '')) < 3 then
      raise exception 'Write a reason for rejecting this payment.';
    end if;
    update public.payments set status = 'rejected', reject_reason = trim(p_reason), verified_by = auth.uid()
    where id = pay.id;
    update public.orders set status = 'awaiting_payment', updated_at = now()
    where id = pay.order_id and status = 'awaiting_verification';
  end if;
end $$;

create or replace function public.mark_gateway_paid(p_gateway_ref text, p_amount int)
returns void language plpgsql security definer set search_path = public as $$
declare v_order uuid; v_amount int;
begin
  update public.payments set status = 'paid', paid_at = now(), amount = coalesce(nullif(p_amount, 0), amount)
  where gateway_ref = p_gateway_ref and status = 'pending'
  returning order_id, amount into v_order, v_amount;
  if not found then return; end if;  -- unknown or already processed: ignore (webhook retries)
  update public.orders set amount_paid = amount_paid + v_amount, updated_at = now() where id = v_order;
  perform public.confirm_order(v_order);
end $$;

create or replace function public.record_payment(p_order uuid, p_method text, p_amount int)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; v_pay int;
begin
  perform public.require_role('cashier');
  if p_method not in ('cash', 'gcash') then raise exception 'Choose cash or GCash.'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found or o.status = 'cancelled' then raise exception 'Order not found.'; end if;
  if o.total - o.amount_paid <= 0 then raise exception 'Nothing left to pay.'; end if;
  v_pay := least(p_amount, o.total - o.amount_paid);
  if v_pay <= 0 then raise exception 'Enter the amount received.'; end if;
  insert into public.payments (order_id, method, path, amount, status, paid_at, verified_by)
  values (o.id, p_method, 'counter', v_pay, 'paid', now(), auth.uid());
  update public.orders set amount_paid = amount_paid + v_pay, updated_at = now() where id = o.id;
end $$;

-- ---------- status ----------

create or replace function public.can_transition(p_role text, p_from text, p_to text) returns boolean
language sql immutable as $$
  select case
    when (p_from, p_to) in (('received', 'preparing'), ('preparing', 'ready'))
      then p_role in ('barista', 'admin')
    when (p_from, p_to) in (('ready', 'picked_up'), ('ready', 'out_for_delivery'), ('out_for_delivery', 'delivered'))
      then p_role in ('cashier', 'admin')
    else false
  end
$$;

create or replace function public.set_order_status(p_order uuid, p_from text, p_to text)
returns void language plpgsql security definer set search_path = public as $$
declare v_role text := public.current_role_name(); o public.orders;
begin
  if v_role is null or not public.can_transition(v_role, p_from, p_to) then
    raise exception 'You do not have permission to do this.' using errcode = '42501';
  end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.status <> p_from then
    raise exception 'Order already moved to %', replace(o.status, '_', ' ');
  end if;
  if p_to = 'picked_up' and o.fulfilment <> 'pickup' then raise exception 'This is a delivery order.'; end if;
  if p_to = 'out_for_delivery' and o.fulfilment <> 'delivery' then raise exception 'This is a pickup order.'; end if;
  if p_to in ('picked_up', 'delivered') and o.amount_paid < o.total then
    raise exception 'Collect the remaining balance first.';
  end if;
  update public.orders set status = p_to, updated_at = now() where id = p_order;
end $$;

create or replace function public.cancel_order(p_order uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  perform public.require_role('admin');
  if length(coalesce(trim(p_reason), '')) < 5 then raise exception 'Write a reason (at least 5 characters).'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.status not in ('awaiting_payment', 'awaiting_verification', 'received') then
    raise exception 'Only orders that have not started can be cancelled.';
  end if;
  update public.orders set status = 'cancelled', cancel_reason = trim(p_reason), updated_at = now() where id = o.id;
  if o.stock_deducted then
    insert into public.stock_movements (supply_id, delta, reason, order_id, actor)
    select supply_id, -delta, 'cancel', o.id, auth.uid()
    from public.stock_movements where order_id = o.id and reason = 'order';
    update public.supplies s set qty = s.qty + m.delta
    from public.stock_movements m where m.order_id = o.id and m.reason = 'cancel' and m.supply_id = s.id;
  end if;
end $$;

create or replace function public.adjust_stock(p_supply uuid, p_delta numeric, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_delta = 0 then raise exception 'Enter a change other than zero.'; end if;
  if length(coalesce(trim(p_reason), '')) < 3 then raise exception 'Write a reason for the stock change.'; end if;
  insert into public.stock_movements (supply_id, delta, reason, actor) values (p_supply, p_delta, trim(p_reason), auth.uid());
  update public.supplies set qty = qty + p_delta where id = p_supply;
  if not found then raise exception 'Supply not found.'; end if;
end $$;

-- ---------- grants ----------

do $$
declare f text;
begin
  foreach f in array array[
    'current_role_name()', 'require_role(text[])', 'next_order_code()', 'add_order_items(uuid, jsonb)',
    'confirm_order(uuid)', 'place_online_order(jsonb)', 'create_walkin_order(jsonb)',
    'submit_qr_proof(text, int, text, text)', 'verify_payment(uuid, boolean, text)',
    'mark_gateway_paid(text, int)', 'record_payment(uuid, text, int)', 'set_order_status(uuid, text, text)',
    'cancel_order(uuid, text)', 'adjust_stock(uuid, numeric, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function public.current_role_name() to authenticated;
grant execute on function public.create_walkin_order(jsonb) to authenticated;
grant execute on function public.verify_payment(uuid, boolean, text) to authenticated;
grant execute on function public.record_payment(uuid, text, int) to authenticated;
grant execute on function public.set_order_status(uuid, text, text) to authenticated;
grant execute on function public.cancel_order(uuid, text) to authenticated;
grant execute on function public.adjust_stock(uuid, numeric, text) to authenticated;
grant execute on function public.place_online_order(jsonb) to service_role;
grant execute on function public.submit_qr_proof(text, int, text, text) to service_role;
grant execute on function public.mark_gateway_paid(text, int) to service_role;
