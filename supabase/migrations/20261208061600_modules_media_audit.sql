-- Modules state, media library metadata, and audit logs

create table if not exists public.module_states (
	id text primary key,
	enabled boolean not null default true,
	updated_at timestamptz not null default now()
);

create table if not exists public.media (
	id uuid primary key default gen_random_uuid(),
	file_name text not null,
	storage_path text not null,
	public_url text not null,
	mime_type text not null,
	size_bytes bigint not null check (size_bytes >= 0),
	alt_text text not null default '',
	uploaded_by uuid references public.profiles (id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
	id uuid primary key default gen_random_uuid(),
	actor_id uuid references public.profiles (id) on delete set null,
	actor_email text,
	action text not null,
	target_type text not null,
	target_id text,
	metadata jsonb not null default '{}'::jsonb,
	created_at timestamptz not null default now()
);

create index if not exists idx_media_created_at on public.media (created_at desc);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);

alter table public.module_states enable row level security;
alter table public.media enable row level security;
alter table public.audit_logs enable row level security;

create policy "Anyone can read module_states"
	on public.module_states for select
	to anon, authenticated
	using (true);

create policy "Module managers can manage module_states"
	on public.module_states for all
	to authenticated
	using (public.has_permission('modules.manage'))
	with check (public.has_permission('modules.manage'));

create policy "Authenticated users can read media"
	on public.media for select
	to authenticated
	using (true);

create policy "Media managers can insert media"
	on public.media for insert
	to authenticated
	with check (public.has_permission('media.manage'));

create policy "Media managers can delete media"
	on public.media for delete
	to authenticated
	using (public.has_permission('media.manage'));

create policy "Admin users can read audit_logs"
	on public.audit_logs for select
	to authenticated
	using (public.has_permission('admin.access'));

create policy "Authenticated users can insert audit_logs"
	on public.audit_logs for insert
	to authenticated
	with check (auth.uid() is not null);
