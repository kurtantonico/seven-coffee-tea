-- Row-level security, audit log, storage buckets and realtime.
-- Clients may only read. Every write goes through the security-definer functions.

-- ---------- lock down writes ----------
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke all on public.schema_migrations, public.order_counters from anon, authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate on tables from anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'staff_profiles', 'categories', 'products', 'product_sizes', 'addons', 'supplies', 'recipes',
    'addon_recipes', 'orders', 'order_items', 'order_item_addons', 'payments', 'stock_movements',
    'expenses', 'gcash_reconciliations', 'audit_log', 'settings', 'schema_migrations', 'order_counters'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- staff can read operational data ----------
do $$
declare t text;
begin
  foreach t in array array[
    'staff_profiles', 'categories', 'products', 'product_sizes', 'addons', 'supplies', 'recipes',
    'addon_recipes', 'orders', 'order_items', 'order_item_addons', 'payments', 'stock_movements',
    'expenses', 'gcash_reconciliations', 'settings'
  ] loop
    execute format(
      'create policy staff_read on public.%I for select to authenticated using (public.current_role_name() is not null)', t);
  end loop;
end $$;

create policy admin_read on public.audit_log for select to authenticated
  using (public.current_role_name() = 'admin');

-- ---------- the public menu ----------
create policy menu_read on public.categories for select to anon using (true);
create policy menu_read on public.products for select to anon using (active);
create policy menu_read on public.product_sizes for select to anon
  using (exists (select 1 from public.products p where p.id = product_id and p.active));
create policy menu_read on public.addons for select to anon using (active);

create view public.public_settings as
  select delivery_fee, service_area, bulk_lead_hours, min_down_percent, gcash_name, gcash_qr_path
  from public.settings where id = 1;
grant select on public.public_settings to anon, authenticated;

-- ---------- audit log ----------
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_label text; v_row uuid;
begin
  select username into v_label from public.staff_profiles where id = auth.uid();
  if v_label is null then
    v_label := case when auth.role() = 'service_role' then 'customer' else 'system' end;
  end if;
  if tg_table_name <> 'settings' then
    v_row := case when tg_op = 'DELETE' then (to_jsonb(old)->>'id')::uuid else (to_jsonb(new)->>'id')::uuid end;
  end if;
  insert into public.audit_log (actor, actor_label, table_name, row_id, action, old, new)
  values (auth.uid(), v_label, tg_table_name, v_row, lower(tg_op),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
revoke all on function public.audit_row() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'orders', 'payments', 'stock_movements', 'product_sizes', 'addons', 'products', 'recipes',
    'addon_recipes', 'supplies', 'expenses', 'staff_profiles', 'gcash_reconciliations', 'settings'
  ] loop
    execute format(
      'create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_row()', t);
  end loop;
end $$;

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "staff read payment proofs" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and public.current_role_name() is not null);

-- ---------- realtime ----------
alter publication supabase_realtime add table public.orders, public.supplies;
