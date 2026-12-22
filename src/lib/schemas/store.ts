import { z } from 'zod';

const safeImageUrlSchema = z
	.string()
	.trim()
	.max(500)
	.refine((val) => val === '' || val.startsWith('/') || /^https?:\/\//i.test(val), {
		message: 'URL gambar harus diawali /, http://, atau https://'
	})
	.default('');

export const PRODUCT_STATUSES = ['draft', 'published'] as const;
export const PRODUCT_TYPES = ['physical', 'digital', 'affiliate', 'service'] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];
export const ORDER_STATUSES = [
	'pending',
	'paid',
	'processing',
	'shipped',
	'completed',
	'cancelled'
] as const;

export function isDigitalDeliveryUnlocked(status: (typeof ORDER_STATUSES)[number]): boolean {
	return status === 'paid' || status === 'processing' || status === 'shipped' || status === 'completed';
}
export const PAYMENT_METHODS = ['bank_transfer', 'whatsapp', 'cod', 'aulaa'] as const;

export const productInputSchema = z.object({
	title: z.string().trim().min(2, 'Nama produk minimal 2 karakter.').max(160),
	slug: z
		.string()
		.trim()
		.min(2, 'Slug minimal 2 karakter.')
		.max(120)
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.'),
	sku: z.string().trim().max(64).default(''),
	summary: z.string().trim().max(320).default(''),
	description: z.string().trim().max(20000).default(''),
	price: z.coerce.number().int().min(0, 'Harga tidak boleh negatif.').max(1_000_000_000),
	salePrice: z.union([z.coerce.number().int().min(0).max(1_000_000_000), z.null()]).default(null),
	stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
	weightGrams: z.coerce.number().int().min(1, 'Berat produk minimal 1 gram.').max(1_000_000).default(500),
	category: z.string().trim().max(80).default('Umum'),
	imageUrl: safeImageUrlSchema,
	productType: z.enum(PRODUCT_TYPES).default('physical'),
	digitalUrl: safeImageUrlSchema,
	digitalDeliveryText: z.string().trim().max(4000).default(''),
	externalUrl: safeImageUrlSchema,
	externalButtonLabel: z.string().trim().max(60).default(''),
	status: z.enum(PRODUCT_STATUSES).default('draft'),
	featured: z.boolean().default(false)
});

export const orderItemSchema = z.object({
	productId: z.string().trim().min(1),
	title: z.string().trim().min(1).max(160),
	slug: z.string().trim().min(1).max(120),
	price: z.number().int().min(0),
	quantity: z.number().int().min(1).max(999),
	imageUrl: z.string().default(''),
	productType: z.enum(PRODUCT_TYPES).default('physical'),
	weightGrams: z.number().int().min(1).default(500),
	digitalUrl: z.string().default(''),
	digitalDeliveryText: z.string().default('')
});

export const checkoutInputSchema = z.object({
	customerName: z.string().trim().min(2, 'Nama lengkap wajib diisi.').max(120),
	customerEmail: z.string().trim().email('Format email tidak valid.').max(160),
	customerPhone: z.string().trim().min(6, 'Nomor telepon/WhatsApp wajib diisi.').max(32),
	shippingAddress: z.string().trim().max(500).default(''),
	shippingPostalCode: z.string().trim().max(12).default(''),
	shippingCourier: z.string().trim().max(80).default(''),
	shippingService: z.string().trim().max(80).default(''),
	notes: z.string().trim().max(500).default(''),
	paymentMethod: z.enum(PAYMENT_METHODS).default('bank_transfer')
});

export const orderStatusUpdateSchema = z.object({
	status: z.enum(ORDER_STATUSES),
	trackingNumber: z.string().trim().max(100).default('')
});

export const storeSettingsSchema = z.object({
	storeName: z.string().trim().min(1).max(120).default('KarsaStore'),
	storeAddress: z.string().trim().max(400).default(''),
	storeCity: z.string().trim().max(120).default(''),
	storePostalCode: z.string().trim().max(20).default(''),
	currencyCode: z.enum(['IDR', 'USD']).default('IDR'),
	currencySymbol: z.string().trim().min(1).max(8).default('Rp'),
	flatShippingCost: z.coerce.number().int().min(0).max(100_000_000).default(15000),
	freeShippingMin: z.union([z.coerce.number().int().min(0).max(1_000_000_000), z.null()]).default(250000),
	shippingMode: z.enum(['flat', 'biteship']).default('flat'),
	biteshipCouriers: z.string().trim().max(200).default('jne,jnt,sicepat,anteraja'),
	defaultItemWeightGrams: z.coerce.number().int().min(10).max(100_000).default(500),
	whatsappNumber: z.string().trim().max(32).default(''),
	bankAccountInfo: z.string().trim().max(400).default('BCA 1234567890 a.n. KarsaStore'),
	enableBankTransfer: z.boolean().default(true),
	enableWhatsappOrder: z.boolean().default(true),
	enableCod: z.boolean().default(false)
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
export type StoreSettings = z.infer<typeof storeSettingsSchema>;

export const DEFAULT_STORE_SETTINGS: StoreSettings = storeSettingsSchema.parse({});

export interface ProductRecord extends ProductInput {
	id: string;
	createdAt: string;
	updatedAt: string;
}

export interface OrderRecord {
	id: string;
	orderNumber: string;
	customerName: string;
	customerEmail: string;
	customerPhone: string;
	shippingAddress: string;
	notes: string;
	items: OrderItem[];
	subtotal: number;
	shippingCost: number;
	total: number;
	paymentMethod: (typeof PAYMENT_METHODS)[number];
	status: (typeof ORDER_STATUSES)[number];
	trackingNumber: string;
	createdAt: string;
	updatedAt: string;
}

export function formatStorePrice(amount: number, settings: Pick<StoreSettings, 'currencyCode' | 'currencySymbol'> = DEFAULT_STORE_SETTINGS): string {
	const formatted = new Intl.NumberFormat(settings.currencyCode === 'IDR' ? 'id-ID' : 'en-US').format(amount);
	return `${settings.currencySymbol} ${formatted}`;
}

export function hasActiveDiscount(product: Pick<ProductInput, 'price' | 'salePrice'>): boolean {
	return typeof product.salePrice === 'number' && product.salePrice > 0 && product.salePrice < product.price;
}

export function getEffectiveProductPrice(product: Pick<ProductInput, 'price' | 'salePrice'>): number {
	if (hasActiveDiscount(product) && typeof product.salePrice === 'number') {
		return product.salePrice;
	}
	return product.price;
}
