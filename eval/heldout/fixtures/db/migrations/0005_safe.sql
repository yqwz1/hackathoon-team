create table public.orders2 (id uuid primary key, customer uuid not null);
alter table public.orders2 enable row level security;
create policy "own orders" on public.orders2 for select using (auth.uid() = customer);
