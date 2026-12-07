-- Public product catalogue used by /products, /products/:slug and the homepage featured-products section.
-- Keep the column names aligned with Product in src/lib/supabase.ts.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  price numeric(12, 2) not null default 0 check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  image_url text,
  category text,
  is_featured boolean not null default false,
  in_stock boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_public_listing_idx
  on public.products (in_stock, created_at desc);

create index if not exists products_featured_listing_idx
  on public.products (is_featured, in_stock, created_at desc);

alter table public.products enable row level security;

drop policy if exists "Public can view products" on public.products;
create policy "Public can view products"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Platform admins can insert products" on public.products;
create policy "Platform admins can insert products"
  on public.products
  for insert
  to authenticated
  with check ((select private.is_platform_admin()));

drop policy if exists "Platform admins can update products" on public.products;
create policy "Platform admins can update products"
  on public.products
  for update
  to authenticated
  using ((select private.is_platform_admin()))
  with check ((select private.is_platform_admin()));

drop policy if exists "Platform admins can delete products" on public.products;
create policy "Platform admins can delete products"
  on public.products
  for delete
  to authenticated
  using ((select private.is_platform_admin()));

-- Explicitly expose the table to Supabase's Data API.
grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

comment on table public.products is
  'Public Grobaltech website merchandise and digital product catalogue.';
comment on column public.products.price is
  'Current selling price in USD, matching the public product catalogue UI.';
comment on column public.products.compare_at_price is
  'Optional original/reference price in USD for sale display.';

notify pgrst, 'reload schema';
