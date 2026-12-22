-- Blog module schema: blog_posts

create table if not exists public.blog_posts (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	title text not null,
	excerpt text not null default '',
	content text not null default '',
	cover_image_url text not null default '',
	status text not null default 'draft' check (status in ('draft', 'published')),
	published_at timestamptz,
	author_id uuid references public.profiles (id) on delete set null,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_status_published_at
	on public.blog_posts (status, published_at desc);

alter table public.blog_posts enable row level security;

create policy "Anyone can read published blog posts or content managers can read all"
	on public.blog_posts for select
	to anon, authenticated
	using (status = 'published' or public.has_permission('content.manage'));

create policy "Content managers can insert blog posts"
	on public.blog_posts for insert
	to authenticated
	with check (public.has_permission('content.manage'));

create policy "Content managers can update blog posts"
	on public.blog_posts for update
	to authenticated
	using (public.has_permission('content.manage'))
	with check (public.has_permission('content.manage'));

create policy "Content managers can delete blog posts"
	on public.blog_posts for delete
	to authenticated
	using (public.has_permission('content.manage'));
