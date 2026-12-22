import { error } from '@sveltejs/kit';
import { getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const category = url.searchParams.get('category')?.trim() || 'all';
	const search = url.searchParams.get('q')?.trim() || '';

	const [allPublished, filteredProducts, storeSettings] = await Promise.all([
		listProducts(locals.supabase, { publishedOnly: true, limit: 200 }),
		listProducts(locals.supabase, { publishedOnly: true, category, search, limit: 100 }),
		getStoreSettings(locals.supabase)
	]);

	const categories = [...new Set(allPublished.map((p) => p.category).filter(Boolean))];

	return {
		products: filteredProducts,
		categories,
		activeCategory: category,
		searchQuery: search,
		storeSettings
	};
};
