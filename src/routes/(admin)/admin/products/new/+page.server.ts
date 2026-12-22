import { error, fail, redirect } from '@sveltejs/kit';
import { productInputSchema } from '#lib/schemas/store.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { createProduct, getProductById, updateProduct } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'content.manage');
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		throw error(404, 'Modul Webstore sedang dinonaktifkan.');
	}

	const editId = url.searchParams.get('edit')?.trim() ?? '';
	const product = editId ? await getProductById(editId, locals.supabase) : null;

	return { product };
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		const modules = await getModuleStateMap(locals.supabase);
		if (!modules.store) return fail(403, { error: 'Modul Webstore sedang dinonaktifkan.' });

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const rawSale = String(formData.get('salePrice') ?? '').trim();
		const parsedSaleNum = rawSale === '' ? null : Number(rawSale);

		const parsed = productInputSchema.safeParse({
			title: formData.get('title'),
			slug: formData.get('slug'),
			sku: formData.get('sku'),
			summary: formData.get('summary'),
			description: formData.get('description'),
			price: formData.get('price'),
			salePrice: parsedSaleNum !== null && parsedSaleNum > 0 ? parsedSaleNum : null,
			stock: formData.get('stock'),
			weightGrams: formData.get('weightGrams') ?? 500,
			category: formData.get('category') || 'Umum',
			imageUrl: formData.get('imageUrl') ?? '',
			productType: formData.get('productType') ?? 'physical',
			digitalUrl: formData.get('digitalUrl') ?? '',
			digitalDeliveryText: formData.get('digitalDeliveryText') ?? '',
			externalUrl: formData.get('externalUrl') ?? '',
			externalButtonLabel: formData.get('externalButtonLabel') ?? '',
			status: formData.get('status') ?? 'draft',
			featured: formData.get('featured') === 'on'
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Data produk tidak valid.' });
		}

		let savedId = id;
		try {
			if (id) {
				const updated = await updateProduct(id, parsed.data, locals.supabase);
				savedId = updated.id;
			} else {
				const created = await createProduct(parsed.data, locals.supabase);
				savedId = created.id;
			}

			await recordAuditLog(
				{
					action: id ? 'store.product.update' : 'store.product.create',
					targetType: 'store_products',
					targetId: savedId
				},
				locals
			);
		} catch (e) {
			return fail(400, { error: e instanceof Error ? e.message : 'Gagal menyimpan produk.' });
		}

		throw redirect(303, '/admin/products');
	}
};
