-- Tabel dinamis untuk menyimpan semua hasil isian Form Builder (JSONB payload)
create table if not exists public.form_submissions (
	id uuid primary key default gen_random_uuid(),
	form_id text not null,
	form_title text not null default 'Formulir',
	page_path text not null default '/',
	payload jsonb not null default '{}'::jsonb,
	status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
	created_at timestamptz not null default now()
);

create index if not exists idx_form_submissions_created
	on public.form_submissions (created_at desc);

create index if not exists idx_form_submissions_form_status
	on public.form_submissions (form_id, status, created_at desc);

alter table public.form_submissions enable row level security;

drop policy if exists "Public can submit forms" on public.form_submissions;
create policy "Public can submit forms"
on public.form_submissions for insert
with check (status = 'unread');

drop policy if exists "Content managers can view and manage form submissions" on public.form_submissions;
create policy "Content managers can view and manage form submissions"
on public.form_submissions for all
using (public.has_permission('content.manage'))
with check (public.has_permission('content.manage'));
