create or replace function public.join_room(
  p_room_id uuid,
  p_first_name text,
  p_color text,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_location_source text default null
)
returns setof public.participants
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_participant public.participants%rowtype;
  v_member_count integer;
begin
  if v_user_id is null then
    raise exception 'Sign in before joining a room.' using errcode = '28000';
  end if;

  if nullif(btrim(p_first_name), '') is null then
    raise exception 'Enter your first name.' using errcode = '22023';
  end if;

  if p_color is null or p_color !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Invalid participant color.' using errcode = '22023';
  end if;

  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Both location coordinates are required.' using errcode = '22023';
  end if;

  if p_latitude is not null and (
    p_latitude < -90 or p_latitude > 90
    or p_longitude < -180 or p_longitude > 180
  ) then
    raise exception 'Location coordinates are out of range.' using errcode = '22023';
  end if;

  if (p_latitude is null and p_location_source is not null)
     or (p_latitude is not null and (p_location_source is null or p_location_source not in ('gps', 'address'))) then
    raise exception 'Invalid location source.' using errcode = '22023';
  end if;

  select * into v_room
  from public.rooms r
  where r.id = p_room_id
    and r.expires_at > now()
  for update;

  if not found then
    raise exception 'Room not found or expired.' using errcode = 'P0002';
  end if;

  select * into v_participant
  from public.participants p
  where p.room_id = p_room_id
    and p.auth_user_id = v_user_id;

  if found then
    if v_room.status = 'open' and p_latitude is not null then
      update public.participants p
      set latitude = p_latitude,
          longitude = p_longitude,
          location_source = p_location_source,
          status = 'location_shared'
      where p.id = v_participant.id
      returning * into v_participant;
    end if;

    return next v_participant;
    return;
  end if;

  if v_room.status <> 'open' then
    raise exception 'This room no longer accepts new participants.' using errcode = '55000';
  end if;

  select count(*) into v_member_count
  from public.participants p
  where p.room_id = p_room_id;

  if v_member_count >= 10 then
    raise exception 'This room is full.' using errcode = '54000';
  end if;

  insert into public.participants (
    room_id,
    first_name,
    color,
    latitude,
    longitude,
    location_source,
    status,
    auth_user_id
  ) values (
    p_room_id,
    btrim(p_first_name),
    p_color,
    p_latitude,
    p_longitude,
    p_location_source,
    case when p_latitude is null then 'joined' else 'location_shared' end,
    v_user_id
  )
  returning * into v_participant;

  return next v_participant;
end;
$$;

revoke all on function public.join_room(uuid, text, text, double precision, double precision, text) from public;
grant execute on function public.join_room(uuid, text, text, double precision, double precision, text) to authenticated;
