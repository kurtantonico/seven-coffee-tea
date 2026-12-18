-- Admin reports: daily summary, GCash reconciliation, expenses and the restock checklist.
-- Days are Manila days.

create or replace function public.daily_summary(p_day date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_orders int; v_cups int; v_cancelled int; v_cash int; v_shop int; v_gateway int; v_card int; v_exp int;
begin
  perform public.require_role('admin');
  select count(*) filter (where status not in ('cancelled', 'awaiting_payment', 'awaiting_verification')),
         count(*) filter (where status = 'cancelled')
    into v_orders, v_cancelled
  from public.orders where public.manila_day(created_at) = p_day;

  select coalesce(sum(oi.qty), 0) into v_cups
  from public.orders o join public.order_items oi on oi.order_id = o.id
  where public.manila_day(o.created_at) = p_day
    and o.status not in ('cancelled', 'awaiting_payment', 'awaiting_verification');

  select coalesce(sum(amount) filter (where method = 'cash'), 0),
         coalesce(sum(amount) filter (where method = 'gcash' and path in ('counter', 'qr')), 0),
         coalesce(sum(amount) filter (where method = 'gcash' and path = 'gateway'), 0),
         coalesce(sum(amount) filter (where method = 'card'), 0)
    into v_cash, v_shop, v_gateway, v_card
  from public.payments
  where status in ('paid', 'verified') and paid_at >= (p_day::timestamp at time zone 'Asia/Manila')
    and paid_at < ((p_day + 1)::timestamp at time zone 'Asia/Manila');

  select coalesce(sum(amount), 0) into v_exp from public.expenses where spent_on = p_day;

  return jsonb_build_object(
    'orders', v_orders, 'cups', v_cups, 'cancelled', v_cancelled,
    'gross', v_cash + v_shop + v_gateway + v_card,
    'by_method', jsonb_build_object('cash', v_cash, 'gcash_shop', v_shop, 'gcash_gateway', v_gateway, 'card', v_card),
    'expenses_total', v_exp,
    'net', v_cash + v_shop + v_gateway + v_card - v_exp);
end $$;

create or replace function public.save_reconciliation(p_day date, p_actual int, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_recorded int;
begin
  perform public.require_role('admin');
  if p_actual is null or p_actual < 0 then raise exception 'Enter the GCash total from the app.'; end if;
  v_recorded := (public.daily_summary(p_day)->'by_method'->>'gcash_shop')::int;
  insert into public.gcash_reconciliations (day, recorded, actual, difference, note, created_by)
  values (p_day, v_recorded, p_actual, p_actual - v_recorded, coalesce(trim(p_note), ''), auth.uid())
  on conflict (day) do update set recorded = excluded.recorded, actual = excluded.actual,
    difference = excluded.difference, note = excluded.note, created_by = excluded.created_by;
  return jsonb_build_object('recorded', v_recorded, 'actual', p_actual, 'difference', p_actual - v_recorded);
end $$;

create or replace function public.add_expense(p_day date, p_purpose text, p_amount int) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.require_role('admin');
  if length(coalesce(trim(p_purpose), '')) < 2 then raise exception 'Write what the money was for.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter an amount above zero.'; end if;
  insert into public.expenses (spent_on, purpose, amount, created_by)
  values (p_day, trim(p_purpose), p_amount, auth.uid()) returning id into v_id;
  return v_id;
end $$;

-- Same rule as lib/restock.ts: anything below its target, topped up to the target.
create or replace function public.restock_checklist()
returns table (id uuid, name text, unit text, qty numeric, suggested numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  return query select s.id, s.name, s.unit, s.qty, s.target_level - s.qty
  from public.supplies s where s.qty < s.target_level order by s.name;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'daily_summary(date)', 'save_reconciliation(date, int, text)', 'add_expense(date, text, int)', 'restock_checklist()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
