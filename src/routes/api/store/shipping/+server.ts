import { json } from '@sveltejs/kit';
import { fetchBiteshipRates, isBiteshipConfigured } from '#lib/server/biteship.js';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { getStoreSettings, listProducts } from '#lib/server/store-service.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	const modules = await getModuleStateMap(locals.supabase);
	if (!modules.store) {
		return json({ error: 'Modul Webstore sedang nonaktif.' }, { status: 404 });
	}

	const settings = await getStoreSettings(locals.supabase);
	if (settings.shippingMode !== 'biteship') {
		return json({
			mode: 'flat',
			rates: [],
			flatShippingCost: settings.flatShippingCost
		});
	}

	if (!isBiteshipConfigured()) {
		return json(
			{ error: 'BITESHIP_API_KEY belum terpasang di server (.env).' },
			{ status: 503 }
		);
	}

	let body: {
		destinationPostalCode?: string;
		physicalQuantity?: number;
		subtotal?: number;
		items?: Array<{ productId?: string; quantity?: number }>;
	};
	try {
		body = (await request.json()) as typeof body;
	} catch {
		return json({ error: 'Payload permintaan tidak valid.' }, { status: 400 });
	}

	const destinationPostalCode = String(body.destinationPostalCode ?? '').trim();
	const physicalQty = Math.max(1, Math.min(500, Number(body.physicalQuantity ?? 1)));
	const subtotal = Math.max(0, Number(body.subtotal ?? 0));

	let totalWeightGrams = physicalQty * settings.defaultItemWeightGrams;
	if (Array.isArray(body.items) && body.items.length > 0) {
		const products = await listProducts(locals.supabase, { publishedOnly: true, limit: 200 });
		const byId = new Map(products.map((p) => [p.id, p]));
		let computed = 0;
		for (const entry of body.items) {
			const prod = entry?.productId ? byId.get(String(entry.productId)) : undefined;
			if (!prod || (prod.productType ?? 'physical') !== 'physical') continue;
			const qty = Math.max(1, Math.min(999, Math.floor(Number(entry.quantity ?? 1))));
			const itemWeight = typeof prod.weightGrams === 'number' && prod.weightGrams > 0
				? prod.weightGrams
				: settings.defaultItemWeightGrams;
			computed += itemWeight * qty;
		}
		if (computed > 0) {
			totalWeightGrams = computed;
		}
	}

	try {
		const rates = await fetchBiteshipRates({
			originPostalCode: settings.storePostalCode,
			destinationPostalCode,
			couriers: settings.biteshipCouriers,
			totalWeightGrams,
			itemValue: subtotal
		});
		return json({ mode: 'biteship', rates, totalWeightGrams });
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Gagal menghitung ongkos kirim.' },
			{ status: 400 }
		);
	}
};
