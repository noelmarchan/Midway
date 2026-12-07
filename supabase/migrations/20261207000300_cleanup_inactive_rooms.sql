alter table public.participants
  add column if not exists last_seen_at timestamptz not null default now();

create or replace function public.touch_room_activity(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in before updating room activity.' using errcode = '28000';
  end if;

  update public.participants
  set last_seen_at = now()
  where room_id = p_room_id
    and auth_user_id = auth.uid();

  if not found then
    raise exception 'Room participant not found.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.touch_room_activity(uuid) from public;
grant execute on function public.touch_room_activity(uuid) to authenticated;

create or replace function public.delete_expired_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.rooms r
  where r.expires_at <= now()
     or r.status = 'confirmed'
     or (
       r.created_at <= now() - interval '30 minutes'
       and not exists (
         select 1
         from public.participants p
         where p.room_id = r.id
           and p.last_seen_at > now() - interval '30 minutes'
       )
     );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.delete_expired_rooms() from public;
revoke all on function public.delete_expired_rooms() from anon;
revoke all on function public.delete_expired_rooms() from authenticated;
