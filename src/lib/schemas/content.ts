import { z } from 'zod';

export const pageStatusValues = ['draft', 'published'] as const;
export const pageEditorModes = ['classic', 'builder'] as const;
export const navLocationValues = ['header', 'footer'] as const;

export const pageInputSchema = z.object({
	id: z.string().optional(),
	slug: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Slug wajib diisi.')
		.max(80, 'Maksimal 80 karakter.')
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.'),
	title: z.string().trim().min(1, 'Judul wajib diisi.').max(120, 'Maksimal 120 karakter.'),
	content: z.string().trim().max(20000, 'Konten terlalu panjang.'),
	seoDescription: z.string().trim().max(160, 'Maksimal 160 karakter.'),
	status: z.enum(pageStatusValues),
	editorMode: z.enum(pageEditorModes).default('classic')
});

export const navItemInputSchema = z.object({
	location: z.enum(navLocationValues),
	label: z.string().trim().min(1, 'Label wajib diisi.').max(60, 'Maksimal 60 karakter.'),
	href: z
		.string()
		.trim()
		.min(1, 'URL wajib diisi.')
		.max(200, 'Maksimal 200 karakter.')
		.refine(
			(val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
			'URL harus diawali / atau http(s)://'
		),
	sortOrder: z.coerce.number().int().min(0).max(999).default(0),
	isVisible: z.boolean().default(true)
});

export type PageRecord = {
	id: string;
	slug: string;
	title: string;
	content: string;
	seoDescription: string;
	status: (typeof pageStatusValues)[number];
	editorMode: (typeof pageEditorModes)[number];
	updatedAt: string;
};

export type NavigationItemRecord = {
	id: string;
	location: (typeof navLocationValues)[number];
	label: string;
	href: string;
	sortOrder: number;
	isVisible: boolean;
};

export type PageInput = z.infer<typeof pageInputSchema>;
export type NavItemInput = z.infer<typeof navItemInputSchema>;
