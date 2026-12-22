import { z } from 'zod';
import type { TermSummary } from '#lib/schemas/taxonomy.js';

export const blogPostStatusValues = ['draft', 'published'] as const;

export function calculateReadingTimeMinutes(html: string): number {
	const plain = html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.trim();
	if (!plain) return 1;
	const words = plain.split(/\s+/).length;
	return Math.max(1, Math.ceil(words / 200));
}

export const blogPostInputSchema = z.object({
	id: z.string().optional(),
	slug: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Slug wajib diisi.')
		.max(100, 'Maksimal 100 karakter.')
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.'),
	title: z.string().trim().min(1, 'Judul wajib diisi.').max(140, 'Maksimal 140 karakter.'),
	excerpt: z.string().trim().max(300, 'Ringkasan maksimal 300 karakter.'),
	authorName: z.string().trim().max(100, 'Nama penulis maksimal 100 karakter.').default(''),
	content: z
		.string()
		.trim()
		.min(1, 'Isi artikel wajib diisi.')
		.max(50000, 'Artikel terlalu panjang.'),
	coverImageUrl: z
		.string()
		.trim()
		.max(400, 'URL gambar terlalu panjang.')
		.refine(
			(val) =>
				val === '' ||
				val.startsWith('/') ||
				val.startsWith('https://') ||
				val.startsWith('http://'),
			'URL gambar harus diawali /, http://, atau https://'
		),
	publishedAt: z
		.string()
		.trim()
		.optional()
		.refine(
			(val) => !val || Number.isFinite(Date.parse(val)),
			'Format waktu publikasi tidak valid.'
		),
	status: z.enum(blogPostStatusValues),
	termIds: z.array(z.string().trim().min(1)).default([])
});

export type BlogPostRecord = {
	id: string;
	slug: string;
	title: string;
	excerpt: string;
	authorName: string;
	content: string;
	coverImageUrl: string;
	status: (typeof blogPostStatusValues)[number];
	publishedAt: string | null;
	updatedAt: string;
	readingTimeMinutes: number;
	terms?: TermSummary[];
};

export type BlogPostInput = z.infer<typeof blogPostInputSchema>;
