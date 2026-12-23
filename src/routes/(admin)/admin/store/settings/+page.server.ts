import { error, fail } from '@sveltejs/kit';
import { storeSettingsSchema } from '#lib/schemas/store.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { fetchBiteshipCouriers, isBiteshipConfigured } from '#lib/server/biteship.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { getAulaaWebhookSecret, isAulaaConfigured } from '#lib/server/aulaa.js';
import { readServerEnv } from '#lib/server/env.js';
import { getStoreSettings, saveStoreSettings } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'settings.manage');
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		throw error(404, 'Modul Webstore sedang dinonaktifkan.');
	}

	const storeSettings = await getStoreSettings(locals.supabase);
	const biteshipConfigured = isBiteshipConfigured();
	let availableCouriers: Array<{ code: string; name: string; serviceCount: number }> = [];
	let courierFetchError = '';

	if (biteshipConfigured) {
		try {
			availableCouriers = await fetchBiteshipCouriers();
		} catch (e) {
			courierFetchError = e instanceof Error ? e.message : 'Gagal memuat daftar kurir Biteship.';
		}
	}

	return {
		storeSettings,
		biteshipConfigured,
		aulaaConfigured: isAulaaConfigured(),
		aulaaWebhookConfigured: Boolean(getAulaaWebhookSecret()),
		resendConfigured: Boolean(readServerEnv('RESEND_API_KEY')),
		telegramConfigured: Boolean(readServerEnv('TELEGRAM_BOT_TOKEN') && readServerEnv('TELEGRAM_CHAT_ID')),
		availableCouriers,
		courierFetchError
	};
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');
		const modules = await getModuleStateMap(locals.supabase);
		if (!modules.store) return fail(403, { error: 'Modul Webstore sedang dinonaktifkan.' });

		const formData = await request.formData();
		const rawFreeMin = String(formData.get('freeShippingMin') ?? '').trim();

		const selectedCouriers = formData
			.getAll('selectedCouriers')
			.map((v) => String(v).trim().toLowerCase())
			.filter(Boolean);
		const couriersValue =
			selectedCouriers.length > 0
				? [...new Set(selectedCouriers)].join(',')
				: String(formData.get('biteshipCouriers') ?? 'jne,jnt,sicepat,anteraja');

		const currencyCode = formData.get('currencyCode') === 'USD' ? 'USD' : 'IDR';
		const currencySymbol = currencyCode === 'USD' ? '$' : 'Rp';

		const parsed = storeSettingsSchema.safeParse({
			storeName: formData.get('storeName'),
			storeAddress: formData.get('storeAddress') ?? '',
			storeCity: formData.get('storeCity') ?? '',
			storePostalCode: formData.get('storePostalCode') ?? '',
			currencyCode,
			currencySymbol,
			flatShippingCost: formData.get('flatShippingCost'),
			freeShippingMin: rawFreeMin === '' ? null : Number(rawFreeMin),
			shippingMode: formData.get('shippingMode') ?? 'flat',
			biteshipCouriers: couriersValue,
			defaultItemWeightGrams: formData.get('defaultItemWeightGrams') ?? 500,
			whatsappNumber: formData.get('whatsappNumber') ?? '',
			bankAccountInfo: formData.get('bankAccountInfo') ?? '',
			enableBankTransfer: formData.get('enableBankTransfer') === 'on',
			enableWhatsappOrder: formData.get('enableWhatsappOrder') === 'on',
			enableCod: formData.get('enableCod') === 'on'
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Pengaturan toko tidak valid.' });
		}

		await saveStoreSettings(parsed.data, locals.supabase);
		await recordAuditLog(
			{ action: 'store.settings.update', targetType: 'builder_documents', targetId: 'global:store_settings' },
			locals
		);

		return { success: 'Pengaturan toko berhasil disimpan.' };
	}
};
