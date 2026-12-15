-- Seven Coffee & Tea menu, supplies and recipes (safe to re-run). Prices are centavos.
-- Drinks and photos come from the shop's own menu board; PRICES ARE PLACEHOLDERS until the
-- owner confirms them (edit them in Admin → Menu). Photos live in supabase/menu-images/
-- and are uploaded with `node scripts/upload-menu-images.mjs`.

insert into public.categories (name, sort) values
  ('Coffee', 1), ('Milk tea', 2), ('Refreshers', 3), ('Frappe', 4)
on conflict (name) do update set sort = excluded.sort;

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
  ('22 oz cups', 'pcs', 200, 60, 400),
  ('Matcha powder', 'g', 800, 200, 1200),
  ('Taro powder', 'g', 1000, 250, 1500),
  ('Sea salt cream', 'ml', 2000, 500, 3000),
  ('Fruit syrup', 'ml', 3000, 800, 4000),
  ('Soda water', 'ml', 6000, 1500, 9000),
  ('Chocolate sauce', 'ml', 1500, 400, 2000),
  ('Cookies', 'g', 1000, 250, 1500)
on conflict (name) do nothing;

insert into public.addons (name, price) values
  ('Extra shot', 2500), ('Pearls', 1500), ('Oat milk', 3000), ('Whipped cream', 2000)
on conflict (name) do nothing;

do $$
declare
  menu jsonb := $json$[
 {
  "cat": "Coffee",
  "name": "Spanish Latte",
  "desc": "Espresso swirled into sweet, creamy milk over ice.",
  "img": "products/spanish-latte.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 14000,
    "r": {
     "Coffee beans": 18,
     "Fresh milk": 200,
     "Sugar syrup": 20,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 16000,
    "r": {
     "Coffee beans": 27,
     "Fresh milk": 300,
     "Sugar syrup": 30,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Coffee",
  "name": "Sea Salt Latte",
  "desc": "Iced latte crowned with a salted cream cap.",
  "img": "products/sea-salt-latte.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 15000,
    "r": {
     "Coffee beans": 18,
     "Fresh milk": 180,
     "Sea salt cream": 40,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 17000,
    "r": {
     "Coffee beans": 27,
     "Fresh milk": 260,
     "Sea salt cream": 60,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Coffee",
  "name": "Caramel Macchiato",
  "desc": "Vanilla milk, espresso and a caramel drizzle.",
  "img": "products/caramel-macchiato.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 15000,
    "r": {
     "Coffee beans": 18,
     "Fresh milk": 200,
     "Sugar syrup": 20,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 17000,
    "r": {
     "Coffee beans": 27,
     "Fresh milk": 300,
     "Sugar syrup": 30,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Coffee",
  "name": "Strawberry Espresso",
  "desc": "Strawberry milk layered with a shot of espresso.",
  "img": "products/strawberry-espresso.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 16000,
    "r": {
     "Coffee beans": 18,
     "Fresh milk": 180,
     "Fruit syrup": 30,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 18000,
    "r": {
     "Coffee beans": 27,
     "Fresh milk": 260,
     "Fruit syrup": 45,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Milk tea",
  "name": "Salty Cream Matcha",
  "desc": "Iced matcha latte under a salty cream foam.",
  "img": "products/salty-cream-matcha.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 15000,
    "r": {
     "Matcha powder": 6,
     "Fresh milk": 200,
     "Sea salt cream": 40,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 17000,
    "r": {
     "Matcha powder": 9,
     "Fresh milk": 300,
     "Sea salt cream": 60,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Milk tea",
  "name": "Taro Milk Tea",
  "desc": "Creamy taro blended into milk tea.",
  "img": "products/taro-milk-tea.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 12000,
    "r": {
     "Tea leaves": 10,
     "Taro powder": 25,
     "Fresh milk": 150,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 14000,
    "r": {
     "Tea leaves": 15,
     "Taro powder": 35,
     "Fresh milk": 220,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Refreshers",
  "name": "Watermelon Lemonade",
  "desc": "Fresh watermelon and lemon, shaken with ice.",
  "img": "products/watermelon-lemonade.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 11000,
    "r": {
     "Fruit syrup": 45,
     "Sugar syrup": 15,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 13000,
    "r": {
     "Fruit syrup": 65,
     "Sugar syrup": 20,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Refreshers",
  "name": "Passion Fruit Tea",
  "desc": "Bright passion fruit with iced tea.",
  "img": "products/passion-fruit-tea.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 11000,
    "r": {
     "Tea leaves": 8,
     "Fruit syrup": 40,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 13000,
    "r": {
     "Tea leaves": 12,
     "Fruit syrup": 60,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Refreshers",
  "name": "Mixed Berries Soda",
  "desc": "Sparkling soda with mixed berries and mint.",
  "img": "products/mixed-berries-soda.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 12000,
    "r": {
     "Fruit syrup": 40,
     "Soda water": 250,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 14000,
    "r": {
     "Fruit syrup": 60,
     "Soda water": 350,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Frappe",
  "name": "Blueberry and Cream",
  "desc": "Blueberry frappe topped with whipped cream.",
  "img": "products/blueberry-and-cream.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 16000,
    "r": {
     "Frappe base": 40,
     "Fresh milk": 150,
     "Fruit syrup": 30,
     "Whipped cream": 15,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 18000,
    "r": {
     "Frappe base": 60,
     "Fresh milk": 220,
     "Fruit syrup": 45,
     "Whipped cream": 20,
     "22 oz cups": 1
    }
   }
  ]
 },
 {
  "cat": "Frappe",
  "name": "Oreo Milo Lava",
  "desc": "Chocolate malt frappe with cookies and fudge lava.",
  "img": "products/oreo-milo-lava.webp",
  "sizes": [
   {
    "n": "Regular",
    "p": 17000,
    "r": {
     "Frappe base": 40,
     "Fresh milk": 150,
     "Chocolate sauce": 30,
     "Cookies": 20,
     "16 oz cups": 1
    }
   },
   {
    "n": "Large",
    "p": 19000,
    "r": {
     "Frappe base": 60,
     "Fresh milk": 220,
     "Chocolate sauce": 45,
     "Cookies": 30,
     "22 oz cups": 1
    }
   }
  ]
 }
]$json$;
  item jsonb; sz jsonb; rec record;
  v_product uuid; v_size uuid; i int := 0; first boolean;
begin
  -- Drinks no longer on the board are switched off, never deleted (past orders keep them).
  update public.products set active = false
  where name not in (select x->>'name' from jsonb_array_elements(menu) x) and name not like 'TEST %';

  for item in select * from jsonb_array_elements(menu) loop
    i := i + 1;
    select id into v_product from public.products where name = item->>'name';
    if v_product is null then
      insert into public.products (category_id, name, description, image_path, sort)
      values ((select id from public.categories where name = item->>'cat'), item->>'name', item->>'desc', item->>'img', i)
      returning id into v_product;
    else
      update public.products set category_id = (select id from public.categories where name = item->>'cat'),
        description = item->>'desc', image_path = item->>'img', sort = i, active = true
      where id = v_product;
    end if;
    first := true;
    for sz in select * from jsonb_array_elements(item->'sizes') loop
      insert into public.product_sizes (product_id, name, price, is_default)
      values (v_product, sz->>'n', (sz->>'p')::int, first)
      on conflict (product_id, name) do update set price = excluded.price;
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
