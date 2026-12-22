-- Modular Taxonomy & Terms system (Phase 3 foundation, compatible with Blog Posts, Pages, and future CPTs)

create table if not exists public.taxonomies (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	name text not null,
	description text not null default '',
	hierarchical boolean not null default false,
	object_types text[] not null default array['post']::text[],
	is_system boolean not null default false,
	updated_at timestamptz not null default now()
);

create table if not exists public.terms (
	id uuid primary key default gen_random_uuid(),
	taxonomy_slug text not null references public.taxonomies(slug) on delete cascade,
	slug text not null,
	name text not null,
	description text not null default '',
	parent_id uuid null references public.terms(id) on delete set null,
	color text not null default '',
	updated_at timestamptz not null default now(),
	unique (taxonomy_slug, slug)
);

create table if not exists public.term_relationships (
	object_type text not null default 'post',
	object_id text not null,
	term_id uuid not null references public.terms(id) on delete cascade,
	created_at timestamptz not null default now(),
	primary key (object_type, object_id, term_id)
);

create index if not exists idx_terms_taxonomy_slug on public.terms(taxonomy_slug);
create index if not exists idx_term_relationships_object on public.term_relationships(object_type, object_id);
create index if not exists idx_term_relationships_term on public.term_relationships(term_id);

alter table public.taxonomies enable row level security;
alter table public.terms enable row level security;
alter table public.term_relationships enable row level security;

drop policy if exists "Anyone can read taxonomies" on public.taxonomies;
create policy "Anyone can read taxonomies"
	on public.taxonomies for select
	to anon, authenticated
	using (true);

drop policy if exists "Content managers can manage taxonomies" on public.taxonomies;
create policy "Content managers can manage taxonomies"
	on public.taxonomies for all
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));

drop policy if exists "Anyone can read terms" on public.terms;
create policy "Anyone can read terms"
	on public.terms for select
	to anon, authenticated
	using (true);

drop policy if exists "Content managers can manage terms" on public.terms;
create policy "Content managers can manage terms"
	on public.terms for all
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));

drop policy if exists "Anyone can read term_relationships" on public.term_relationships;
create policy "Anyone can read term_relationships"
	on public.term_relationships for select
	to anon, authenticated
	using (true);

drop policy if exists "Content managers can manage term_relationships" on public.term_relationships;
create policy "Content managers can manage term_relationships"
	on public.term_relationships for all
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));

insert into public.taxonomies (slug, name, description, hierarchical, object_types, is_system)
values
	('category', 'Kategori', 'Pengelompokan utama artikel yang mendukung struktur hierarkis.', true, array['post']::text[], true),
	('post_tag', 'Tag', 'Label topik lintas kategori untuk memudahkan pencarian dan filter.', false, array['post']::text[], true)
on conflict (slug) do nothing;
