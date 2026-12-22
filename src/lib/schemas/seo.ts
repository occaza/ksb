import { z } from 'zod';

const safeHttpOrEmpty = z
	.string()
	.trim()
	.max(300, 'URL maksimal 300 karakter.')
	.refine(
		(val) => val === '' || /^https?:\/\/[^/\s]+/i.test(val),
		'URL harus diawali http:// atau https://'
	)
	.transform((val) => val.replace(/\/+$/, ''));

const safeImageUrlOrEmpty = z
	.string()
	.trim()
	.max(400, 'URL gambar maksimal 400 karakter.')
	.refine(
		(val) => val === '' || val.startsWith('/') || /^https?:\/\//i.test(val),
		'URL gambar harus diawali /, http://, atau https://'
	);

export const seoSettingsSchema = z.object({
	canonicalBaseUrl: safeHttpOrEmpty.default(''),
	defaultOgImageUrl: safeImageUrlOrEmpty.default(''),
	twitterHandle: z
		.string()
		.trim()
		.max(40, 'Maksimal 40 karakter.')
		.refine(
			(val) => val === '' || /^@?[a-zA-Z0-9_]{1,30}$/.test(val),
			'Handle Twitter/X tidak valid.'
		)
		.default(''),
	robotsIndex: z.boolean().default(true),
	googleSiteVerification: z
		.string()
		.trim()
		.max(120, 'Maksimal 120 karakter.')
		.refine(
			(val) => val === '' || /^[a-zA-Z0-9_-]+$/.test(val),
			'Kode verifikasi hanya boleh huruf, angka, _ atau -.'
		)
		.default(''),
	organizationName: z.string().trim().max(100, 'Maksimal 100 karakter.').default(''),
	enableJsonLd: z.boolean().default(true),
	customRobotsTxt: z.string().trim().max(2000, 'Maksimal 2000 karakter.').default('')
});

export type SeoSettings = z.infer<typeof seoSettingsSchema>;

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
	canonicalBaseUrl: '',
	defaultOgImageUrl: '',
	twitterHandle: '',
	robotsIndex: true,
	googleSiteVerification: '',
	organizationName: '',
	enableJsonLd: true,
	customRobotsTxt: ''
};
