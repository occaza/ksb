import type { SupabaseClient } from '@supabase/supabase-js';
import { getBuilderDocument, saveBuilderDocument } from '#lib/server/builder-store.js';
import {
	DEFAULT_THEME_TOKENS,
	themeTokensSchema,
	type ThemeTokens
} from '#lib/themes/design-tokens.js';

const THEME_DOC_ID = 'global:theme';

export async function getThemeTokens(supabase?: SupabaseClient | null): Promise<ThemeTokens> {
	try {
		const doc = await getBuilderDocument(THEME_DOC_ID, supabase);
		const first = doc.tree[0];
		if (!first) return DEFAULT_THEME_TOKENS;
		const parsed = themeTokensSchema.safeParse(first.settings);
		return parsed.success ? parsed.data : DEFAULT_THEME_TOKENS;
	} catch {
		return DEFAULT_THEME_TOKENS;
	}
}

export async function saveThemeTokens(
	input: ThemeTokens,
	supabase?: SupabaseClient | null
): Promise<ThemeTokens> {
	const valid = themeTokensSchema.parse(input);
	await saveBuilderDocument(
		{
			id: THEME_DOC_ID,
			docType: 'template',
			title: 'Global Theme Tokens',
			status: 'published',
			tree: [
				{
					id: 'theme-tokens',
					type: 'container',
					label: 'Theme Tokens',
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
