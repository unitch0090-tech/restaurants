-- Use Supabase Realtime's supported send() API for staff notifications.
-- A failing notification trigger must not prevent a reservation/order insert.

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

drop trigger if exists on_order_created on public.orders;
create trigger on_order_created
after insert on public.orders
for each row execute function public.notify_new_order();

drop trigger if exists on_reservation_created on public.reservations;
create trigger on_reservation_created
after insert on public.reservations
for each row execute function public.notify_new_reservation();
