-- Supabase security advisor fixes.
-- 1. Helper functions get a fixed search_path (no lookups through a schema someone could add).
alter function public.peso(integer) set search_path = public;
alter function public.manila_day(timestamp with time zone) set search_path = public;
alter function public.is_shop_open(timestamp with time zone) set search_path = public;
alter function public.can_transition(text, text, text) set search_path = public;
alter function public.distance_km(numeric, numeric, numeric, numeric) set search_path = public;

-- 2. public_settings runs with the reader's rights instead of its owner's, so it no longer
--    steps around RLS. Guests (anon) may read only the customer-facing columns of the one
--    settings row; the rest (idle logout, …) stays staff-only.
alter view public.public_settings set (security_invoker = true);

revoke select on public.settings from anon;
grant select (id, delivery_fee, service_area, bulk_lead_hours, min_down_percent, gcash_name, gcash_qr_path,
              shop_lat, shop_lng, delivery_max_km) on public.settings to anon;
create policy public_read on public.settings for select to anon using (id = 1);

-- schema_migrations and order_counters keep RLS on with no policies on purpose: nobody reaches
-- them through the API; only the migration script and security definer functions use them.
revoke all on public.schema_migrations, public.order_counters from anon, authenticated;
