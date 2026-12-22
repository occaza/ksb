import { error } from '@sveltejs/kit';
import { getEffectiveProductPrice } from '#lib/schemas/store.js';
import { getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const [storeSettings, products] = await Promise.all([
		getStoreSettings(locals.supabase),
		listProducts(locals.supabase, { publishedOnly: true, limit: 200 })
	]);

	return {
		storeSettings,
		liveProducts: products.map((p) => ({
			id: p.id,
			title: p.title,
			slug: p.slug,
			price: getEffectiveProductPrice(p),
			imageUrl: p.imageUrl,
			productType: p.productType
		}))
	};
};
