-- Initial seed data for roles, permissions, and default app_settings

insert into public.roles (slug, name, description)
values
	('super_admin', 'Super Admin', 'Akses penuh ke seluruh fitur dan pengaturan sistem.'),
	('editor', 'Editor', 'Mengelola konten halaman dan navigasi publik.'),
	('viewer', 'Viewer', 'Akses baca dasar tanpa hak ubah.')
on conflict (slug) do nothing;

insert into public.permissions (code, description)
values
	('admin.access', 'Mengakses dashboard admin'),
	('settings.manage', 'Mengubah pengaturan aplikasi dan tampilan'),
	('users.manage', 'Mengelola pengguna dan role'),
	('content.manage', 'Mengelola halaman dan menu navigasi'),
	('media.manage', 'Mengunggah dan menghapus file media'),
	('modules.manage', 'Mengaktifkan atau menonaktifkan modul')
on conflict (code) do nothing;

-- Super Admin gets all permissions
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.slug = 'super_admin'
on conflict do nothing;

-- Editor gets admin.access, content.manage, and media.manage
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code in ('admin.access', 'content.manage', 'media.manage')
where r.slug = 'editor'
on conflict do nothing;

-- Viewer gets admin.access only
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code = 'admin.access'
where r.slug = 'viewer'
on conflict do nothing;

-- Default app_settings row
insert into public.app_settings (id)
values (1)
on conflict (id) do nothing;

-- Default navigation menus and starter page
insert into public.navigation_menus (location, name)
values
	('header', 'Header Navigation'),
	('footer', 'Footer Navigation')
on conflict (location) do nothing;

insert into public.pages (slug, title, content, seo_description, status)
values (
	'tentang',
	'Tentang KarsaBuilder',
	'KarsaBuilder adalah fondasi web modular berbasis SvelteKit untuk membangun website dan aplikasi secara cepat.',
	'Informasi mengenai KarsaBuilder.',
	'published'
)
on conflict (slug) do nothing;

insert into public.module_states (id, enabled)
values
	('content', true),
	('media', true),
	('blog', true)
on conflict (id) do nothing;
