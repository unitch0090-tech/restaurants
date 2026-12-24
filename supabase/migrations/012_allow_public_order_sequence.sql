-- Les commandes anonymes doivent pouvoir générer leur identifiant identity.
-- Le code de suivi réutilise cet identifiant au lieu d'appeler nextval une seconde fois.
grant usage on sequence public.orders_id_seq to anon, authenticated;

create or replace function public.generate_order_code()
returns trigger language plpgsql as $$
begin
  if new.order_code is null then
    new.order_code := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(new.id::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists on_order_code on public.orders;
create trigger on_order_code
before insert on public.orders
for each row execute function public.generate_order_code();
