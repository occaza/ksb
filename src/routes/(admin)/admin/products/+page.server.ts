import { error, fail } from '@sveltejs/kit';
import { isDigitalDeliveryUnlocked } from '#lib/schemas/store.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import {
	deleteProduct,
	getStoreSettings,
	listOrders,
	listProducts
} from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		throw error(404, 'Modul Webstore sedang dinonaktifkan.');
	}

	const [products, storeSettings, orders] = await Promise.all([
		listProducts(locals.supabase, { limit: 200 }),
		getStoreSettings(locals.supabase),
		listOrders(locals.supabase, 500)
	]);

	const salesByProduct: Record<
		string,
		{ soldCount: number; revenue: number; pendingCount: number }
	> = {};

	for (const order of orders) {
		if (order.status === 'cancelled') continue;
		const confirmed = isDigitalDeliveryUnlocked(order.status);
		for (const item of order.items) {
			const stats = (salesByProduct[item.productId] ??= {
				soldCount: 0,
				revenue: 0,
				pendingCount: 0
			});
			const qty = Math.max(0, Number(item.quantity) || 0);
			if (confirmed) {
				stats.soldCount += qty;
				stats.revenue += (Number(item.price) || 0) * qty;
			} else {
				stats.pendingCount += qty;
			}
		}
	}

	return { products, storeSettings, salesByProduct };
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		const modules = await getModuleStateMap(locals.supabase);
		if (!modules.store) return fail(403, { error: 'Modul Webstore sedang dinonaktifkan.' });

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'ID produk tidak valid.' });

		try {
			await deleteProduct(id, locals.supabase);
			await recordAuditLog(
				{ action: 'store.product.delete', targetType: 'store_products', targetId: id },
				locals
			);
			return { success: 'Produk berhasil dihapus.' };
		} catch (e) {
			return fail(500, { error: e instanceof Error ? e.message : 'Gagal menghapus produk.' });
		}
	}
};
