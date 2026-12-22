import { readServerEnv } from '#lib/server/env.js';

function readBiteshipApiKey(): string {
	return readServerEnv('BITESHIP_API_KEY');
}

export interface ShippingRateOption {
	courierCode: string;
	courierName: string;
	serviceCode: string;
	serviceName: string;
	description: string;
	duration: string;
	price: number;
}

export interface BiteshipCourierSummary {
	code: string;
	name: string;
	serviceCount: number;
}

export function isBiteshipConfigured(): boolean {
	return Boolean(readBiteshipApiKey());
}

export async function fetchBiteshipCouriers(): Promise<BiteshipCourierSummary[]> {
	const apiKey = readBiteshipApiKey();
	if (!apiKey) return [];

	const res = await fetch('https://api.biteship.com/v1/couriers', {
		method: 'GET',
		headers: {
			Authorization: apiKey
		}
	});

	const payload = (await res.json().catch(() => ({}))) as {
		success?: boolean;
		error?: string;
		message?: string;
		couriers?: Array<{
			courier_name?: string;
			courier_code?: string;
		}>;
	};

	if (!res.ok || payload.success === false) {
		throw new Error(payload.error || payload.message || 'Gagal mengambil daftar kurir Biteship.');
	}

	const grouped = new Map<string, BiteshipCourierSummary>();
	for (const row of Array.isArray(payload.couriers) ? payload.couriers : []) {
		const code = String(row.courier_code ?? '').trim().toLowerCase();
		const name = String(row.courier_name ?? code).trim();
		if (!code) continue;
		const existing = grouped.get(code);
		if (existing) {
			existing.serviceCount += 1;
		} else {
			grouped.set(code, { code, name, serviceCount: 1 });
		}
	}

	return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchBiteshipRates(params: {
	originPostalCode: string;
	destinationPostalCode: string;
	couriers: string;
	totalWeightGrams: number;
	itemValue: number;
}): Promise<ShippingRateOption[]> {
	const apiKey = readBiteshipApiKey();
	if (!apiKey) {
		throw new Error('BITESHIP_API_KEY belum diatur pada server (.env).');
	}

	const originNum = Number(params.originPostalCode.replace(/\D/g, ''));
	const destNum = Number(params.destinationPostalCode.replace(/\D/g, ''));
	if (!originNum || String(originNum).length < 5) {
		throw new Error('Kode pos toko asal belum valid (harus 5 digit).');
	}
	if (!destNum || String(destNum).length < 5) {
		throw new Error('Kode pos tujuan harus 5 digit angka.');
	}

	const couriers = params.couriers
		.split(',')
		.map((c) => c.trim().toLowerCase())
		.filter(Boolean)
		.join(',');

	if (!couriers) {
		throw new Error('Daftar kurir Biteship belum dikonfigurasi.');
	}

	const res = await fetch('https://api.biteship.com/v1/rates/couriers', {
		method: 'POST',
		headers: {
			Authorization: apiKey,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			origin_postal_code: originNum,
			destination_postal_code: destNum,
			couriers,
			items: [
				{
					name: 'Pesanan Toko',
					description: 'Paket produk fisik',
					value: Math.max(1000, Math.round(params.itemValue || 10000)),
					length: 15,
					width: 15,
					height: 10,
					weight: Math.max(100, Math.round(params.totalWeightGrams || 500)),
					quantity: 1
				}
			]
		})
	});

	const payload = (await res.json().catch(() => ({}))) as {
		success?: boolean;
		error?: string;
		message?: string;
		pricing?: Array<{
			courier_code?: string;
			courier_name?: string;
			courier_service_code?: string;
			courier_service_name?: string;
			description?: string;
			duration?: string;
			price?: number;
		}>;
	};

	if (!res.ok || payload.success === false) {
		throw new Error(payload.error || payload.message || 'Gagal mengambil tarif ongkir dari Biteship.');
	}

	const pricing = Array.isArray(payload.pricing) ? payload.pricing : [];
	return pricing
		.filter((item) => typeof item.price === 'number' && Number.isFinite(item.price))
		.map((item) => ({
			courierCode: String(item.courier_code ?? ''),
			courierName: String(item.courier_name ?? item.courier_code ?? 'Kurir'),
			serviceCode: String(item.courier_service_code ?? ''),
			serviceName: String(item.courier_service_name ?? ''),
			description: String(item.description ?? ''),
			duration: String(item.duration ?? ''),
			price: Math.max(0, Math.round(Number(item.price ?? 0)))
		}))
		.sort((a, b) => a.price - b.price);
}
