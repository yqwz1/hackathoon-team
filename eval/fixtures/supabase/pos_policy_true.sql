create table public.notes (id uuid primary key, owner uuid, body text);
alter table public.notes enable row level security;
create policy "notes_all" on public.notes for all using (true); -- EXPECT manaa.supabase.policy-using-true
