-- Reading settings on app_settings + homepage_sections table for multipurpose page builder

alter table public.app_settings
	add column if not exists homepage_mode text not null default 'sections'
		check (homepage_mode in ('sections', 'static_page', 'blog_feed')),
	add column if not exists homepage_page_slug text,
	add column if not exists show_admin_link_in_header boolean not null default true;

create table if not exists public.homepage_sections (
	id text primary key,
	type text not null,
	title text not null default '',
	sort_order integer not null default 0,
	enabled boolean not null default true,
	config jsonb not null default '{}'::jsonb,
	updated_at timestamptz not null default now()
);

alter table public.homepage_sections
	add column if not exists layout jsonb not null default '{}'::jsonb,
	drop constraint if exists homepage_sections_type_check,
	add constraint homepage_sections_type_check
		check (type in ('hero', 'heading', 'paragraph', 'button_group', 'image', 'divider', 'feature_list', 'showcase_grid', 'latest_posts', 'rich_content', 'cta_contact'));

alter table public.homepage_sections enable row level security;

drop policy if exists "Anyone can read homepage_sections" on public.homepage_sections;
create policy "Anyone can read homepage_sections"
	on public.homepage_sections for select
	to anon, authenticated
	using (true);

drop policy if exists "Settings managers can manage homepage_sections" on public.homepage_sections;
create policy "Settings managers can manage homepage_sections"
	on public.homepage_sections for all
	to authenticated
	using (public.has_permission('settings.manage'))
	with check (public.has_permission('settings.manage'));
