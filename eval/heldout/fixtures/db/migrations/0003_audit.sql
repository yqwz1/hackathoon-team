create table public.audit_log (id bigserial primary key, actor uuid, action text); -- EXPECT manaa.supabase.rls-not-enabled
create table public.settings (id int primary key, value jsonb);
alter table public.settings enable row level security;
create policy "settings_read_own" on public.settings for select using (auth.uid() is not null);
