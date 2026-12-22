import { fail } from '@sveltejs/kit';
import { analyticsSettingsSchema } from '#lib/schemas/analytics.js';
import { getAnalyticsSettings, updateAnalyticsSettings } from '#lib/server/analytics-store.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { Actions, PageServerLoad } from './$types';

const getText = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value : '');

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'settings.manage');
	await requireModuleEnabled('analytics', locals.supabase);

	return {
		analytics: await getAnalyticsSettings(locals.supabase)
	};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');
		await requireModuleEnabled('analytics', locals.supabase);

		const formData = await request.formData();
		const raw = {
			gaMeasurementId: getText(formData.get('gaMeasurementId')),
			googleAdsId: getText(formData.get('googleAdsId')),
			googleAdsenseClientId: getText(formData.get('googleAdsenseClientId')),
			gtmContainerId: getText(formData.get('gtmContainerId')),
			metaPixelId: getText(formData.get('metaPixelId')),
			adSlotBlogList: getText(formData.get('adSlotBlogList')),
			adSlotPostTop: getText(formData.get('adSlotPostTop')),
			adSlotPostSidebar: getText(formData.get('adSlotPostSidebar')),
			adSlotPostBottom: getText(formData.get('adSlotPostBottom')),
			adPreviewEnabled: formData.get('adPreviewEnabled') === 'on'
		};

		const parsed = analyticsSettingsSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Format ID tracking tidak valid.',
				values: raw
			});
		}

		try {
			await updateAnalyticsSettings(parsed.data, locals.supabase);
			await recordAuditLog(
				{
					action: 'analytics.update',
					targetType: 'analytics_settings',
					targetId: '1'
				},
				locals
			);
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan analytics.',
				values: raw
			});
		}

		return { success: 'Pengaturan Analytics & Ads berhasil disimpan.' };
	}
};
