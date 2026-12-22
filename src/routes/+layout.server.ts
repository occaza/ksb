import { getModuleStateMap } from '#lib/server/module-store.js';
import { getSeoSettings } from '#lib/server/seo-store.js';
import { getAppSettings } from '#lib/server/settings-store.js';
import { getThemeTokens } from '#lib/server/theme-store.js';
import { getTurnstileSiteKey, isTurnstileConfigured } from '#lib/server/turnstile.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const [settings, moduleStates, themeTokens, seoSettings] = await Promise.all([
		getAppSettings(locals.supabase),
		getModuleStateMap(locals.supabase),
		getThemeTokens(locals.supabase),
		getSeoSettings(locals.supabase)
	]);

	return {
		settings,
		moduleStates,
		themeTokens,
		seoSettings,
		turnstileSiteKey: isTurnstileConfigured() ? getTurnstileSiteKey() : '',
		auth: {
			configured: locals.isSupabaseConfigured,
			userEmail: locals.user?.email ?? null,
			roles: locals.roles,
			permissions: locals.permissions
		}
	};
};
