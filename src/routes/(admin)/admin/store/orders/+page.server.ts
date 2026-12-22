import { error, fail } from '@sveltejs/kit';
import { orderStatusUpdateSchema } from '#lib/schemas/store.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { notifyOrderStatusUpdated } from '#lib/server/notify.js';
import { getStoreSettings, listOrders, updateOrderStatus } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		throw error(404, 'Modul Webstore sedang dinonaktifkan.');
	}

	const [orders, storeSettings] = await Promise.all([
		listOrders(locals.supabase, 150),
		getStoreSettings(locals.supabase)
	]);

	return { orders, storeSettings };
};

export const actions: Actions = {
	updateStatus: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		const modules = await getModuleStateMap(locals.supabase);
		if (!modules.store) return fail(403, { error: 'Modul Webstore sedang dinonaktifkan.' });

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const parsed = orderStatusUpdateSchema.safeParse({
			status: formData.get('status'),
			trackingNumber: formData.get('trackingNumber') ?? ''
		});

		if (!id || !parsed.success) {
			return fail(400, { error: 'Data pembaruan pesanan tidak valid.' });
		}

		try {
			const [updatedOrder, storeSettings] = await Promise.all([
				updateOrderStatus(id, parsed.data.status, parsed.data.trackingNumber, locals.supabase),
				getStoreSettings(locals.supabase)
			]);
			void notifyOrderStatusUpdated(updatedOrder, storeSettings);
			await recordAuditLog(
				{
					action: 'store.order.update',
					targetType: 'store_orders',
					targetId: id,
					metadata: { status: parsed.data.status }
				},
				locals
			);
			return { success: 'Status pesanan diperbarui.' };
		} catch (e) {
			return fail(500, { error: e instanceof Error ? e.message : 'Gagal memperbarui pesanan.' });
		}
	}
};
