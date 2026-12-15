-- Records a pending PayMongo GCash payment before the customer is redirected.
create or replace function public.start_gateway_payment(p_order uuid, p_ref text, p_amount int)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; v_min int; v_balance int;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.status <> 'awaiting_payment' then raise exception 'This order is not waiting for payment.'; end if;
  if coalesce(trim(p_ref), '') = '' then raise exception 'Missing payment reference.'; end if;
  v_balance := o.total - o.amount_paid;
  v_min := greatest(0, ceil(o.total * (select min_down_percent from public.settings where id = 1) / 100.0)::int - o.amount_paid);
  if p_amount < v_min then raise exception 'Pay at least %.', public.peso(v_min); end if;
  if p_amount > v_balance then raise exception 'The amount is more than the balance of %.', public.peso(v_balance); end if;
  insert into public.payments (order_id, method, path, amount, status, gateway_ref)
  values (o.id, 'gcash', 'gateway', p_amount, 'pending', p_ref);
end $$;

revoke all on function public.start_gateway_payment(uuid, text, int) from public, anon, authenticated;
grant execute on function public.start_gateway_payment(uuid, text, int) to service_role;
