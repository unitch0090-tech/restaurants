-- Ajout des champs is_active et avatar_url
alter table public.profiles
  add column if not exists is_active boolean not null default true;

alter table public.profiles
  add column if not exists avatar_url text;

-- Index pour filtrer les comptes actifs
create index if not exists idx_profiles_is_active on public.profiles(is_active);

-- Policy : admin peut tout voir (déjà existante, on la garde)
-- Policy : chacun peut mettre à jour son propre avatar/full_name (déjà existante)

notify pgrst, 'reload schema';
