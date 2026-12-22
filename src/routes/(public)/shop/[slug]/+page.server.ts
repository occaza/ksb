import { error } from '@sveltejs/kit';
import { getProductBySlug, getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const [product, storeSettings, allProducts] = await Promise.all([
		getProductBySlug(params.slug, locals.supabase, true),
		getStoreSettings(locals.supabase),
		listProducts(locals.supabase, { publishedOnly: true, limit: 12 })
	]);

	if (!product) {
		throw error(404, 'Produk tidak ditemukan.');
	}

	const relatedProducts = allProducts
		.filter((p) => p.id !== product.id)
		.sort((a, b) => (a.category === product.category ? -1 : b.category === product.category ? 1 : 0))
		.slice(0, 4);

	return { product, storeSettings, relatedProducts };
};
