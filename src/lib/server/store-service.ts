import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	DEFAULT_STORE_SETTINGS,
	getEffectiveProductPrice,
	isDigitalDeliveryUnlocked,
	storeSettingsSchema,
	type CheckoutInput,
	type OrderItem,
	type OrderRecord,
	type ProductInput,
	type ProductRecord,
	type StoreSettings
} from '#lib/schemas/store.js';
import { fetchBiteshipRates, isBiteshipConfigured } from '#lib/server/biteship.js';
import { isAulaaConfigured } from '#lib/server/aulaa.js';
import { getBuilderDocument, saveBuilderDocument } from '#lib/server/builder-store.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';
import { createSupabaseAdminClient } from '#lib/server/supabase.js';

const STATE_DIR = path.resolve(process.cwd(), '.karsabuilder');
const PRODUCTS_FILE = path.join(STATE_DIR, 'store-products.json');
const ORDERS_FILE = path.join(STATE_DIR, 'store-orders.json');
const STORE_SETTINGS_DOC_ID = 'global:store_settings';

interface SupabaseProductRow {
	id: string;
	title: string;
	slug: string;
	sku: string;
	summary: string;
	description: string;
	price: number;
	sale_price: number | null;
	stock: number;
	weight_grams?: number;
	category: string;
	image_url: string;
	product_type: ProductRecord['productType'];
	digital_url: string;
	digital_delivery_text: string;
	external_url: string;
	external_button_label: string;
	status: 'draft' | 'published';
	featured: boolean;
	created_at: string;
	updated_at: string;
}

interface SupabaseOrderRow {
	id: string;
	order_number: string;
	customer_name: string;
	customer_email: string;
	customer_phone: string;
	shipping_address: string;
	notes: string;
	items: OrderItem[];
	subtotal: number;
	shipping_cost: number;
	total: number;
	payment_method: OrderRecord['paymentMethod'];
	status: OrderRecord['status'];
	tracking_number: string;
	created_at: string;
	updated_at: string;
}

function mapProductRow(row: SupabaseProductRow): ProductRecord {
	return {
		id: row.id,
		title: row.title,
		slug: row.slug,
		sku: row.sku ?? '',
		summary: row.summary ?? '',
		description: row.description ?? '',
		price: row.price,
		salePrice: row.sale_price,
		stock: row.stock,
		weightGrams: typeof row.weight_grams === 'number' && row.weight_grams > 0 ? row.weight_grams : 500,
		category: row.category || 'Umum',
		imageUrl: row.image_url ?? '',
		productType: row.product_type ?? 'physical',
		digitalUrl: row.digital_url ?? '',
		digitalDeliveryText: row.digital_delivery_text ?? '',
		externalUrl: row.external_url ?? '',
		externalButtonLabel: row.external_button_label ?? '',
		status: row.status,
		featured: Boolean(row.featured),
		createdAt: row.created_at,
		updatedAt: row.updated_at
	};
}

function mapOrderRow(row: SupabaseOrderRow): OrderRecord {
	return {
		id: row.id,
		orderNumber: row.order_number,
		customerName: row.customer_name,
		customerEmail: row.customer_email,
		customerPhone: row.customer_phone,
		shippingAddress: row.shipping_address,
		notes: row.notes ?? '',
		items: Array.isArray(row.items) ? row.items : [],
		subtotal: row.subtotal,
		shippingCost: row.shipping_cost,
		total: row.total,
		paymentMethod: row.payment_method,
		status: row.status,
		trackingNumber: row.tracking_number ?? '',
		createdAt: row.created_at,
		updatedAt: row.updated_at
	};
}

async function readLocalJson<T>(filePath: string): Promise<T[]> {
	try {
		const raw = await readFile(filePath, 'utf-8');
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as T[]) : [];
	} catch {
		return [];
	}
}

async function writeLocalJson<T>(filePath: string, data: T[]): Promise<void> {
	await mkdir(STATE_DIR, { recursive: true });
	await writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getStoreSettings(supabase?: SupabaseClient | null): Promise<StoreSettings> {
	const doc = await getBuilderDocument(STORE_SETTINGS_DOC_ID, supabase);
	const raw = doc.tree[0]?.settings;
	if (!raw) return { ...DEFAULT_STORE_SETTINGS };
	const parsed = storeSettingsSchema.safeParse(raw);
	return parsed.success ? parsed.data : { ...DEFAULT_STORE_SETTINGS };
}

export async function saveStoreSettings(
	settings: StoreSettings,
	supabase?: SupabaseClient | null
): Promise<StoreSettings> {
	const validated = storeSettingsSchema.parse(settings);
	await saveBuilderDocument(
		{
			id: STORE_SETTINGS_DOC_ID,
			docType: 'template',
			title: 'Global Store Settings',
			status: 'published',
			tree: [
				{
					id: 'store-settings-root',
					type: 'container',
					label: 'Store Settings',
					settings: validated as unknown as Record<string, unknown>,
					styles: {},
					responsive: {},
					classes: [],
					children: []
				}
			]
		},
		supabase
	);
	return validated;
}

export async function listProducts(
	supabase?: SupabaseClient | null,
	options: { publishedOnly?: boolean; category?: string; search?: string; limit?: number } = {}
): Promise<ProductRecord[]> {
	const limit = options.limit ?? 100;
	let products: ProductRecord[];

	if (supabase) {
		let query = supabase
			.from('store_products')
			.select('*')
			.order('created_at', { ascending: false })
			.limit(limit);

		if (options.publishedOnly) {
			query = query.eq('status', 'published');
		}
		if (options.category && options.category !== 'all') {
			query = query.eq('category', options.category);
		}
		const { data, error } = await query.returns<SupabaseProductRow[]>();
		if (error) {
			throw new Error(`Gagal memuat produk: ${error.message}`);
		}
		products = (data ?? []).map(mapProductRow);
	} else {
		products = (await readLocalJson<ProductRecord>(PRODUCTS_FILE)).sort((a, b) =>
			b.createdAt.localeCompare(a.createdAt)
		);
		if (options.publishedOnly) {
			products = products.filter((p) => p.status === 'published');
		}
		if (options.category && options.category !== 'all') {
			products = products.filter((p) => p.category.toLowerCase() === options.category?.toLowerCase());
		}
		products = products.slice(0, limit);
	}

	if (options.search?.trim()) {
		const q = options.search.trim().toLowerCase();
		products = products.filter(
			(p) =>
				p.title.toLowerCase().includes(q) ||
				p.sku.toLowerCase().includes(q) ||
				p.category.toLowerCase().includes(q)
		);
	}
	return products;
}

export async function getProductById(
	id: string,
	supabase?: SupabaseClient | null
): Promise<ProductRecord | null> {
	if (supabase) {
		const { data, error } = await supabase
			.from('store_products')
			.select('*')
			.eq('id', id)
			.maybeSingle<SupabaseProductRow>();
		if (error) throw new Error(`Gagal memuat produk: ${error.message}`);
		return data ? mapProductRow(data) : null;
	}
	const list = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
	return list.find((p) => p.id === id) ?? null;
}

export async function getProductBySlug(
	slug: string,
	supabase?: SupabaseClient | null,
	publishedOnly = true
): Promise<ProductRecord | null> {
	if (supabase) {
		let query = supabase.from('store_products').select('*').eq('slug', slug);
		if (publishedOnly) query = query.eq('status', 'published');
		const { data, error } = await query.maybeSingle<SupabaseProductRow>();
		if (error) throw new Error(`Gagal memuat produk: ${error.message}`);
		return data ? mapProductRow(data) : null;
	}
	const list = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
	const found = list.find((p) => p.slug === slug);
	if (!found) return null;
	if (publishedOnly && found.status !== 'published') return null;
	return found;
}

export async function createProduct(
	input: ProductInput,
	supabase?: SupabaseClient | null
): Promise<ProductRecord> {
	const safeDesc = sanitizeBlogHtml(input.description);
	const now = new Date().toISOString();

	if (supabase) {
		const { data, error } = await supabase
			.from('store_products')
			.insert({
				title: input.title,
				slug: input.slug,
				sku: input.sku,
				summary: input.summary,
				description: safeDesc,
				price: input.price,
				sale_price: input.salePrice,
				stock: input.stock,
				weight_grams: input.weightGrams,
				category: input.category || 'Umum',
				image_url: input.imageUrl,
				product_type: input.productType,
				digital_url: input.digitalUrl,
				digital_delivery_text: input.digitalDeliveryText,
				external_url: input.externalUrl,
				external_button_label: input.externalButtonLabel,
				status: input.status,
				featured: input.featured,
				created_at: now,
				updated_at: now
			})
			.select('*')
			.single<SupabaseProductRow>();
		if (error) throw new Error(`Gagal menambah produk: ${error.message}`);
		return mapProductRow(data);
	}

	const list = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
	if (list.some((p) => p.slug === input.slug)) {
		throw new Error('Slug produk sudah digunakan.');
	}
	const record: ProductRecord = {
		...input,
		description: safeDesc,
		id: `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
		createdAt: now,
		updatedAt: now
	};
	await writeLocalJson(PRODUCTS_FILE, [record, ...list]);
	return record;
}

export async function updateProduct(
	id: string,
	input: ProductInput,
	supabase?: SupabaseClient | null
): Promise<ProductRecord> {
	const safeDesc = sanitizeBlogHtml(input.description);
	const now = new Date().toISOString();

	if (supabase) {
		const { data, error } = await supabase
			.from('store_products')
			.update({
				title: input.title,
				slug: input.slug,
				sku: input.sku,
				summary: input.summary,
				description: safeDesc,
				price: input.price,
				sale_price: input.salePrice,
				stock: input.stock,
				weight_grams: input.weightGrams,
				category: input.category || 'Umum',
				image_url: input.imageUrl,
				product_type: input.productType,
				digital_url: input.digitalUrl,
				digital_delivery_text: input.digitalDeliveryText,
				external_url: input.externalUrl,
				external_button_label: input.externalButtonLabel,
				status: input.status,
				featured: input.featured,
				updated_at: now
			})
			.eq('id', id)
			.select('*')
			.single<SupabaseProductRow>();
		if (error) throw new Error(`Gagal memperbarui produk: ${error.message}`);
		return mapProductRow(data);
	}

	const list = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
	const idx = list.findIndex((p) => p.id === id);
	if (idx === -1) throw new Error('Produk tidak ditemukan.');
	if (list.some((p) => p.slug === input.slug && p.id !== id)) {
		throw new Error('Slug produk sudah digunakan.');
	}
	const updated: ProductRecord = {
		...list[idx],
		...input,
		description: safeDesc,
		updatedAt: now
	};
	list[idx] = updated;
	await writeLocalJson(PRODUCTS_FILE, list);
	return updated;
}

export async function deleteProduct(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		const { error } = await supabase.from('store_products').delete().eq('id', id);
		if (error) throw new Error(`Gagal menghapus produk: ${error.message}`);
		return;
	}
	const list = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
	await writeLocalJson(
		PRODUCTS_FILE,
		list.filter((p) => p.id !== id)
	);
}

export function sanitizeOrderForPublic(order: OrderRecord): OrderRecord {
	const unlocked = isDigitalDeliveryUnlocked(order.status);
	if (unlocked) return order;
	return {
		...order,
		items: order.items.map((it) => ({
			...it,
			digitalUrl: '',
			digitalDeliveryText: ''
		}))
	};
}

export async function findOrderForCustomer(
	orderNumber: string,
	customerEmail: string,
	supabase?: SupabaseClient | null
): Promise<OrderRecord | null> {
	const cleanNum = orderNumber.trim().toUpperCase();
	const cleanEmail = customerEmail.trim().toLowerCase();
	if (!cleanNum || !cleanEmail) return null;

	const db = supabase ? (createSupabaseAdminClient() ?? supabase) : null;
	if (db) {
		const { data, error } = await db
			.from('store_orders')
			.select('*')
			.eq('order_number', cleanNum)
			.ilike('customer_email', cleanEmail)
			.maybeSingle<SupabaseOrderRow>();
		if (error) throw new Error(`Gagal mencari pesanan: ${error.message}`);
		return data ? sanitizeOrderForPublic(mapOrderRow(data)) : null;
	}

	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	const found = list.find(
		(o) => o.orderNumber.toUpperCase() === cleanNum && o.customerEmail.toLowerCase() === cleanEmail
	);
	return found ? sanitizeOrderForPublic(found) : null;
}

export async function listOrdersByEmail(
	customerEmail: string,
	supabase?: SupabaseClient | null,
	limit = 50
): Promise<OrderRecord[]> {
	const cleanEmail = customerEmail.trim().toLowerCase();
	if (!cleanEmail) return [];

	const db = supabase ? (createSupabaseAdminClient() ?? supabase) : null;
	if (db) {
		const { data, error } = await db
			.from('store_orders')
			.select('*')
			.ilike('customer_email', cleanEmail)
			.order('created_at', { ascending: false })
			.limit(limit)
			.returns<SupabaseOrderRow[]>();
		if (error) throw new Error(`Gagal memuat riwayat pesanan: ${error.message}`);
		return (data ?? []).map((row) => sanitizeOrderForPublic(mapOrderRow(row)));
	}

	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	return list
		.filter((o) => o.customerEmail.toLowerCase() === cleanEmail)
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
		.slice(0, limit)
		.map(sanitizeOrderForPublic);
}

export async function listOrders(
	supabase?: SupabaseClient | null,
	limit = 100
): Promise<OrderRecord[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('store_orders')
			.select('*')
			.order('created_at', { ascending: false })
			.limit(limit)
			.returns<SupabaseOrderRow[]>();
		if (error) throw new Error(`Gagal memuat pesanan: ${error.message}`);
		return (data ?? []).map(mapOrderRow);
	}
	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

function generateOrderNumber(): string {
	const d = new Date();
	const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
	const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
	return `KB-${ymd}-${rand}`;
}

export async function createOrderFromCart(
	checkout: CheckoutInput,
	cartQuantities: Array<{ productId: string; quantity: number }>,
	supabase?: SupabaseClient | null
): Promise<OrderRecord> {
	if (cartQuantities.length === 0) {
		throw new Error('Keranjang belanja masih kosong.');
	}

	const [allProducts, settings] = await Promise.all([
		listProducts(supabase, { publishedOnly: true, limit: 200 }),
		getStoreSettings(supabase)
	]);

	const aggregatedQty = new Map<string, number>();
	for (const entry of cartQuantities) {
		const pid = String(entry.productId ?? '').trim();
		if (!pid) continue;
		const qty = Math.max(1, Math.min(999, Math.floor(entry.quantity)));
		aggregatedQty.set(pid, Math.min(999, (aggregatedQty.get(pid) ?? 0) + qty));
	}

	const items: OrderItem[] = [];
	const stockDeductions: Array<{ id: string; nextStock: number }> = [];
	let subtotal = 0;

	for (const [productId, qty] of aggregatedQty.entries()) {
		const product = allProducts.find((p) => p.id === productId);
		if (!product || product.productType === 'affiliate' || product.productType === 'service') continue;
		if ((product.productType ?? 'physical') === 'physical' && qty > product.stock) {
			throw new Error(`Stok "${product.title}" tersisa ${product.stock} unit.`);
		}
		const unitPrice = getEffectiveProductPrice(product);
		subtotal += unitPrice * qty;
		const itemWeight = typeof product.weightGrams === 'number' && product.weightGrams > 0
			? product.weightGrams
			: settings.defaultItemWeightGrams;
		if ((product.productType ?? 'physical') === 'physical') {
			stockDeductions.push({ id: product.id, nextStock: Math.max(0, product.stock - qty) });
		}
		items.push({
			productId: product.id,
			title: product.title,
			slug: product.slug,
			price: unitPrice,
			quantity: qty,
			imageUrl: product.imageUrl,
			productType: product.productType ?? 'physical',
			weightGrams: itemWeight,
			digitalUrl: product.digitalUrl ?? '',
			digitalDeliveryText: product.digitalDeliveryText ?? ''
		});
	}

	if (items.length === 0) {
		throw new Error('Produk di keranjang tidak ditemukan atau sudah tidak tersedia.');
	}

	const hasPhysicalItem = items.some((it) => it.productType === 'physical');
	const hasDigitalItem = items.some((it) => it.productType === 'digital');
	if (hasPhysicalItem && checkout.shippingAddress.trim().length < 8) {
		throw new Error('Alamat pengiriman wajib diisi untuk produk fisik.');
	}

	if (
		(checkout.paymentMethod === 'bank_transfer' && !settings.enableBankTransfer) ||
		(checkout.paymentMethod === 'whatsapp' && !settings.enableWhatsappOrder) ||
		(checkout.paymentMethod === 'cod' && !settings.enableCod) ||
		(checkout.paymentMethod === 'aulaa' && !isAulaaConfigured())
	) {
		throw new Error('Metode pembayaran yang dipilih tidak tersedia.');
	}
	if (checkout.paymentMethod === 'cod' && hasDigitalItem) {
		throw new Error('Bayar di Tempat (COD) tidak tersedia untuk pesanan yang berisi produk digital.');
	}

	const totalPhysicalWeightGrams = items
		.filter((it) => it.productType === 'physical')
		.reduce((acc, it) => acc + Math.max(1, it.weightGrams) * it.quantity, 0);

	const freeMin = settings.freeShippingMin;
	const isFreeShipping = typeof freeMin === 'number' && freeMin > 0 && subtotal >= freeMin;
	let shippingCost = 0;
	let orderNotes = checkout.notes;

	if (hasPhysicalItem && !isFreeShipping) {
		if (settings.shippingMode === 'biteship' && isBiteshipConfigured()) {
			const destPostal = (checkout.shippingPostalCode ?? '').trim();
			if (!/^\d{5}$/.test(destPostal)) {
				throw new Error('Kode pos tujuan (5 digit) wajib diisi untuk menghitung ongkir.');
			}
			const rates = await fetchBiteshipRates({
				originPostalCode: settings.storePostalCode,
				destinationPostalCode: destPostal,
				couriers: settings.biteshipCouriers,
				totalWeightGrams: Math.max(100, totalPhysicalWeightGrams),
				itemValue: subtotal
			});
			const matched = rates.find(
				(r) =>
					r.courierCode === (checkout.shippingCourier ?? '') &&
					r.serviceCode === (checkout.shippingService ?? '')
			);
			if (!matched) {
				throw new Error('Silakan pilih layanan kurir pengiriman yang tersedia terlebih dahulu.');
			}
			shippingCost = matched.price;
			const courierNote = `[Kurir: ${matched.courierName} - ${matched.serviceName}${matched.duration ? ` (${matched.duration})` : ''}]`;
			orderNotes = orderNotes ? `${courierNote} ${orderNotes}` : courierNote;
		} else {
			shippingCost = settings.flatShippingCost;
		}
	}

	const total = subtotal + shippingCost;
	const now = new Date().toISOString();
	const orderNumber = generateOrderNumber();

	const db = supabase ? (createSupabaseAdminClient() ?? supabase) : null;
	if (db) {
		const { data, error } = await db
			.from('store_orders')
			.insert({
				order_number: orderNumber,
				customer_name: checkout.customerName,
				customer_email: checkout.customerEmail,
				customer_phone: checkout.customerPhone,
				shipping_address: checkout.shippingAddress,
				notes: orderNotes,
				items,
				subtotal,
				shipping_cost: shippingCost,
				total,
				payment_method: checkout.paymentMethod,
				status: 'pending',
				tracking_number: '',
				created_at: now,
				updated_at: now
			})
			.select('*')
			.single<SupabaseOrderRow>();
		if (error) throw new Error(`Gagal membuat pesanan: ${error.message}`);
		for (const ded of stockDeductions) {
			await db
				.from('store_products')
				.update({ stock: ded.nextStock, updated_at: now })
				.eq('id', ded.id);
		}
		return mapOrderRow(data);
	}

	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	const record: OrderRecord = {
		id: `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
		orderNumber,
		customerName: checkout.customerName,
		customerEmail: checkout.customerEmail,
		customerPhone: checkout.customerPhone,
		shippingAddress: checkout.shippingAddress,
		notes: orderNotes,
		items,
		subtotal,
		shippingCost,
		total,
		paymentMethod: checkout.paymentMethod,
		status: 'pending',
		trackingNumber: '',
		createdAt: now,
		updatedAt: now
	};
	await writeLocalJson(ORDERS_FILE, [record, ...list]);
	if (stockDeductions.length > 0) {
		const localProducts = await readLocalJson<ProductRecord>(PRODUCTS_FILE);
		const dedMap = new Map(stockDeductions.map((d) => [d.id, d.nextStock]));
		await writeLocalJson(
			PRODUCTS_FILE,
			localProducts.map((p) => (dedMap.has(p.id) ? { ...p, stock: dedMap.get(p.id)!, updatedAt: now } : p))
		);
	}
	return record;
}

export async function updateOrderStatus(
	id: string,
	status: OrderRecord['status'],
	trackingNumber: string,
	supabase?: SupabaseClient | null
): Promise<OrderRecord> {
	const now = new Date().toISOString();
	if (supabase) {
		const { data, error } = await supabase
			.from('store_orders')
			.update({ status, tracking_number: trackingNumber, updated_at: now })
			.eq('id', id)
			.select('*')
			.single<SupabaseOrderRow>();
		if (error) throw new Error(`Gagal memperbarui pesanan: ${error.message}`);
		return mapOrderRow(data);
	}

	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	const idx = list.findIndex((o) => o.id === id);
	if (idx === -1) throw new Error('Pesanan tidak ditemukan.');
	list[idx] = { ...list[idx], status, trackingNumber, updatedAt: now };
	await writeLocalJson(ORDERS_FILE, list);
	return list[idx];
}

export async function markOrderPaidByNumber(
	orderNumber: string,
	expectedAmount: number,
	supabase?: SupabaseClient | null
): Promise<{ found: boolean; updated: boolean; order?: OrderRecord }> {
	const cleanNum = orderNumber.trim().toUpperCase();
	if (!cleanNum) return { found: false, updated: false };

	const db = createSupabaseAdminClient() ?? supabase ?? null;
	const now = new Date().toISOString();

	if (db) {
		const { data: existing, error: fetchErr } = await db
			.from('store_orders')
			.select('*')
			.eq('order_number', cleanNum)
			.maybeSingle<SupabaseOrderRow>();
		if (fetchErr) throw new Error(`Gagal memeriksa pesanan: ${fetchErr.message}`);
		if (!existing) return { found: false, updated: false };

		const mapped = mapOrderRow(existing);
		if (Number.isFinite(expectedAmount) && Math.round(mapped.total) !== Math.round(expectedAmount)) {
			throw new Error('Nominal pembayaran tidak sesuai dengan total pesanan.');
		}
		if (isDigitalDeliveryUnlocked(mapped.status)) {
			return { found: true, updated: false, order: mapped };
		}

		const { data: updatedRow, error: updateErr } = await db
			.from('store_orders')
			.update({ status: 'paid', updated_at: now })
			.eq('id', mapped.id)
			.select('*')
			.single<SupabaseOrderRow>();
		if (updateErr) throw new Error(`Gagal memperbarui status pembayaran: ${updateErr.message}`);
		return { found: true, updated: true, order: mapOrderRow(updatedRow) };
	}

	const list = await readLocalJson<OrderRecord>(ORDERS_FILE);
	const idx = list.findIndex((o) => o.orderNumber.toUpperCase() === cleanNum);
	if (idx === -1) return { found: false, updated: false };

	const existing = list[idx];
	if (Number.isFinite(expectedAmount) && Math.round(existing.total) !== Math.round(expectedAmount)) {
		throw new Error('Nominal pembayaran tidak sesuai dengan total pesanan.');
	}
	if (isDigitalDeliveryUnlocked(existing.status)) {
		return { found: true, updated: false, order: existing };
	}

	list[idx] = { ...existing, status: 'paid', updatedAt: now };
	await writeLocalJson(ORDERS_FILE, list);
	return { found: true, updated: true, order: list[idx] };
}
