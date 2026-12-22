import { z } from 'zod';

export const taxonomyObjectTypeValues = ['post', 'page'] as const;

export const slugRegex = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

export const taxonomyInputSchema = z.object({
	id: z.string().optional(),
	slug: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Slug taksonomi wajib diisi.')
		.max(60, 'Maksimal 60 karakter.')
		.regex(slugRegex, 'Slug hanya boleh huruf kecil, angka, tanda hubung, atau garis bawah.'),
	name: z.string().trim().min(1, 'Nama taksonomi wajib diisi.').max(80, 'Maksimal 80 karakter.'),
	description: z.string().trim().max(240, 'Maksimal 240 karakter.').default(''),
	hierarchical: z.boolean().default(false),
	objectTypes: z
		.array(z.string().trim().min(1).max(40))
		.min(1, 'Pilih minimal satu tipe konten.')
		.default(['post'])
});

export const termInputSchema = z.object({
	id: z.string().optional(),
	taxonomySlug: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Taksonomi wajib dipilih.')
		.max(60)
		.regex(slugRegex, 'Slug taksonomi tidak valid.'),
	slug: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Slug term wajib diisi.')
		.max(80, 'Maksimal 80 karakter.')
		.regex(slugRegex, 'Slug hanya boleh huruf kecil, angka, tanda hubung, atau garis bawah.'),
	name: z.string().trim().min(1, 'Nama term wajib diisi.').max(80, 'Maksimal 80 karakter.'),
	description: z.string().trim().max(240, 'Maksimal 240 karakter.').default(''),
	parentId: z.string().trim().nullable().optional().default(null),
	color: z
		.string()
		.trim()
		.max(32, 'Kode warna terlalu panjang.')
		.refine(
			(val) => val === '' || /^#[0-9a-fA-F]{3,8}$/.test(val),
			'Warna harus berupa kode hex valid (contoh: #2563eb).'
		)
		.default('')
});

export type TaxonomyInput = z.infer<typeof taxonomyInputSchema>;
export type TermInput = z.infer<typeof termInputSchema>;

export type TaxonomyRecord = {
	id: string;
	slug: string;
	name: string;
	description: string;
	hierarchical: boolean;
	objectTypes: string[];
	isSystem: boolean;
	updatedAt: string;
};

export type TermRecord = {
	id: string;
	taxonomySlug: string;
	slug: string;
	name: string;
	description: string;
	parentId: string | null;
	color: string;
	updatedAt: string;
};

export type TermSummary = {
	id: string;
	taxonomySlug: string;
	slug: string;
	name: string;
	color: string;
};

export const DEFAULT_SYSTEM_TAXONOMIES: Omit<TaxonomyRecord, 'updatedAt'>[] = [
	{
		id: 'sys-taxonomy-category',
		slug: 'category',
		name: 'Kategori',
		description: 'Pengelompokan utama artikel yang mendukung struktur hierarkis.',
		hierarchical: true,
		objectTypes: ['post'],
		isSystem: true
	},
	{
		id: 'sys-taxonomy-post-tag',
		slug: 'post_tag',
		name: 'Tag',
		description: 'Label topik lintas kategori untuk memudahkan pencarian dan filter.',
		hierarchical: false,
		objectTypes: ['post'],
		isSystem: true
	}
];
