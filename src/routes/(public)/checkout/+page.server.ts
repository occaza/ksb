import { error, fail } from '@sveltejs/kit';
import { checkoutInputSchema, getEffectiveProductPrice } from '#lib/schemas/store.js';
import { createAulaaPaymentLink, isAulaaConfigured } from '#lib/server/aulaa.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { notifyOrderCreated } from '#lib/server/notify.js';
import { createOrderFromCart, getStoreSettings, listProducts, sanitizeOrderForPublic } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const [storeSettings, products] = await Promise.all([
		getStoreSettings(locals.supabase),
		listProducts(locals.supabase, { publishedOnly: true, limit: 200 })
	]);

	const meta = (locals.user?.user_metadata ?? {}) as Record<string, unknown>;

	return {
		storeSettings,
		aulaaEnabled: isAulaaConfigured(),
		customerDefaults: locals.user
			? {
					name: typeof meta.full_name === 'string' ? meta.full_name : '',
					email: locals.user.email ?? '',
					phone: typeof meta.phone === 'string' ? meta.phone : '',
					address: typeof meta.address === 'string' ? meta.address : '',
					postalCode: typeof meta.postal_code === 'string' ? meta.postal_code : ''
				}
			: null,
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

export const actions: Actions = {
	placeOrder: async ({ request, locals, url }) => {
		const modules = await getModuleStateMap(locals.supabase);
		if (!modules.store) {
			return fail(404, { error: 'Toko online belum diaktifkan.' });
		}

		const formData = await request.formData();
		const { verifyTurnstileFormData } = await import('#lib/server/turnstile.js');
		const turnstile = await verifyTurnstileFormData(formData, request);
		if (!turnstile.ok) {
			return fail(400, { error: turnstile.error ?? 'Verifikasi keamanan gagal.' });
		}

		const parsed = checkoutInputSchema.safeParse({
			customerName: formData.get('customerName'),
			customerEmail: formData.get('customerEmail'),
			customerPhone: formData.get('customerPhone'),
			shippingAddress: formData.get('shippingAddress'),
			shippingPostalCode: formData.get('shippingPostalCode') ?? '',
			shippingCourier: formData.get('shippingCourier') ?? '',
			shippingService: formData.get('shippingService') ?? '',
			notes: formData.get('notes') ?? '',
			paymentMethod: formData.get('paymentMethod') ?? 'bank_transfer'
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Data checkout tidak valid.' });
		}

		let cartItems: Array<{ productId: string; quantity: number }> = [];
		try {
			const raw = JSON.parse(String(formData.get('cartPayload') ?? '[]'));
			if (Array.isArray(raw)) {
				cartItems = raw
					.filter((item) => item && typeof item.productId === 'string')
					.map((item) => ({
						productId: String(item.productId),
						quantity: Number(item.quantity) || 1
					}));
			}
		} catch {
			return fail(400, { error: 'Data keranjang tidak valid.' });
		}

		try {
			const [order, storeSettings] = await Promise.all([
				createOrderFromCart(parsed.data, cartItems, locals.supabase),
				getStoreSettings(locals.supabase)
			]);
			void notifyOrderCreated(order, storeSettings);

			if (order.paymentMethod === 'aulaa') {
				try {
					const redirectUrl = `${url.origin}/shop/order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;
					const payment = await createAulaaPaymentLink({
						orderNumber: order.orderNumber,
						amount: order.total,
						redirectUrl
					});
					return {
						success: true,
						order: sanitizeOrderForPublic(order),
						paymentLink: payment.paymentLink
					};
				} catch (payErr) {
					return {
						success: true,
						order: sanitizeOrderForPublic(order),
						paymentError:
							payErr instanceof Error
								? payErr.message
								: 'Gagal membuat tautan pembayaran Aulaa. Hubungi admin toko.'
					};
				}
			}

			return { success: true, order: sanitizeOrderForPublic(order) };
		} catch (e) {
			return fail(400, { error: e instanceof Error ? e.message : 'Gagal memproses pesanan.' });
		}
	}
};
