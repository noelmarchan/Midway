-- Anonymous Supabase users receive the authenticated database role after sign-in.
-- Table grants allow those requests to reach the row-level security policies;
-- the policies continue to limit which rows each member can access or change.
grant select, insert, update on table public.rooms to authenticated;
grant select, insert, update on table public.participants to authenticated;
grant select, insert, update, delete on table public.results to authenticated;

drop policy if exists "results delete host" on public.results;
create policy "results delete host"
  on public.results for delete
  to authenticated
  using (public.is_room_host(room_id));
