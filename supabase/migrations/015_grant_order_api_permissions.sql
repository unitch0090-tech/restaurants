-- Droits minimaux requis par l'API serveur de création et de suivi des commandes.
grant select on table public.dishes, public.tables to service_role;
grant select, insert on table public.orders to service_role;
grant usage on sequence public.orders_id_seq to service_role;
