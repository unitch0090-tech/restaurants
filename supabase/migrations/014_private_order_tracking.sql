-- Chaque suivi public utilise un jeton aléatoire impossible à deviner à partir du numéro de commande.
alter table public.orders
  add column if not exists tracking_token uuid not null default gen_random_uuid();

create unique index if not exists orders_tracking_token_key
  on public.orders (tracking_token);

-- Les commandes passent désormais par l'API serveur qui valide les plats et le total.
drop policy if exists "Créer une commande" on public.orders;
drop policy if exists "Suivi public commande par code" on public.orders;
revoke all on table public.orders from anon;
revoke usage on sequence public.orders_id_seq from anon;
revoke insert on table public.orders from authenticated;
