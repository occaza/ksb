import { error } from '@sveltejs/kit';
import {
	PRODUCT_TYPES,
	getEffectiveProductPrice,
	hasActiveDiscount,
	type ProductType
} from '#lib/schemas/store.js';
import { getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { PageServerLoad } from './$types';

export type ShopSortMode = 'newest' | 'price_asc' | 'price_desc' | 'title_asc';

function parsePriceParam(raw: string | null): number | null {
	if (!raw) return null;
	const num = Number(raw.replace(/[^\d]/g, ''));
	return Number.isFinite(num) && num >= 0 && raw.trim() !== '' ? num : null;
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const category = url.searchParams.get('category')?.trim() || 'all';
	const search = url.searchParams.get('q')?.trim() || '';
	const rawType = url.searchParams.get('type')?.trim() || 'all';
	const productType: 'all' | ProductType = (PRODUCT_TYPES as readonly string[]).includes(rawType)
		? (rawType as ProductType)
		: 'all';
	const minPrice = parsePriceParam(url.searchParams.get('minPrice'));
	const maxPrice = parsePriceParam(url.searchParams.get('maxPrice'));
	const promoOnly = url.searchParams.get('promo') === '1';
	const featuredOnly = url.searchParams.get('featured') === '1';
	const inStockOnly = url.searchParams.get('inStock') === '1';
	const rawSort = url.searchParams.get('sort')?.trim() || 'newest';
	const sort: ShopSortMode =
		rawSort === 'price_asc' || rawSort === 'price_desc' || rawSort === 'title_asc'
			? rawSort
			: 'newest';

	const [allPublished, storeSettings] = await Promise.all([
		listProducts(locals.supabase, { publishedOnly: true, limit: 200 }),
		getStoreSettings(locals.supabase)
	]);

	const categoryCounts: Record<string, number> = {};
	const typeCounts: Record<ProductType, number> = {
		physical: 0,
		digital: 0,
		service: 0,
		affiliate: 0
	};

	for (const p of allPublished) {
		if (p.category) {
			categoryCounts[p.category] = (categoryCounts[p.category] ?? 0) + 1;
		}
		if (p.productType in typeCounts) {
			typeCounts[p.productType] += 1;
		}
	}

	const categories = Object.keys(categoryCounts).sort((a, b) => a.localeCompare(b, 'id'));
	const qLower = search.toLowerCase();

	let filtered = allPublished.filter((p) => {
		if (category !== 'all' && p.category !== category) return false;
		if (productType !== 'all' && p.productType !== productType) return false;
		if (qLower) {
			const hay = `${p.title} ${p.description} ${p.category}`.toLowerCase();
			if (!hay.includes(qLower)) return false;
		}
		const eff = getEffectiveProductPrice(p);
		if (minPrice !== null && eff < minPrice) return false;
		if (maxPrice !== null && eff > maxPrice) return false;
		if (promoOnly && !hasActiveDiscount(p)) return false;
		if (featuredOnly && !p.featured) return false;
		if (inStockOnly && p.productType === 'physical' && p.stock <= 0) return false;
		return true;
	});

	if (sort === 'price_asc') {
		filtered = [...filtered].sort(
			(a, b) => getEffectiveProductPrice(a) - getEffectiveProductPrice(b)
		);
	} else if (sort === 'price_desc') {
		filtered = [...filtered].sort(
			(a, b) => getEffectiveProductPrice(b) - getEffectiveProductPrice(a)
		);
	} else if (sort === 'title_asc') {
		filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'id'));
	}

	return {
		products: filtered,
		totalPublished: allPublished.length,
		categories,
		categoryCounts,
		typeCounts,
		filters: {
			category,
			search,
			productType,
			minPrice,
			maxPrice,
			promoOnly,
			featuredOnly,
			inStockOnly,
			sort
		},
		storeSettings
	};
};
