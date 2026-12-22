-- Phase 1: Recursive visual builder documents table

create table if not exists public.builder_documents (
	id text primary key,
	doc_type text not null default 'page' check (doc_type in ('page', 'listing', 'template')),
	title text not null default 'Homepage',
	status text not null default 'published' check (status in ('draft', 'published')),
	tree jsonb not null default '[]'::jsonb,
	global_styles jsonb not null default '{}'::jsonb,
	updated_at timestamptz not null default now()
);

alter table public.builder_documents enable row level security;

drop policy if exists "Anyone can read published builder_documents" on public.builder_documents;
create policy "Anyone can read published builder_documents"
	on public.builder_documents for select
	to anon, authenticated
	using (
		status = 'published'
		or public.has_permission('settings.manage')
		or (id like 'page:%' and public.has_permission('content.manage'))
	);

drop policy if exists "Settings managers can manage builder_documents" on public.builder_documents;
create policy "Settings managers can manage builder_documents"
	on public.builder_documents for all
	to authenticated
	using (
		public.has_permission('settings.manage')
		or (id like 'page:%' and public.has_permission('content.manage'))
	)
	with check (
		public.has_permission('settings.manage')
		or (id like 'page:%' and public.has_permission('content.manage'))
	);
