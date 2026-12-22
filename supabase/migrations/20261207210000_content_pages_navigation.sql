-- Content management schema: pages, navigation_menus, navigation_items

create table if not exists public.pages (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	title text not null,
	content text not null default '',
	seo_description text not null default '',
	status text not null default 'draft' check (status in ('draft', 'published')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.navigation_menus (
	id uuid primary key default gen_random_uuid(),
	location text not null unique check (location in ('header', 'footer')),
	name text not null,
	created_at timestamptz not null default now()
);

create table if not exists public.navigation_items (
	id uuid primary key default gen_random_uuid(),
	menu_id uuid not null references public.navigation_menus (id) on delete cascade,
	label text not null,
	href text not null,
	sort_order integer not null default 0,
	is_visible boolean not null default true,
	created_at timestamptz not null default now()
);

create index if not exists idx_pages_status on public.pages (status);
create index if not exists idx_navigation_items_menu_sort on public.navigation_items (menu_id, sort_order);

alter table public.pages enable row level security;
alter table public.navigation_menus enable row level security;
alter table public.navigation_items enable row level security;

create policy "Anyone can read published pages or content managers can read all"
	on public.pages for select
	to anon, authenticated
	using (status = 'published' or public.has_permission('content.manage'));

create policy "Content managers can insert pages"
	on public.pages for insert
	to authenticated
	with check (public.has_permission('content.manage'));

create policy "Content managers can update pages"
	on public.pages for update
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));

create policy "Content managers can delete pages"
	on public.pages for delete
	to authenticated
	using (public.has_permission('content.manage'));

create policy "Anyone can read navigation_menus"
	on public.navigation_menus for select
	to anon, authenticated
	using (true);

create policy "Anyone can read visible navigation_items or managers can read all"
	on public.navigation_items for select
	to anon, authenticated
	using (is_visible = true or public.has_permission('content.manage'));

create policy "Content managers can manage navigation_items"
	on public.navigation_items for all
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));
