-- Sample menu, supplies and recipes (safe to re-run). Prices are centavos.
-- Replace with the shop's real menu from the Admin screens.

insert into public.categories (name, sort) values
  ('Coffee', 1), ('Milk tea', 2), ('Frappe', 3)
on conflict (name) do nothing;

insert into public.supplies (name, unit, qty, low_level, target_level) values
  ('Coffee beans', 'g', 2000, 500, 3000),
  ('Fresh milk', 'ml', 10000, 3000, 15000),
  ('Oat milk', 'ml', 2000, 500, 3000),
  ('Tea leaves', 'g', 1000, 200, 1500),
  ('Tapioca pearls', 'g', 2000, 500, 3000),
  ('Sugar syrup', 'ml', 3000, 800, 4000),
  ('Frappe base', 'g', 2000, 500, 3000),
  ('Whipped cream', 'g', 1000, 300, 1500),
  ('16 oz cups', 'pcs', 300, 80, 500),
  ('22 oz cups', 'pcs', 200, 60, 400)
on conflict (name) do nothing;

insert into public.addons (name, price) values
  ('Extra shot', 2500), ('Pearls', 1500), ('Oat milk', 3000), ('Whipped cream', 2000)
on conflict (name) do nothing;

do $$
declare
  menu jsonb := $json$[
    {"cat":"Coffee","name":"Americano","desc":"Espresso and hot water.","sizes":[
      {"n":"Regular","p":12000,"r":{"Coffee beans":18,"16 oz cups":1}},
      {"n":"Large","p":14000,"r":{"Coffee beans":27,"22 oz cups":1}}]},
    {"cat":"Coffee","name":"Café Latte","desc":"Espresso with steamed milk.","sizes":[
      {"n":"Regular","p":14000,"r":{"Coffee beans":18,"Fresh milk":200,"16 oz cups":1}},
      {"n":"Large","p":16000,"r":{"Coffee beans":27,"Fresh milk":300,"22 oz cups":1}}]},
    {"cat":"Coffee","name":"Spanish Latte","desc":"Sweet milk latte.","sizes":[
      {"n":"Regular","p":15000,"r":{"Coffee beans":18,"Fresh milk":200,"Sugar syrup":20,"16 oz cups":1}},
      {"n":"Large","p":17000,"r":{"Coffee beans":27,"Fresh milk":300,"Sugar syrup":30,"22 oz cups":1}}]},
    {"cat":"Coffee","name":"Caramel Macchiato","desc":"Vanilla milk, espresso and caramel.","sizes":[
      {"n":"Regular","p":16000,"r":{"Coffee beans":18,"Fresh milk":200,"Sugar syrup":20,"16 oz cups":1}},
      {"n":"Large","p":18000,"r":{"Coffee beans":27,"Fresh milk":300,"Sugar syrup":30,"22 oz cups":1}}]},
    {"cat":"Milk tea","name":"Classic Milk Tea","desc":"Black tea with milk.","sizes":[
      {"n":"Regular","p":9000,"r":{"Tea leaves":10,"Fresh milk":150,"Sugar syrup":20,"16 oz cups":1}},
      {"n":"Large","p":11000,"r":{"Tea leaves":15,"Fresh milk":220,"Sugar syrup":30,"22 oz cups":1}}]},
    {"cat":"Milk tea","name":"Wintermelon","desc":"Wintermelon milk tea.","sizes":[
      {"n":"Regular","p":9500,"r":{"Tea leaves":10,"Fresh milk":150,"Sugar syrup":20,"16 oz cups":1}},
      {"n":"Large","p":11500,"r":{"Tea leaves":15,"Fresh milk":220,"Sugar syrup":30,"22 oz cups":1}}]},
    {"cat":"Milk tea","name":"Okinawa","desc":"Roasted brown sugar milk tea.","sizes":[
      {"n":"Regular","p":10000,"r":{"Tea leaves":10,"Fresh milk":150,"Sugar syrup":25,"16 oz cups":1}},
      {"n":"Large","p":12000,"r":{"Tea leaves":15,"Fresh milk":220,"Sugar syrup":35,"22 oz cups":1}}]},
    {"cat":"Milk tea","name":"Taro","desc":"Taro milk tea.","sizes":[
      {"n":"Regular","p":10000,"r":{"Tea leaves":10,"Fresh milk":150,"Sugar syrup":20,"16 oz cups":1}},
      {"n":"Large","p":12000,"r":{"Tea leaves":15,"Fresh milk":220,"Sugar syrup":30,"22 oz cups":1}}]},
    {"cat":"Frappe","name":"Mocha Frappe","desc":"Blended coffee and chocolate.","sizes":[
      {"n":"Regular","p":15000,"r":{"Frappe base":40,"Fresh milk":150,"Coffee beans":9,"Whipped cream":15,"16 oz cups":1}},
      {"n":"Large","p":17000,"r":{"Frappe base":60,"Fresh milk":220,"Coffee beans":14,"Whipped cream":20,"22 oz cups":1}}]},
    {"cat":"Frappe","name":"Java Chip","desc":"Coffee frappe with chocolate chips.","sizes":[
      {"n":"Regular","p":16000,"r":{"Frappe base":40,"Fresh milk":150,"Coffee beans":9,"Whipped cream":15,"16 oz cups":1}},
      {"n":"Large","p":18000,"r":{"Frappe base":60,"Fresh milk":220,"Coffee beans":14,"Whipped cream":20,"22 oz cups":1}}]},
    {"cat":"Frappe","name":"Cookies & Cream","desc":"Vanilla frappe with cookies.","sizes":[
      {"n":"Regular","p":15000,"r":{"Frappe base":40,"Fresh milk":150,"Whipped cream":15,"16 oz cups":1}},
      {"n":"Large","p":17000,"r":{"Frappe base":60,"Fresh milk":220,"Whipped cream":20,"22 oz cups":1}}]},
    {"cat":"Frappe","name":"Matcha Frappe","desc":"Blended matcha. One size only.","sizes":[
      {"n":"Regular","p":16000,"r":{"Frappe base":40,"Fresh milk":150,"Tea leaves":5,"Whipped cream":15,"16 oz cups":1}}]}
  ]$json$;
  item jsonb; sz jsonb; rec record;
  v_product uuid; v_size uuid; i int := 0; first boolean;
begin
  for item in select * from jsonb_array_elements(menu) loop
    i := i + 1;
    select id into v_product from public.products where name = item->>'name';
    if v_product is null then
      insert into public.products (category_id, name, description, sort)
      values ((select id from public.categories where name = item->>'cat'), item->>'name', item->>'desc', i)
      returning id into v_product;
    end if;
    first := true;
    for sz in select * from jsonb_array_elements(item->'sizes') loop
      insert into public.product_sizes (product_id, name, price, is_default)
      values (v_product, sz->>'n', (sz->>'p')::int, first)
      on conflict (product_id, name) do nothing;
      select id into v_size from public.product_sizes where product_id = v_product and name = sz->>'n';
      for rec in select key, value from jsonb_each_text(sz->'r') loop
        insert into public.recipes (product_size_id, supply_id, amount)
        values (v_size, (select id from public.supplies where name = rec.key), rec.value::numeric)
        on conflict (product_size_id, supply_id) do nothing;
      end loop;
      first := false;
    end loop;
  end loop;

  insert into public.addon_recipes (addon_id, supply_id, amount)
  select a.id, s.id, x.amount
  from (values ('Extra shot', 'Coffee beans', 9), ('Pearls', 'Tapioca pearls', 50),
               ('Oat milk', 'Oat milk', 150), ('Whipped cream', 'Whipped cream', 15)) as x(addon, supply, amount)
  join public.addons a on a.name = x.addon
  join public.supplies s on s.name = x.supply
  on conflict (addon_id, supply_id) do nothing;
end $$;
