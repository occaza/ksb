export type AdminNavGroupId = 'workspace' | 'content' | 'commerce' | 'system';

export interface AdminNavGroup {
	id: AdminNavGroupId;
	label: string;
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
	{ id: 'workspace', label: 'Utama' },
	{ id: 'content', label: 'Konten & Media' },
	{ id: 'commerce', label: 'Toko Online' },
	{ id: 'system', label: 'Tampilan & Sistem' }
];

export interface AdminNavChild {
	label: string;
	href: string;
}

export interface AdminNavItem {
	slug: string;
	label: string;
	href: string;
	description: string;
	milestone: string;
	group: AdminNavGroupId;
	moduleId?: string;
	children?: AdminNavChild[];
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
	{
		slug: '',
		label: 'Overview',
		href: '/admin',
		description: 'Ringkasan status fondasi dan akses cepat modul.',
		milestone: 'Tahap 1',
		group: 'workspace'
	},
	{
		slug: 'builder',
		label: 'Page Builder',
		href: '/admin/builder',
		description: 'Atur mode halaman depan, preset tujuan situs, header, footer, dan susunan blok.',
		milestone: 'Page Builder',
		group: 'workspace',
		children: [
			{ label: 'Homepage', href: '/admin/builder' },
			{ label: 'Header (Navbar)', href: '/admin/builder?doc=global:header' },
			{ label: 'Footer', href: '/admin/builder?doc=global:footer' }
		]
	},
	{
		slug: 'content',
		label: 'Content',
		href: '/admin/content',
		description: 'Pengelolaan halaman publik dan menu navigasi.',
		milestone: 'Tahap 5',
		group: 'content',
		moduleId: 'content'
	},
	{
		slug: 'forms',
		label: 'Forms',
		href: '/admin/forms',
		description: 'Kotak masuk hasil isian formulir dinamis dari pengunjung.',
		milestone: 'Form Builder',
		group: 'content',
		moduleId: 'content'
	},
	{
		slug: 'blog',
		label: 'Posts',
		href: '/admin/blog',
		description: 'Kelola artikel, kategori, dan tag blog.',
		milestone: 'Modul Blog',
		group: 'content',
		moduleId: 'blog',
		children: [
			{ label: 'All Posts', href: '/admin/blog' },
			{ label: 'Add New', href: '/admin/blog/new' },
			{ label: 'Categories', href: '/admin/blog/taxonomies?tax=category' },
			{ label: 'Tags', href: '/admin/blog/taxonomies?tax=post_tag' },
			{ label: 'Comments', href: '/admin/blog/comments' }
		]
	},
	{
		slug: 'media',
		label: 'Media',
		href: '/admin/media',
		description: 'Perpustakaan file gambar dan dokumen.',
		milestone: 'Tahap 6',
		group: 'content',
		moduleId: 'media',
		children: [
			{ label: 'Library', href: '/admin/media' },
			{ label: 'Add New', href: '/admin/media?action=new' }
		]
	},
	{
		slug: 'products',
		label: 'Products',
		href: '/admin/products',
		description: 'Kelola katalog produk, harga, stok, dan kategori toko.',
		milestone: 'Modul Store',
		group: 'commerce',
		moduleId: 'store',
		children: [
			{ label: 'All Products', href: '/admin/products' },
			{ label: 'Add New', href: '/admin/products/new' }
		]
	},
	{
		slug: 'store',
		label: 'Store',
		href: '/admin/store/orders',
		description: 'Kelola pesanan masuk dan pengaturan toko online.',
		milestone: 'Modul Store',
		group: 'commerce',
		moduleId: 'store',
		children: [
			{ label: 'Orders', href: '/admin/store/orders' },
			{ label: 'Store Settings', href: '/admin/store/settings' }
		]
	},
	{
		slug: 'analytics',
		label: 'Analytics & Ads',
		href: '/admin/analytics',
		description: 'Google Analytics, Google Ads, AdSense, GTM, dan Meta Pixel.',
		milestone: 'Modul Analytics',
		group: 'system',
		moduleId: 'analytics'
	},
	{
		slug: 'appearance',
		label: 'Appearance',
		href: '/admin/appearance',
		description: 'Branding, warna aksen, typography, dan tema.',
		milestone: 'Tahap 3',
		group: 'system',
		moduleId: 'appearance'
	},
	{
		slug: 'modules',
		label: 'Modules',
		href: '/admin/modules',
		description: 'Daftar modul terdaftar dan status aktifnya.',
		milestone: 'Tahap 6',
		group: 'system'
	},
	{
		slug: 'users',
		label: 'Users & Access',
		href: '/admin/users',
		description: 'Pengguna, role, dan hak akses berbasis server.',
		milestone: 'Tahap 4',
		group: 'system',
		moduleId: 'users'
	},
	{
		slug: 'settings',
		label: 'Settings',
		href: '/admin/settings',
		description: 'Informasi aplikasi, SEO, bahasa, dan timezone.',
		milestone: 'Tahap 3',
		group: 'system'
	},
	{
		slug: 'system',
		label: 'System',
		href: '/admin/system',
		description: 'Informasi aplikasi, audit log, dan status sistem.',
		milestone: 'Tahap 6',
		group: 'system'
	}
];

export function findAdminNavBySlug(slug: string): AdminNavItem | undefined {
	return ADMIN_NAV_ITEMS.find((item) => item.slug === slug);
}
