import { formatStorePrice, type ProductType, type StoreSettings } from '#lib/schemas/store.js';

export type ShopSortMode = 'newest' | 'price_asc' | 'price_desc' | 'title_asc';

export interface ShopFilterState {
	category: string;
	search: string;
	productType: 'all' | ProductType;
	minPrice: number | null;
	maxPrice: number | null;
	promoOnly: boolean;
	featuredOnly: boolean;
	inStockOnly: boolean;
	sort: ShopSortMode;
}

export const SHOP_TYPE_LABELS: Record<ProductType, string> = {
	physical: 'Produk Fisik',
	digital: 'Produk Digital',
	service: 'Layanan / Jasa',
	affiliate: 'Produk Mitra'
};

export const SHOP_SORT_LABELS: Record<ShopSortMode, string> = {
	newest: 'Terbaru',
	price_asc: 'Harga Terendah',
	price_desc: 'Harga Tertinggi',
	title_asc: 'Nama (A - Z)'
};

export function countActiveShopFilters(filters: ShopFilterState): number {
	let count = 0;
	if (filters.category !== 'all') count++;
	if (filters.search) count++;
	if (filters.productType !== 'all') count++;
	if (filters.minPrice !== null || filters.maxPrice !== null) count++;
	if (filters.promoOnly) count++;
	if (filters.featuredOnly) count++;
	if (filters.inStockOnly) count++;
	if (filters.sort !== 'newest') count++;
	return count;
}

export function buildShopFilterUrl(
	current: ShopFilterState,
	overrides: Partial<ShopFilterState> = {},
	basePath = '/shop'
): string {
	const next = { ...current, ...overrides };
	const params = new URLSearchParams();
	if (next.search) params.set('q', next.search);
	if (next.category && next.category !== 'all') params.set('category', next.category);
	if (next.productType && next.productType !== 'all') params.set('type', next.productType);
	if (next.minPrice !== null && next.minPrice !== undefined) {
		params.set('minPrice', String(next.minPrice));
	}
	if (next.maxPrice !== null && next.maxPrice !== undefined) {
		params.set('maxPrice', String(next.maxPrice));
	}
	if (next.promoOnly) params.set('promo', '1');
	if (next.featuredOnly) params.set('featured', '1');
	if (next.inStockOnly) params.set('inStock', '1');
	if (next.sort && next.sort !== 'newest') params.set('sort', next.sort);
	const qs = params.toString();
	return qs ? `${basePath}?${qs}` : basePath;
}

export function formatShopPriceRangeLabel(
	minPrice: number | null,
	maxPrice: number | null,
	storeSettings: StoreSettings
): string {
	const minLabel = minPrice !== null ? formatStorePrice(minPrice, storeSettings) : '0';
	const maxLabel = maxPrice !== null ? formatStorePrice(maxPrice, storeSettings) : '∞';
	return `${minLabel} - ${maxLabel}`;
}
