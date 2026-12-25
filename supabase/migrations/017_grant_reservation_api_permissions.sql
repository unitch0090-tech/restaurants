-- Droits requis par l'API serveur de création et de suivi des réservations.
grant select, insert on table public.reservations to service_role;
grant usage on sequence public.reservations_id_seq to service_role;
