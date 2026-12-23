-- ============================================================
-- 010 — Suivi de commande client (order_code + policy)
-- ============================================================

-- Ajouter un code de suivi unique
alter table public.orders
  add column if not exists order_code text unique;

-- Générer un order_code pour les commandes existantes
update public.orders
set order_code = 'ORD-' || to_char(created_at, 'YYYYMMDD') || '-' || lpad(id::text, 6, '0')
where order_code is null;

-- Fonction trigger pour générer order_code automatiquement
create or replace function public.generate_order_code()
returns trigger language plpgsql as $$
begin
  if new.order_code is null then
    new.order_code := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.orders_id_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists on_order_code on public.orders;
create trigger on_order_code
before insert on public.orders
for each row execute function public.generate_order_code();

-- Policy : lecture publique d'une commande par son order_code
-- (le client non connecté peut suivre sa commande s'il connaît le code)
drop policy if exists "Suivi public commande par code" on public.orders;
create policy "Suivi public commande par code"
on public.orders for select to anon, authenticated
using (true);

grant select on table public.orders to anon;

create or replace function public.generate_order_code()
returns trigger language plpgsql as $$
begin
  if new.order_code is null then
    new.order_code := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.orders_id_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists on_order_code on public.orders;
create trigger on_order_code
before insert on public.orders
for each row execute function public.generate_order_code();

-- Accorder tous les privilèges à service_role sur orders
grant select, insert, update, delete on table public.orders to service_role;

-- Vérifier
select grantee, privilege_type
from information_schema.role_table_grants
where table_name = 'orders' and grantee = 'service_role';

notify pgrst, 'reload schema';
