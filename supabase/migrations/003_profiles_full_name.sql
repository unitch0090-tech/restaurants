-- ============================================================
-- MIGRATION COMPLÈTE — Système de gestion de restaurant
-- Tables : profiles, dishes, tables, orders, reservations, push_subscriptions
-- Storage : dish-images, avatars
-- ============================================================

-- ============================================================
-- 1. TABLES
-- ============================================================

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'staff' check (role in ('admin','staff','cuisine')),
  full_name text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- dishes
create table if not exists public.dishes (
  id bigint primary key generated always as identity,
  name text not null,
  description text,
  price integer not null default 0,
  category text,
  images text[] default '{}',
  variants jsonb,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- tables
create table if not exists public.tables (
  id bigint primary key generated always as identity,
  name text not null,
  capacity integer not null default 2,
  qr_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- orders
create table if not exists public.orders (
  id bigint primary key generated always as identity,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text,
  customer_name text,
  customer_phone text,
  customer_quartier text,
  table_id bigint references public.tables(id) on delete set null,
  table_name text,
  service_mode text not null check (service_mode in ('sur-place','a-emporter','livraison')),
  note text,
  items jsonb not null default '[]'::jsonb,
  total integer not null default 0,
  status text not null default 'en-attente'
    check (status in ('en-attente','en-preparation','prete','livree','annulee')),
  created_at timestamptz default now()
);

-- reservations
create table if not exists public.reservations (
  id bigint primary key generated always as identity,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  reservation_date date not null,
  reservation_time time not null,
  guests integer not null default 2,
  table_id bigint references public.tables(id) on delete set null,
  table_name text,
  status text not null default 'en-attente'
    check (status in ('en-attente','confirmee','annulee')),
  note text,
  created_at timestamptz default now()
);

-- push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now(),
  unique(user_id, endpoint)
);

-- ============================================================
-- 2. AJOUTS DE COLONNES (idempotents)
-- ============================================================

alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists is_active boolean not null default true;

create index if not exists idx_profiles_is_active on public.profiles(is_active);

-- ============================================================
-- 3. FONCTIONS
-- ============================================================

-- Fonction security definer pour vérifier si l'utilisateur est admin
-- (évite la récursion RLS sur profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- Trigger : créer un profil automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, role, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'staff'),
    new.raw_user_meta_data->>'full_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ============================================================
-- 4. RLS
-- ============================================================

-- ---------- profiles ----------
alter table public.profiles enable row level security;

drop policy if exists "Chacun lit son propre profil" on public.profiles;
create policy "Chacun lit son propre profil"
on public.profiles for select to authenticated
using (auth.uid() = id);

drop policy if exists "Chacun crée son profil" on public.profiles;
create policy "Chacun crée son profil"
on public.profiles for insert to authenticated
with check (auth.uid() = id);

drop policy if exists "Chacun met à jour son profil" on public.profiles;
create policy "Chacun met à jour son profil"
on public.profiles for update to authenticated
using (auth.uid() = id);

drop policy if exists "Admin lit tous les profils" on public.profiles;
create policy "Admin lit tous les profils"
on public.profiles for select to authenticated
using (public.is_admin());

drop policy if exists "Admin met à jour tous les profils" on public.profiles;
create policy "Admin met à jour tous les profils"
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- dishes ----------
alter table public.dishes enable row level security;

drop policy if exists "Lecture publique dishes" on public.dishes;
create policy "Lecture publique dishes"
on public.dishes for select to anon, authenticated
using (true);

drop policy if exists "Admin gère les plats" on public.dishes;
create policy "Admin gère les plats"
on public.dishes for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- tables ----------
alter table public.tables enable row level security;

drop policy if exists "Lecture publique tables" on public.tables;
create policy "Lecture publique tables"
on public.tables for select to anon, authenticated
using (is_active = true);

drop policy if exists "Admin gère les tables" on public.tables;
create policy "Admin gère les tables"
on public.tables for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- orders ----------
alter table public.orders enable row level security;

drop policy if exists "Créer une commande" on public.orders;
create policy "Créer une commande"
on public.orders for insert to anon, authenticated
with check (true);

drop policy if exists "Staff lit les commandes" on public.orders;
create policy "Staff lit les commandes"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','staff','cuisine')
  )
);

drop policy if exists "Admin et cuisine mettent à jour le statut" on public.orders;
create policy "Admin et cuisine mettent à jour le statut"
on public.orders for update to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','cuisine')
  )
);

-- ---------- reservations ----------
alter table public.reservations enable row level security;

drop policy if exists "Créer une réservation" on public.reservations;
create policy "Créer une réservation"
on public.reservations for insert to anon, authenticated
with check (true);

drop policy if exists "Staff lit les réservations" on public.reservations;
create policy "Staff lit les réservations"
on public.reservations for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','staff','cuisine')
  )
);

drop policy if exists "Admin et staff mettent à jour les réservations" on public.reservations;
create policy "Admin et staff mettent à jour les réservations"
on public.reservations for update to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','staff')
  )
);

drop policy if exists "Admin supprime les réservations" on public.reservations;
create policy "Admin supprime les réservations"
on public.reservations for delete to authenticated
using (public.is_admin());

-- ---------- push_subscriptions ----------
alter table public.push_subscriptions enable row level security;

drop policy if exists "Chacun gère ses abonnements" on public.push_subscriptions;
create policy "Chacun gère ses abonnements"
on public.push_subscriptions for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- ============================================================
-- 5. GRANT (Supabase 2026+ exige des GRANT explicites)
-- ============================================================

grant usage on schema public to anon, authenticated;

-- dishes
grant select on table public.dishes to anon;
grant select, insert, update, delete on table public.dishes to authenticated;

-- tables
grant select on table public.tables to anon;
grant select, insert, update, delete on table public.tables to authenticated;

-- orders
grant insert on table public.orders to anon;
grant select, insert, update, delete on table public.orders to authenticated;

-- reservations
grant insert on table public.reservations to anon;
grant select, insert, update, delete on table public.reservations to authenticated;

-- profiles
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- push_subscriptions
grant select, insert, delete on table public.push_subscriptions to authenticated;
grant all on table public.push_subscriptions to service_role;

-- ============================================================
-- 6. STORAGE — bucket dish-images
-- ============================================================

insert into storage.buckets (id, name, public)
values ('dish-images', 'dish-images', true)
on conflict (id) do nothing;

drop policy if exists "Admin upload dish images" on storage.objects;
create policy "Admin upload dish images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dish-images'
  and public.is_admin()
);

drop policy if exists "Admin delete dish images" on storage.objects;
create policy "Admin delete dish images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dish-images'
  and public.is_admin()
);

drop policy if exists "Lecture publique dish images" on storage.objects;
create policy "Lecture publique dish images"
on storage.objects for select to public
using (bucket_id = 'dish-images');

-- ============================================================
-- 7. STORAGE — bucket avatars
-- ============================================================

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Lecture publique avatars" on storage.objects;
create policy "Lecture publique avatars"
on storage.objects for select to public
using (bucket_id = 'avatars');

drop policy if exists "Chacun upload son avatar" on storage.objects;
create policy "Chacun upload son avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Chacun met à jour son avatar" on storage.objects;
create policy "Chacun met à jour son avatar"
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Chacun supprime son avatar" on storage.objects;
create policy "Chacun supprime son avatar"
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ============================================================
-- 8. REALTIME — triggers de notification
-- ============================================================

create or replace function public.notify_new_order()
returns trigger language plpgsql security definer as $$
begin
  perform realtime.broadcast_channel(
    'staff:notifications',
    json_build_object(
      'type', 'order_created',
      'record', json_build_object(
        'id', new.id,
        'customer_name', new.customer_name,
        'total', new.total,
        'service_mode', new.service_mode,
        'table_name', new.table_name
      )
    )::text
  );
  return new;
end;
$$;

drop trigger if exists on_order_created on public.orders;
create trigger on_order_created
after insert on public.orders
for each row execute function public.notify_new_order();

create or replace function public.notify_new_reservation()
returns trigger language plpgsql security definer as $$
begin
  perform realtime.broadcast_channel(
    'staff:notifications',
    json_build_object(
      'type', 'reservation_created',
      'record', json_build_object(
        'id', new.id,
        'customer_name', new.customer_name,
        'reservation_date', new.reservation_date,
        'reservation_time', new.reservation_time,
        'guests', new.guests
      )
    )::text
  );
  return new;
end;
$$;

drop trigger if exists on_reservation_created on public.reservations;
create trigger on_reservation_created
after insert on public.reservations
for each row execute function public.notify_new_reservation();

-- ============================================================
-- 9. REALTIME — policy pour le canal privé
-- ============================================================

-- Autoriser les utilisateurs authentifiés à recevoir les broadcasts
-- sur le topic 'staff:notifications'
drop policy if exists "Staff can receive staff notifications" on "realtime"."messages";
create policy "Staff can receive staff notifications"
on "realtime"."messages"
for select
to authenticated
using (
  (select realtime.topic()) = 'staff:notifications'
  and realtime.messages.extension = 'broadcast'
);

-- ============================================================
-- 10. BOOTSTRAP ADMIN PAR DÉFAUT
-- ============================================================

create extension if not exists pgcrypto;

do $$
declare
  v_user_id uuid;
  v_email text := 'doumbialayesoma@gmail.com';
  v_password text := 'Layesoma90';
  v_full_name text := 'Laye Soma Doumbia';
  v_role text := 'admin';
begin
  select id into v_user_id
  from auth.users
  where email = v_email
  limit 1;

  if v_user_id is null then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', array['email']),
      jsonb_build_object('full_name', v_full_name, 'role', v_role),
      now(), now(), '', '', '', ''
    )
    returning id into v_user_id;
  end if;

  insert into public.profiles (id, email, role, full_name, is_active)
  values (v_user_id, v_email, v_role, v_full_name, true)
  on conflict (id) do update
    set role = excluded.role,
        full_name = excluded.full_name,
        email = excluded.email;
end $$;

-- ============================================================
-- 11. RECHARGER LE CACHE POSTGREST
-- ============================================================

notify pgrst, 'reload schema';