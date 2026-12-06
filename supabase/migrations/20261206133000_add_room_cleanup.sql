create extension if not exists pg_cron;

create or replace function public.delete_expired_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.rooms
  where expires_at <= now()
     or status = 'confirmed';

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.delete_expired_rooms() from public;
revoke all on function public.delete_expired_rooms() from anon;
revoke all on function public.delete_expired_rooms() from authenticated;

do $$
begin
  if not exists (
    select 1
    from cron.job
    where jobname = 'midway-cleanup-expired-rooms'
  ) then
    perform cron.schedule(
      'midway-cleanup-expired-rooms',
      '*/15 * * * *',
      'select public.delete_expired_rooms();'
    );
  end if;
end;
$$;

create or replace function public.delete_confirmed_room()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'confirmed' then
    delete from public.rooms where id = new.id;
  end if;

  return null;
end;
$$;

drop trigger if exists rooms_delete_confirmed on public.rooms;
create trigger rooms_delete_confirmed
  after update of status on public.rooms
  for each row
  execute function public.delete_confirmed_room();
