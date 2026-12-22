import { error, fail } from '@sveltejs/kit';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { deleteProduct, getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		throw error(404, 'Modul Webstore sedang dinonaktifkan.');
	}

	const [products, storeSettings] = await Promise.all([
		listProducts(locals.supabase, { limit: 200 }),
		getStoreSettings(locals.supabase)
	]);

	return { products, storeSettings };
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
