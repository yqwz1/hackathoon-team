create table if not exists public.tickets (id bigserial primary key, owner uuid not null, body text);
alter table public.tickets disable row level security; -- EXPECT manaa.supabase.rls-disabled
