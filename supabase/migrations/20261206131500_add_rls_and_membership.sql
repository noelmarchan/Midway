alter table public.participants
  add column if not exists auth_user_id uuid;

create unique index if not exists participants_room_auth_user_unique
  on public.participants(room_id, auth_user_id)
  where auth_user_id is not null;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.participants
    where room_id = p_room_id
      and auth_user_id = auth.uid()
  );
$$;

create or replace function public.is_room_host(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.rooms r
    join public.participants p on p.id = r.host_participant_id
    where r.id = p_room_id
      and p.auth_user_id = auth.uid()
  );
$$;

drop policy if exists "rooms select members" on public.rooms;
create policy "rooms select members"
  on public.rooms for select
  to authenticated
  using (public.is_room_member(id));

drop policy if exists "rooms insert authenticated" on public.rooms;
create policy "rooms insert authenticated"
  on public.rooms for insert
  to authenticated
  with check (status = 'open');

drop policy if exists "rooms update host" on public.rooms;
create policy "rooms update host"
  on public.rooms for update
  to authenticated
  using (public.is_room_host(id))
  with check (public.is_room_host(id));

drop policy if exists "participants select members" on public.participants;
create policy "participants select members"
  on public.participants for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "participants insert room member" on public.participants;
create policy "participants insert room member"
  on public.participants for insert
  to authenticated
  with check (
    auth_user_id = auth.uid()
    and exists (
      select 1
      from public.rooms r
      where r.id = room_id
        and r.status = 'open'
        and r.expires_at > now()
    )
    and (
      select count(*)
      from public.participants p
      where p.room_id = room_id
    ) < 10
  );

drop policy if exists "participants update own or host" on public.participants;
create policy "participants update own or host"
  on public.participants for update
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.is_room_host(room_id)
  )
  with check (
    auth_user_id = auth.uid()
    or public.is_room_host(room_id)
  );

drop policy if exists "results select members" on public.results;
create policy "results select members"
  on public.results for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "results insert host" on public.results;
create policy "results insert host"
  on public.results for insert
  to authenticated
  with check (public.is_room_host(room_id));

drop policy if exists "results update host" on public.results;
create policy "results update host"
  on public.results for update
  to authenticated
  using (public.is_room_host(room_id))
  with check (public.is_room_host(room_id));

create or replace function public.lookup_room_by_invite(p_invite_token text)
returns table (id uuid, name text, status text, expires_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.name, r.status, r.expires_at
  from public.rooms r
  where r.invite_token = p_invite_token
    and r.expires_at > now();
$$;

revoke all on function public.lookup_room_by_invite(text) from public;
grant execute on function public.lookup_room_by_invite(text) to anon, authenticated;
