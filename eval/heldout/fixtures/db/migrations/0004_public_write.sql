create table public.feedback (id bigserial primary key, body text);
alter table public.feedback enable row level security;
create policy "anyone writes" on public.feedback for insert with check (true); -- EXPECT manaa.supabase.policy-using-true
