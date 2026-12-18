-- Admin management: menu, add-ons, recipes, supplies, settings and staff profiles.
-- Admin only. Nothing is deleted: items are switched off, recipe rows go when the amount is 0.

create or replace function public.upsert_product(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid; s jsonb; v_size uuid; v_default uuid; n int := 0;
begin
  perform public.require_role('admin');
  if length(coalesce(trim(p->>'name'), '')) < 2 then raise exception 'Write the drink name.'; end if;
  if v_id is null then
    if p->>'category_id' is null then raise exception 'Choose a category.'; end if;
    insert into public.products (category_id, name, description, image_path, active, sort)
    values ((p->>'category_id')::uuid, trim(p->>'name'), coalesce(trim(p->>'description'), ''),
            nullif(p->>'image_path', ''), coalesce((p->>'active')::boolean, true),
            coalesce((p->>'sort')::int, (select coalesce(max(sort), 0) + 1 from public.products)))
    returning id into v_id;
  else
    update public.products set
      category_id = coalesce((p->>'category_id')::uuid, category_id),
      name = trim(p->>'name'),
      description = coalesce(trim(p->>'description'), description),
      image_path = case when p ? 'image_path' then nullif(p->>'image_path', '') else image_path end,
      active = coalesce((p->>'active')::boolean, active)
    where id = v_id;
    if not found then raise exception 'Drink not found.'; end if;
  end if;

  if jsonb_typeof(p->'sizes') = 'array' then
    for s in select * from jsonb_array_elements(p->'sizes') loop
      if length(coalesce(trim(s->>'name'), '')) = 0 then raise exception 'Every size needs a name.'; end if;
      if coalesce((s->>'price')::int, -1) < 0 then raise exception 'Enter a price for %.', s->>'name'; end if;
      if nullif(s->>'id', '') is null then
        insert into public.product_sizes (product_id, name, price, is_default)
        values (v_id, trim(s->>'name'), (s->>'price')::int, false)
        on conflict (product_id, name) do update set price = excluded.price
        returning id into v_size;
      else
        v_size := (s->>'id')::uuid;
        -- update only what changed, so the audit log shows real changes
        update public.product_sizes set name = trim(s->>'name'), price = (s->>'price')::int
        where id = v_size and product_id = v_id and (name, price) is distinct from (trim(s->>'name'), (s->>'price')::int);
      end if;
      n := n + 1;
      if coalesce((s->>'is_default')::boolean, false) then v_default := v_size; end if;
    end loop;
    if n = 0 then raise exception 'Add at least one size.'; end if;
    v_default := coalesce(v_default, v_size);
    update public.product_sizes set is_default = false where product_id = v_id and is_default and id <> v_default;
    update public.product_sizes set is_default = true where id = v_default and not is_default;
  end if;
  return v_id;
end $$;

create or replace function public.upsert_addon(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid;
begin
  perform public.require_role('admin');
  if length(coalesce(trim(p->>'name'), '')) < 2 then raise exception 'Write the add-on name.'; end if;
  if coalesce((p->>'price')::int, -1) < 0 then raise exception 'Enter a price.'; end if;
  if v_id is null then
    insert into public.addons (name, price, active)
    values (trim(p->>'name'), (p->>'price')::int, coalesce((p->>'active')::boolean, true)) returning id into v_id;
  else
    update public.addons set name = trim(p->>'name'), price = (p->>'price')::int,
      active = coalesce((p->>'active')::boolean, active)
    where id = v_id;
    if not found then raise exception 'Add-on not found.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.set_recipe(p_size uuid, p_supply uuid, p_amount numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_amount is null or p_amount < 0 then raise exception 'Enter an amount of 0 or more.'; end if;
  if p_amount = 0 then
    delete from public.recipes where product_size_id = p_size and supply_id = p_supply;
  else
    insert into public.recipes (product_size_id, supply_id, amount) values (p_size, p_supply, p_amount)
    on conflict (product_size_id, supply_id) do update set amount = excluded.amount
    where recipes.amount is distinct from excluded.amount;
  end if;
end $$;

create or replace function public.upsert_supply(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid;
begin
  perform public.require_role('admin');
  if length(coalesce(trim(p->>'name'), '')) < 2 then raise exception 'Write the supply name.'; end if;
  if length(coalesce(trim(p->>'unit'), '')) = 0 then raise exception 'Write the unit (g, ml, pcs).'; end if;
  if coalesce((p->>'low_level')::numeric, 0) < 0 or coalesce((p->>'target_level')::numeric, 0) < 0 then
    raise exception 'Levels cannot be negative.';
  end if;
  if v_id is null then
    insert into public.supplies (name, unit, qty, low_level, target_level)
    values (trim(p->>'name'), trim(p->>'unit'), 0, coalesce((p->>'low_level')::numeric, 0),
            coalesce((p->>'target_level')::numeric, 0))
    returning id into v_id;
  else
    update public.supplies set name = trim(p->>'name'), unit = trim(p->>'unit'),
      low_level = coalesce((p->>'low_level')::numeric, low_level),
      target_level = coalesce((p->>'target_level')::numeric, target_level)
    where id = v_id;
    if not found then raise exception 'Supply not found.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.update_settings(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if (p->>'delivery_fee')::int < 0 then raise exception 'The delivery fee cannot be negative.'; end if;
  if (p->>'idle_minutes')::int not between 1 and 60 then raise exception 'Idle logout must be 1 to 60 minutes.'; end if;
  update public.settings set
    delivery_fee = coalesce((p->>'delivery_fee')::int, delivery_fee),
    service_area = coalesce(nullif(trim(p->>'service_area'), ''), service_area),
    gcash_name = coalesce(nullif(trim(p->>'gcash_name'), ''), gcash_name),
    gcash_qr_path = case when p ? 'gcash_qr_path' then nullif(p->>'gcash_qr_path', '') else gcash_qr_path end,
    idle_minutes = coalesce((p->>'idle_minutes')::int, idle_minutes)
  where id = 1;
end $$;

create or replace function public.set_staff_profile(p_user uuid, p_username text, p_display text, p_role text, p_active boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_role('admin');
  if p_role not in ('admin', 'cashier', 'barista') then raise exception 'Choose admin, cashier or barista.'; end if;
  if lower(trim(p_username)) !~ '^[a-z0-9][a-z0-9._-]{2,23}$' then
    raise exception 'Usernames are 3 to 24 letters, numbers, dots or dashes.';
  end if;
  if length(coalesce(trim(p_display), '')) < 2 then raise exception 'Write the person''s name.'; end if;
  if p_user = auth.uid() and (not p_active or p_role <> 'admin') then
    raise exception 'You cannot remove your own admin access.';
  end if;
  insert into public.staff_profiles (id, username, display_name, role, active)
  values (p_user, lower(trim(p_username)), trim(p_display), p_role, p_active)
  on conflict (id) do update set username = excluded.username, display_name = excluded.display_name,
    role = excluded.role, active = excluded.active;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'upsert_product(jsonb)', 'upsert_addon(jsonb)', 'set_recipe(uuid, uuid, numeric)', 'upsert_supply(jsonb)',
    'update_settings(jsonb)', 'set_staff_profile(uuid, text, text, text, boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
