-- Initial schema for profiles, RBAC (roles, permissions, mappings), and app_settings

create table if not exists public.profiles (
	id uuid primary key references auth.users (id) on delete cascade,
	email text not null,
	full_name text,
	avatar_url text,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.roles (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	name text not null,
	description text,
	created_at timestamptz not null default now()
);

create table if not exists public.permissions (
	id uuid primary key default gen_random_uuid(),
	code text not null unique,
	description text,
	created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
	role_id uuid not null references public.roles (id) on delete cascade,
	permission_id uuid not null references public.permissions (id) on delete cascade,
	primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
	user_id uuid not null references public.profiles (id) on delete cascade,
	role_id uuid not null references public.roles (id) on delete cascade,
	assigned_at timestamptz not null default now(),
	primary key (user_id, role_id)
);

create table if not exists public.app_settings (
	id smallint primary key default 1 check (id = 1),
	site_name text not null default 'KarsaBuilder',
	site_tagline text not null default 'Fondasi web modular untuk proyek independen.',
	seo_description text not null default 'Starter template SvelteKit dengan dashboard admin dan public website.',
	locale text not null default 'id',
	timezone text not null default 'Asia/Jakarta',
	accent_preset text not null default 'neutral',
	default_theme text not null default 'system',
	updated_at timestamptz not null default now()
);

create index if not exists idx_user_roles_user_id on public.user_roles (user_id);
create index if not exists idx_role_permissions_role_id on public.role_permissions (role_id);

-- Helper to check permission for current authenticated user
create or replace function public.has_permission(required_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (
		select 1
		from public.user_roles ur
		join public.role_permissions rp on rp.role_id = ur.role_id
		join public.permissions p on p.id = rp.permission_id
		where ur.user_id = auth.uid()
			and p.code = required_permission
	);
$$;

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.profiles (id, email, full_name)
	values (
		new.id,
		coalesce(new.email, ''),
		nullif(new.raw_user_meta_data ->> 'full_name', '')
	)
	on conflict (id) do nothing;
	return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_user();

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.app_settings enable row level security;

-- Profiles policies
create policy "Users can view own profile or managers can view all"
	on public.profiles for select
	to authenticated
	using (id = auth.uid() or public.has_permission('users.manage'));

create policy "Users can update own profile"
	on public.profiles for update
	to authenticated
	using (id = auth.uid())
	with check (id = auth.uid());

-- Roles & permissions policies (readable by authenticated users, manageable by users.manage)
create policy "Authenticated users can read roles"
	on public.roles for select
	to authenticated
	using (true);

create policy "Authenticated users can read permissions"
	on public.permissions for select
	to authenticated
	using (true);

create policy "Authenticated users can read role_permissions"
	on public.role_permissions for select
	to authenticated
	using (true);

create policy "Users can read own roles or managers can read all"
	on public.user_roles for select
	to authenticated
	using (user_id = auth.uid() or public.has_permission('users.manage'));

create policy "Managers can manage user_roles"
	on public.user_roles for all
	to authenticated
	using (public.has_permission('users.manage'))
	with check (public.has_permission('users.manage'));

-- App settings policies (publicly readable for site metadata, editable with settings.manage)
create policy "Anyone can read app_settings"
	on public.app_settings for select
	to anon, authenticated
	using (true);

create policy "Settings managers can update app_settings"
	on public.app_settings for update
	to authenticated
	using (public.has_permission('settings.manage'))
	with check (public.has_permission('settings.manage'));

create policy "Settings managers can insert app_settings"
	on public.app_settings for insert
	to authenticated
	with check (public.has_permission('settings.manage'));
