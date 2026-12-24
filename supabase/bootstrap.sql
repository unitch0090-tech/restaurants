-- ============================================================
-- BOOTSTRAP UNIQUE — Base complète de l'application restaurant
-- À exécuter une seule fois dans un nouveau projet Supabase vide.
-- Ne pas exécuter ce fichier sur la base de production existante.
-- Ne crée aucun compte ni mot de passe administrateur.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- Tables applicatives
-- ------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'staff' check (role in ('admin', 'staff', 'cuisine')),
  full_name text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.dishes (
  id bigint generated always as identity primary key,
  name text not null,
  description text,
  price integer not null default 0 check (price >= 0),
  category text,
  images text[] not null default '{}',
  variants jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.tables (
  id bigint generated always as identity primary key,
  name text not null,
  capacity integer not null default 2 check (capacity > 0),
  qr_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  order_code text unique,
  tracking_token uuid not null unique default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_email text,
  customer_name text,
  customer_phone text,
  customer_quartier text,
  table_id bigint references public.tables(id) on delete set null,
  table_name text,
  service_mode text not null check (service_mode in ('sur-place', 'a-emporter', 'livraison')),
  note text,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  total integer not null default 0 check (total >= 0),
  status text not null default 'en-attente'
    check (status in ('en-attente', 'en-preparation', 'prete', 'livree', 'annulee')),
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id bigint generated always as identity primary key,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  reservation_date date not null,
  reservation_time time not null,
  guests integer not null default 2 check (guests > 0),
  table_id bigint references public.tables(id) on delete set null,
  table_name text,
  status text not null default 'en-attente'
    check (status in ('en-attente', 'confirmee', 'annulee')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  hero_title text default 'Saveurs authentiques, livrées chez vous',
  hero_subtitle text default 'Découvrez notre menu, commandez en ligne ou réservez votre table.',
  hero_image_url text,
  about_title text default 'Notre histoire',
  about_text text default 'Depuis 2010, Le Gourmet propose une cuisine authentique préparée avec des produits frais et locaux. Chaque plat est pensé pour ravir vos papilles.',
  about_image_url text,
  contact_email text default 'contact@legourmet.fr',
  contact_phone text default '+221 77 000 00 00',
  contact_address text default 'Dakar, Sénégal',
  footer_text text default 'Cuisine authentique et livraison rapide.',
  facebook_url text,
  instagram_url text,
  logo_url text,
  restaurant_name text not null default 'Le Gourmet'
);

insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

create index if not exists idx_profiles_is_active on public.profiles (is_active);
create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status_created_at on public.orders (status, created_at desc);
create index if not exists idx_orders_user_id on public.orders (user_id) where user_id is not null;
create index if not exists idx_reservations_date_time on public.reservations (reservation_date, reservation_time);
create index if not exists idx_reservations_status_date on public.reservations (status, reservation_date);

-- ------------------------------------------------------------
-- Functions and auth profile trigger
-- ------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role, full_name)
  values (
    new.id,
    new.email,
    'staff',
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.generate_order_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_code is null then
    new.order_code := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(new.id::text, 6, '0');
  end if;
  if new.tracking_token is null then
    new.tracking_token := gen_random_uuid();
  end if;
  return new;
end;
$$;

drop trigger if exists on_order_code on public.orders;
create trigger on_order_code
before insert on public.orders
for each row execute function public.generate_order_code();

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.dishes enable row level security;
alter table public.tables enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.site_settings enable row level security;

-- profiles: users read their own record; admins manage through the server API.
drop policy if exists "Chacun lit son propre profil" on public.profiles;
create policy "Chacun lit son propre profil"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

drop policy if exists "Admin lit tous les profils" on public.profiles;
create policy "Admin lit tous les profils"
on public.profiles for select to authenticated
using ((select public.is_admin()));

drop policy if exists "Chacun met à jour son propre profil" on public.profiles;
create policy "Chacun met à jour son propre profil"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Admin met à jour tous les profils" on public.profiles;
create policy "Admin met à jour tous les profils"
on public.profiles for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- dishes: visitors see active dishes; admins manage all dishes.
drop policy if exists "Lecture publique dishes" on public.dishes;
create policy "Lecture publique dishes"
on public.dishes for select to anon, authenticated
using (is_active);

drop policy if exists "Admin gère les plats" on public.dishes;
create policy "Admin gère les plats"
on public.dishes for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- tables: QR ordering can resolve active table tokens; admins manage tables.
drop policy if exists "Lecture publique tables" on public.tables;
create policy "Lecture publique tables"
on public.tables for select to anon, authenticated
using (is_active);

drop policy if exists "Admin gère les tables" on public.tables;
create policy "Admin gère les tables"
on public.tables for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- orders: no browser role can insert or read orders directly.
-- Public order creation and tracking use validated server routes and tracking_token.
drop policy if exists "Créer une commande" on public.orders;
drop policy if exists "Suivi public commande par code" on public.orders;
drop policy if exists "Staff lit les commandes" on public.orders;
create policy "Staff lit les commandes"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'staff', 'cuisine')
  )
);

drop policy if exists "Admin et cuisine mettent à jour le statut" on public.orders;
create policy "Admin et cuisine mettent à jour le statut"
on public.orders for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'cuisine')
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'cuisine')
  )
);

-- reservations: public insert only; staff read/update, admins can delete.
drop policy if exists "Créer une réservation" on public.reservations;
create policy "Créer une réservation"
on public.reservations for insert to anon, authenticated
with check (true);

drop policy if exists "Staff lit les réservations" on public.reservations;
create policy "Staff lit les réservations"
on public.reservations for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'staff', 'cuisine')
  )
);

drop policy if exists "Admin et staff mettent à jour les réservations" on public.reservations;
create policy "Admin et staff mettent à jour les réservations"
on public.reservations for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'staff')
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'staff')
  )
);

drop policy if exists "Admin supprime les réservations" on public.reservations;
create policy "Admin supprime les réservations"
on public.reservations for delete to authenticated
using ((select public.is_admin()));

-- push subscriptions: users can manage only their own browser subscriptions.
drop policy if exists "Chacun gère ses abonnements" on public.push_subscriptions;
create policy "Chacun gère ses abonnements"
on public.push_subscriptions for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- site settings: public read, admin write.
drop policy if exists "Lecture publique site_settings" on public.site_settings;
create policy "Lecture publique site_settings"
on public.site_settings for select to anon, authenticated
using (true);

drop policy if exists "Admin gère site_settings" on public.site_settings;
create policy "Admin gère site_settings"
on public.site_settings for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- Table and sequence privileges
-- ------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on public.profiles, public.dishes, public.tables, public.orders,
  public.reservations, public.push_subscriptions, public.site_settings
from anon, authenticated;

grant select on public.dishes, public.tables, public.site_settings to anon;
grant insert on public.reservations to anon;

grant select on public.profiles, public.dishes, public.tables, public.orders,
  public.reservations, public.push_subscriptions, public.site_settings to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant insert, update, delete on public.dishes, public.tables to authenticated;
grant update (status) on public.orders to authenticated;
grant insert, delete on public.reservations to authenticated;
grant update (status) on public.reservations to authenticated;
grant insert, update, delete on public.push_subscriptions to authenticated;
grant insert, update on public.site_settings to authenticated;

grant all on public.profiles, public.dishes, public.tables, public.orders,
  public.reservations, public.push_subscriptions, public.site_settings to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant usage on sequence public.reservations_id_seq to anon;

-- ------------------------------------------------------------
-- Storage buckets and policies
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values
  ('dish-images', 'dish-images', true),
  ('avatars', 'avatars', true),
  ('site-images', 'site-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Lecture publique dish images" on storage.objects;
create policy "Lecture publique dish images"
on storage.objects for select to public
using (bucket_id = 'dish-images');

drop policy if exists "Admin gère dish images" on storage.objects;
create policy "Admin gère dish images"
on storage.objects for all to authenticated
using (bucket_id = 'dish-images' and (select public.is_admin()))
with check (bucket_id = 'dish-images' and (select public.is_admin()));

drop policy if exists "Lecture publique avatars" on storage.objects;
create policy "Lecture publique avatars"
on storage.objects for select to public
using (bucket_id = 'avatars');

drop policy if exists "Chacun gère son avatar" on storage.objects;
create policy "Chacun gère son avatar"
on storage.objects for all to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Lecture publique site images" on storage.objects;
create policy "Lecture publique site images"
on storage.objects for select to public
using (bucket_id = 'site-images');

drop policy if exists "Admin gère site images" on storage.objects;
create policy "Admin gère site images"
on storage.objects for all to authenticated
using (bucket_id = 'site-images' and (select public.is_admin()))
with check (bucket_id = 'site-images' and (select public.is_admin()));

-- ------------------------------------------------------------
-- Private realtime staff broadcasts
-- ------------------------------------------------------------

create or replace function public.notify_new_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    payload => jsonb_build_object(
      'record', jsonb_build_object(
        'id', new.id,
        'customer_name', new.customer_name,
        'total', new.total,
        'service_mode', new.service_mode,
        'table_name', new.table_name
      )
    ),
    event => 'order_created',
    topic => 'staff:notifications',
    private => true
  );
  return new;
end;
$$;

drop trigger if exists on_order_created on public.orders;
create trigger on_order_created
after insert on public.orders
for each row execute function public.notify_new_order();

create or replace function public.notify_new_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    payload => jsonb_build_object(
      'record', jsonb_build_object(
        'id', new.id,
        'customer_name', new.customer_name,
        'reservation_date', new.reservation_date,
        'reservation_time', new.reservation_time,
        'guests', new.guests
      )
    ),
    event => 'reservation_created',
    topic => 'staff:notifications',
    private => true
  );
  return new;
end;
$$;

drop trigger if exists on_reservation_created on public.reservations;
create trigger on_reservation_created
after insert on public.reservations
for each row execute function public.notify_new_reservation();

drop policy if exists "Staff can receive staff notifications" on realtime.messages;
create policy "Staff can receive staff notifications"
on realtime.messages for select to authenticated
using (
  (select realtime.topic()) = 'staff:notifications'
  and realtime.messages.extension = 'broadcast'
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'staff', 'cuisine')
  )
);

notify pgrst, 'reload schema';

commit;

-- ------------------------------------------------------------
-- First administrator setup (run manually after creating the Auth user):
-- update public.profiles set role = 'admin' where email = 'admin@example.com';
-- Never put an administrator password or service key in this SQL file.
-- ------------------------------------------------------------
