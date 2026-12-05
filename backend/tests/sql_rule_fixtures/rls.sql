create table public.orders (id uuid primary key);
-- ruleid: manaa.supabase.rls-disabled
alter table public.orders disable row level security;
-- ok: manaa.supabase.rls-disabled
alter table public.profiles enable row level security;
-- ruleid: manaa.supabase.policy-using-true
create policy "anyone" on public.orders for select using (true);
-- ok: manaa.supabase.policy-using-true
create policy "own" on public.profiles for select using (auth.uid() = id);
