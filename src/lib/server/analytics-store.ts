import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	analyticsSettingsSchema,
	DEFAULT_ANALYTICS_SETTINGS,
	type AnalyticsSettings
} from '#lib/schemas/analytics.js';

const ANALYTICS_DIR = path.resolve(process.cwd(), '.karsabuilder');
const ANALYTICS_FILE = path.join(ANALYTICS_DIR, 'analytics-settings.json');

interface AnalyticsSettingsRow {
	ga_measurement_id: string;
	google_ads_id: string;
	google_adsense_client_id: string;
	gtm_container_id: string;
	meta_pixel_id: string;
	ad_slot_blog_list: string;
	ad_slot_post_top: string;
	ad_slot_post_sidebar: string;
	ad_slot_post_bottom: string;
	ad_preview_enabled: boolean;
}

function mapRow(row: AnalyticsSettingsRow): AnalyticsSettings {
	const parsed = analyticsSettingsSchema.safeParse({
		gaMeasurementId: row.ga_measurement_id,
		googleAdsId: row.google_ads_id,
		googleAdsenseClientId: row.google_adsense_client_id,
		gtmContainerId: row.gtm_container_id,
		metaPixelId: row.meta_pixel_id,
		adSlotBlogList: row.ad_slot_blog_list,
		adSlotPostTop: row.ad_slot_post_top,
		adSlotPostSidebar: row.ad_slot_post_sidebar,
		adSlotPostBottom: row.ad_slot_post_bottom,
		adPreviewEnabled: row.ad_preview_enabled
	});
	return parsed.success ? parsed.data : DEFAULT_ANALYTICS_SETTINGS;
}

export async function getAnalyticsSettings(
	supabase?: SupabaseClient | null
): Promise<AnalyticsSettings> {
	if (supabase) {
		const { data, error } = await supabase
			.from('analytics_settings')
			.select(
				'ga_measurement_id, google_ads_id, google_adsense_client_id, gtm_container_id, meta_pixel_id, ad_slot_blog_list, ad_slot_post_top, ad_slot_post_sidebar, ad_slot_post_bottom, ad_preview_enabled'
			)
			.eq('id', 1)
			.maybeSingle<AnalyticsSettingsRow>();

		if (error) {
			throw new Error(`Gagal memuat pengaturan analytics: ${error.message}`);
		}
		return data ? mapRow(data) : DEFAULT_ANALYTICS_SETTINGS;
	}

	try {
		const raw = await readFile(ANALYTICS_FILE, 'utf-8');
		const parsed = analyticsSettingsSchema.safeParse({
			...DEFAULT_ANALYTICS_SETTINGS,
			...(JSON.parse(raw) as Record<string, unknown>)
		});
		return parsed.success ? parsed.data : DEFAULT_ANALYTICS_SETTINGS;
	} catch {
		return DEFAULT_ANALYTICS_SETTINGS;
	}
}

export async function updateAnalyticsSettings(
	patch: AnalyticsSettings,
	supabase?: SupabaseClient | null
): Promise<AnalyticsSettings> {
	const next = analyticsSettingsSchema.parse(patch);

	if (supabase) {
		const { error } = await supabase.from('analytics_settings').upsert({
			id: 1,
			ga_measurement_id: next.gaMeasurementId,
			google_ads_id: next.googleAdsId,
			google_adsense_client_id: next.googleAdsenseClientId,
			gtm_container_id: next.gtmContainerId,
			meta_pixel_id: next.metaPixelId,
			ad_slot_blog_list: next.adSlotBlogList,
			ad_slot_post_top: next.adSlotPostTop,
			ad_slot_post_sidebar: next.adSlotPostSidebar,
			ad_slot_post_bottom: next.adSlotPostBottom,
			ad_preview_enabled: next.adPreviewEnabled,
			updated_at: new Date().toISOString()
		});

		if (error) {
			throw new Error(error.message);
		}
		return next;
	}

	await mkdir(ANALYTICS_DIR, { recursive: true });
	await writeFile(ANALYTICS_FILE, JSON.stringify(next, null, 2), 'utf-8');
	return next;
}
