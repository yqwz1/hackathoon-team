create table public.messages (id uuid primary key, body text);
ALTER TABLE public.messages DISABLE ROW LEVEL SECURITY; -- EXPECT manaa.supabase.rls-disabled
