-- Check room availability as the database owner so room SELECT RLS does not
-- hide a newly created room from its host before the first participant exists.
create or replace function public.room_can_accept_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = p_room_id
      and r.status = 'open'
      and r.expires_at > now()
      and (
        select count(*)
        from public.participants p
        where p.room_id = r.id
      ) < 10
  );
$$;

revoke all on function public.room_can_accept_member(uuid) from public;
grant execute on function public.room_can_accept_member(uuid) to authenticated;

drop policy if exists "participants insert room member" on public.participants;
create policy "participants insert room member"
  on public.participants for insert
  to authenticated
  with check (
    auth_user_id = auth.uid()
    and public.room_can_accept_member(room_id)
  );
