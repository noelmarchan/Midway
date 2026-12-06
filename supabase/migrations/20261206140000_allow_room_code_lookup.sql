create or replace function public.lookup_room(p_lookup text)
returns table (id uuid, name text, host_participant_id uuid, invite_token text, short_code text, status text, expires_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.name, r.host_participant_id, r.invite_token, r.short_code, r.status, r.expires_at
  from public.rooms r
  where (
      r.invite_token = p_lookup
      or r.short_code = upper(p_lookup)
    )
    and r.expires_at > now();
$$;

revoke all on function public.lookup_room(text) from public;
grant execute on function public.lookup_room(text) to anon, authenticated;
