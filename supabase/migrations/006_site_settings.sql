-- ============================================================
-- 006 — Paramètres du site (contenus de la page d'accueil)
-- ============================================================

create table if not exists public.site_settings (
  id integer primary key default 1,
  -- Hero
  hero_title text default 'Saveurs authentiques, livrées chez vous',
  hero_subtitle text default 'Découvrez notre menu, commandez en ligne ou réservez votre table.',
  hero_image_url text,
  -- About
  about_title text default 'Notre histoire',
  about_text text default 'Depuis 2010, Le Gourmet propose une cuisine authentique préparée avec des produits frais et locaux. Chaque plat est pensé pour ravir vos papilles.',
  about_image_url text,
  -- Contact
  contact_email text default 'contact@legourmet.fr',
  contact_phone text default '+221 77 000 00 00',
  contact_address text default 'Dakar, Sénégal',
  -- Footer
  footer_text text default 'Cuisine authentique et livraison rapide.',
  -- Réseaux sociaux (optionnel)
  facebook_url text,
  instagram_url text,
  -- Contrainte : une seule ligne (id = 1)
  constraint site_settings_singleton check (id = 1)
);

-- Insérer la ligne par défaut si absente
insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

-- RLS
alter table public.site_settings enable row level security;

-- Lecture publique
drop policy if exists "Lecture publique site_settings" on public.site_settings;
create policy "Lecture publique site_settings"
on public.site_settings for select to anon, authenticated
using (true);

-- Écriture admin uniquement
drop policy if exists "Admin gère site_settings" on public.site_settings;
create policy "Admin gère site_settings"
on public.site_settings for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- GRANT
grant select on table public.site_settings to anon;
grant select, insert, update on table public.site_settings to authenticated;
grant all on table public.site_settings to service_role;

notify pgrst, 'reload schema';
