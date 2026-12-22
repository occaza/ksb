import { z } from 'zod';

export const accentPresetIds = [
	'neutral',
	'slate',
	'blue',
	'indigo',
	'emerald',
	'teal',
	'amber',
	'rose'
] as const;
export const defaultThemeModes = ['system', 'light', 'dark'] as const;
export const supportedLocales = ['id', 'en'] as const;
export const homepageModes = ['sections', 'static_page', 'blog_feed'] as const;

export const appSettingsSchema = z.object({
	siteName: z.string().trim().min(1, 'Nama situs wajib diisi.').max(80, 'Maksimal 80 karakter.'),
	siteTagline: z.string().trim().max(160, 'Maksimal 160 karakter.'),
	seoDescription: z.string().trim().max(160, 'Maksimal 160 karakter.'),
	locale: z.enum(supportedLocales),
	timezone: z.string().trim().min(1, 'Timezone wajib diisi.').max(64),
	accentPreset: z.enum(accentPresetIds),
	defaultTheme: z.enum(defaultThemeModes),
	homepageMode: z.enum(homepageModes).default('sections'),
	homepagePageSlug: z.string().trim().max(120).nullable().default(null),
	showAdminLinkInHeader: z.boolean().default(true)
});

export type AppSettings = z.infer<typeof appSettingsSchema>;
export type HomepageMode = (typeof homepageModes)[number];

export const DEFAULT_APP_SETTINGS: AppSettings = {
	siteName: 'KarsaBuilder',
	siteTagline: 'Fondasi web modular untuk proyek independen.',
	seoDescription: 'Starter template SvelteKit dengan dashboard admin dan public website.',
	locale: 'id',
	timezone: 'Asia/Jakarta',
	accentPreset: 'neutral',
	defaultTheme: 'system',
	homepageMode: 'sections',
	homepagePageSlug: null,
	showAdminLinkInHeader: true
};
