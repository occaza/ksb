import { fail } from '@sveltejs/kit';
import { appSettingsSchema } from '#lib/schemas/app-settings.js';
import { seoSettingsSchema } from '#lib/schemas/seo.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getSeoSettings, saveSeoSettings } from '#lib/server/seo-store.js';
import { getAppSettings, updateAppSettings } from '#lib/server/settings-store.js';
import type { Actions, PageServerLoad } from './$types';

const generalSettingsSchema = appSettingsSchema.pick({
	siteName: true,
	siteTagline: true,
	seoDescription: true,
	locale: true,
	timezone: true
});

export const load: PageServerLoad = async ({ locals }) => {
	const [settings, seo] = await Promise.all([
		getAppSettings(locals.supabase),
		getSeoSettings(locals.supabase)
	]);
	return { settings, seo };
};

const getText = (value: FormDataEntryValue | null, fallback = '') =>
	typeof value === 'string' ? value : fallback;

export const actions: Actions = {
	default: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');

		const formData = await request.formData();
		const raw = {
			siteName: getText(formData.get('siteName')),
			siteTagline: getText(formData.get('siteTagline')),
			seoDescription: getText(formData.get('seoDescription')),
			locale: getText(formData.get('locale'), 'id'),
			timezone: getText(formData.get('timezone'), 'Asia/Jakarta')
		};
		const rawSeo = {
			canonicalBaseUrl: getText(formData.get('canonicalBaseUrl')),
			defaultOgImageUrl: getText(formData.get('defaultOgImageUrl')),
			twitterHandle: getText(formData.get('twitterHandle')),
			robotsIndex: formData.get('robotsIndex') === 'on',
			googleSiteVerification: getText(formData.get('googleSiteVerification')),
			organizationName: getText(formData.get('organizationName')),
			enableJsonLd: formData.get('enableJsonLd') === 'on',
			customRobotsTxt: getText(formData.get('customRobotsTxt'))
		};

		const parsed = generalSettingsSchema.safeParse(raw);
		const parsedSeo = seoSettingsSchema.safeParse(rawSeo);
		if (!parsed.success || !parsedSeo.success) {
			return fail(400, {
				errors: parsed.success ? {} : parsed.error.flatten().fieldErrors,
				seoError: parsedSeo.success ? '' : (parsedSeo.error.issues[0]?.message ?? 'Data SEO tidak valid.'),
				values: { ...raw, ...rawSeo }
			});
		}

		await Promise.all([
			updateAppSettings(parsed.data, locals.supabase),
			saveSeoSettings(parsedSeo.data, locals.supabase)
		]);
		await recordAuditLog(
			{
				action: 'settings.update',
				targetType: 'app_settings',
				targetId: parsed.data.siteName
			},
			locals
		);
		return { success: true };
	}
};
