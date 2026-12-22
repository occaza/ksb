-- Sistem Komentar Blog Bawaan (opsional, mendukung moderasi)
create table if not exists public.blog_comments (
	id uuid primary key default gen_random_uuid(),
	post_id uuid not null references public.blog_posts(id) on delete cascade,
	author_name text not null,
	author_email text not null,
	content text not null,
	status text not null default 'pending' check (status in ('pending', 'approved', 'spam')),
	created_at timestamptz not null default now()
);

create index if not exists idx_blog_comments_post_status
	on public.blog_comments (post_id, status, created_at desc);

alter table public.blog_comments enable row level security;

drop policy if exists "Public can read approved blog comments" on public.blog_comments;
create policy "Public can read approved blog comments"
on public.blog_comments for select
using (status = 'approved' or public.has_permission('content.manage'));

drop policy if exists "Public can submit blog comments" on public.blog_comments;
create policy "Public can submit blog comments"
on public.blog_comments for insert
with check (status in ('pending', 'approved'));

drop policy if exists "Content managers can manage blog comments" on public.blog_comments;
create policy "Content managers can manage blog comments"
on public.blog_comments for all
using (public.has_permission('content.manage'))
with check (public.has_permission('content.manage'));
