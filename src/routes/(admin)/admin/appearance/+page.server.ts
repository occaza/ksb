import { fail } from '@sveltejs/kit';
import { appSettingsSchema } from '#lib/schemas/app-settings.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getAppSettings, updateAppSettings } from '#lib/server/settings-store.js';
import { getThemeTokens, saveThemeTokens } from '#lib/server/theme-store.js';
import { themeTokensSchema } from '#lib/themes/design-tokens.js';
import type { Actions, PageServerLoad } from './$types';

const appearanceSchema = appSettingsSchema.pick({
	accentPreset: true,
	defaultTheme: true
});

export const load: PageServerLoad = async ({ locals }) => {
	const [settings, themeTokens] = await Promise.all([
		getAppSettings(locals.supabase),
		getThemeTokens(locals.supabase)
	]);
	return { settings, themeTokens };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');

		const formData = await request.formData();
		const parsed = appearanceSchema.safeParse({
			accentPreset: formData.get('accentPreset'),
			defaultTheme: formData.get('defaultTheme')
		});
		const parsedTokens = themeTokensSchema.safeParse({
			fontPreset: formData.get('fontPreset') ?? 'sans',
			radiusPreset: formData.get('radiusPreset') ?? 'balanced',
			containerWidth: formData.get('containerWidth') ?? 'wide'
		});

		if (!parsed.success || !parsedTokens.success) {
			return fail(400, {
				error: 'Pilihan tema, aksen, atau tipografi tidak valid.'
			});
		}

		await Promise.all([
			updateAppSettings(parsed.data, locals.supabase),
			saveThemeTokens(parsedTokens.data, locals.supabase)
		]);
		await recordAuditLog(
			{
				action: 'appearance.update',
				targetType: 'app_settings',
				targetId: parsed.data.accentPreset
			},
			locals
		);
		return { success: true };
	}
};
