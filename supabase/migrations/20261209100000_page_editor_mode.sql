-- Allow static pages to choose between classic text editor and visual page builder

alter table public.pages
	add column if not exists editor_mode text not null default 'classic'
		check (editor_mode in ('classic', 'builder'));
