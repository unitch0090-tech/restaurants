-- ============================================================
-- 009 — Logo et nom du restaurant dans site_settings
-- ============================================================

alter table public.site_settings
  add column if not exists logo_url text,
  add column if not exists restaurant_name text default 'Le Gourmet';

update public.site_settings
set restaurant_name = 'Le Gourmet'
where id = 1 and (restaurant_name is null or restaurant_name = '');

notify pgrst, 'reload schema';
