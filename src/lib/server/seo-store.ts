import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SEO_SETTINGS, seoSettingsSchema, type SeoSettings } from '#lib/schemas/seo.js';
import { getBuilderDocument, saveBuilderDocument } from '#lib/server/builder-store.js';

const SEO_DOC_ID = 'global:seo';

export async function getSeoSettings(supabase?: SupabaseClient | null): Promise<SeoSettings> {
	try {
		const doc = await getBuilderDocument(SEO_DOC_ID, supabase);
		const first = doc.tree[0];
		if (!first) return DEFAULT_SEO_SETTINGS;
		const parsed = seoSettingsSchema.safeParse(first.settings);
		return parsed.success ? parsed.data : DEFAULT_SEO_SETTINGS;
	} catch {
		return DEFAULT_SEO_SETTINGS;
	}
}

export async function saveSeoSettings(
	input: SeoSettings,
	supabase?: SupabaseClient | null
): Promise<SeoSettings> {
	const valid = seoSettingsSchema.parse(input);
	await saveBuilderDocument(
		{
			id: SEO_DOC_ID,
			docType: 'template',
			title: 'Global SEO Settings',
			status: 'published',
			tree: [
				{
					id: 'seo-settings',
					type: 'container',
					label: 'SEO Settings',
					hidden: false,
					settings: valid,
					styles: {},
					responsive: {},
					classes: [],
					children: []
				}
			]
		},
		supabase
	);
	return valid;
}
