import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	appSettingsSchema,
	DEFAULT_APP_SETTINGS,
	type AppSettings
} from '#lib/schemas/app-settings.js';

// Fallback JSON persistence when Supabase is not configured in local dev
const SETTINGS_DIR = path.resolve(process.cwd(), '.karsabuilder');
const SETTINGS_FILE = path.join(SETTINGS_DIR, 'app-settings.json');

interface AppSettingsRow {
	site_name: string;
	site_tagline: string;
	seo_description: string;
	locale: string;
	timezone: string;
	accent_preset: string;
	default_theme: string;
	homepage_mode: string | null;
	homepage_page_slug: string | null;
	show_admin_link_in_header: boolean | null;
}

function mapRowToSettings(row: AppSettingsRow): AppSettings {
	const parsed = appSettingsSchema.safeParse({
		siteName: row.site_name,
		siteTagline: row.site_tagline,
		seoDescription: row.seo_description,
		locale: row.locale,
		timezone: row.timezone,
		accentPreset: row.accent_preset,
		defaultTheme: row.default_theme,
		homepageMode: row.homepage_mode ?? 'sections',
		homepagePageSlug: row.homepage_page_slug ?? null,
		showAdminLinkInHeader: row.show_admin_link_in_header ?? true
	});
	return parsed.success ? parsed.data : DEFAULT_APP_SETTINGS;
}

export async function getAppSettings(supabase?: SupabaseClient | null): Promise<AppSettings> {
	if (supabase) {
		const { data, error } = await supabase
			.from('app_settings')
			.select(
				'site_name, site_tagline, seo_description, locale, timezone, accent_preset, default_theme, homepage_mode, homepage_page_slug, show_admin_link_in_header'
			)
			.eq('id', 1)
			.maybeSingle<AppSettingsRow>();

		if (error) {
			throw new Error(`Gagal memuat pengaturan aplikasi: ${error.message}`);
		}
		return data ? mapRowToSettings(data) : DEFAULT_APP_SETTINGS;
	}

	try {
		const raw = await readFile(SETTINGS_FILE, 'utf-8');
		const parsed = appSettingsSchema.safeParse(JSON.parse(raw));
		return parsed.success ? parsed.data : DEFAULT_APP_SETTINGS;
	} catch {
		return DEFAULT_APP_SETTINGS;
	}
}

export async function updateAppSettings(
	patch: Partial<AppSettings>,
	supabase?: SupabaseClient | null
): Promise<AppSettings> {
	const current = await getAppSettings(supabase);
	const next = appSettingsSchema.parse({ ...current, ...patch });

	if (supabase) {
		const { error } = await supabase.from('app_settings').upsert({
			id: 1,
			site_name: next.siteName,
			site_tagline: next.siteTagline,
			seo_description: next.seoDescription,
			locale: next.locale,
			timezone: next.timezone,
			accent_preset: next.accentPreset,
			default_theme: next.defaultTheme,
			homepage_mode: next.homepageMode,
			homepage_page_slug: next.homepagePageSlug,
			show_admin_link_in_header: next.showAdminLinkInHeader,
			updated_at: new Date().toISOString()
		});

		if (error) {
			throw new Error(error.message);
		}
		return next;
	}

	await mkdir(SETTINGS_DIR, { recursive: true });
	await writeFile(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
	return next;
}
