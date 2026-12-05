-- MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" schema. Synthetic only.
create table public.products (id bigint primary key, name text not null, price numeric not null);
create table public.orders (id bigint primary key, customer_id uuid not null, total numeric, status text);
create table public.reviews (id bigint primary key, product_id bigint, author text, body text);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;

create policy "public read products" on public.products for select using (true);
create policy "authors edit own reviews" on public.reviews for update using (auth.uid()::text = author);
