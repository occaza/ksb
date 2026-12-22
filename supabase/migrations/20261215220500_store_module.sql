-- Modul Webstore & Commerce (opsional, diaktifkan lewat /admin/modules)
create table if not exists public.store_products (
	id uuid primary key default gen_random_uuid(),
	title text not null,
	slug text not null unique,
	sku text not null default '',
	summary text not null default '',
	description text not null default '',
	price integer not null default 0 check (price >= 0),
	sale_price integer check (sale_price is null or sale_price >= 0),
	stock integer not null default 0 check (stock >= 0),
	category text not null default 'Umum',
	image_url text not null default '',
	status text not null default 'draft' check (status in ('draft', 'published')),
	featured boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.store_orders (
	id uuid primary key default gen_random_uuid(),
	order_number text not null unique,
	customer_name text not null,
	customer_email text not null,
	customer_phone text not null,
	shipping_address text not null,
	notes text not null default '',
	items jsonb not null default '[]'::jsonb,
	subtotal integer not null default 0 check (subtotal >= 0),
	shipping_cost integer not null default 0 check (shipping_cost >= 0),
	total integer not null default 0 check (total >= 0),
	payment_method text not null default 'bank_transfer' check (payment_method in ('bank_transfer', 'whatsapp', 'cod')),
	status text not null default 'pending' check (status in ('pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled')),
	tracking_number text not null default '',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

alter table public.store_products enable row level security;
alter table public.store_orders enable row level security;

drop policy if exists "Public can read published store products" on public.store_products;
create policy "Public can read published store products"
on public.store_products for select
using (status = 'published' or public.has_permission('content.manage'));

drop policy if exists "Content managers can manage store products" on public.store_products;
create policy "Content managers can manage store products"
on public.store_products for all
using (public.has_permission('content.manage'))
with check (public.has_permission('content.manage'));

drop policy if exists "Public can create store orders" on public.store_orders;
create policy "Public can create store orders"
on public.store_orders for insert
with check (true);

drop policy if exists "Content managers can manage store orders" on public.store_orders;
create policy "Content managers can manage store orders"
on public.store_orders for all
using (public.has_permission('content.manage'))
with check (public.has_permission('content.manage'));
