export interface ModuleDefinition {
	id: string;
	name: string;
	version: string;
	description: string;
	dependencies: string[];
	permissions: string[];
	canDisable: boolean;
	defaultEnabled: boolean;
}

export const MODULE_REGISTRY: ModuleDefinition[] = [
	{
		id: 'content',
		name: 'Content Management',
		version: '0.1.0',
		description: 'Halaman publik berbasis slug dan menu navigasi header/footer.',
		dependencies: [],
		permissions: ['content.manage'],
		canDisable: true,
		defaultEnabled: true
	},
	{
		id: 'blog',
		name: 'Blog & Artikel',
		version: '0.1.0',
		description: 'Daftar artikel /blog, halaman baca single post, dan editor postingan.',
		dependencies: [],
		permissions: ['content.manage'],
		canDisable: true,
		defaultEnabled: true
	},
	{
		id: 'media',
		name: 'Media Library',
		version: '0.1.0',
		description: 'Unggah dan kelola file gambar serta dokumen aplikasi.',
		dependencies: [],
		permissions: ['media.manage'],
		canDisable: true,
		defaultEnabled: true
	},
	{
		id: 'analytics',
		name: 'Analytics & Ads',
		version: '0.1.0',
		description: 'Integrasi Google Analytics 4, Google Ads, AdSense, GTM, dan Meta Pixel.',
		dependencies: [],
		permissions: ['settings.manage'],
		canDisable: true,
		defaultEnabled: false
	},
	{
		id: 'store',
		name: 'Webstore & Commerce',
		version: '0.1.0',
		description: 'Katalog produk, keranjang belanja, manajemen pesanan, dan checkout toko online.',
		dependencies: [],
		permissions: ['content.manage', 'settings.manage'],
		canDisable: true,
		defaultEnabled: false
	},
	{
		id: 'appearance',
		name: 'Appearance & Theme',
		version: '0.1.0',
		description: 'Preset warna aksen dan mode tema light/dark bawaan.',
		dependencies: [],
		permissions: ['settings.manage'],
		canDisable: false,
		defaultEnabled: true
	},
	{
		id: 'users',
		name: 'Users & Access',
		version: '0.1.0',
		description: 'Autentikasi pengguna, role, dan kontrol akses berbasis permission.',
		dependencies: [],
		permissions: ['users.manage'],
		canDisable: false,
		defaultEnabled: true
	}
];

export function findModuleDefinition(id: string): ModuleDefinition | undefined {
	return MODULE_REGISTRY.find((mod) => mod.id === id);
}
