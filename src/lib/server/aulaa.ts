import { readServerEnv } from '#lib/server/env.js';

const AULAA_API_BASE = 'https://api.aulaa.co/v1';

export interface AulaaPaymentResult {
	id: string;
	orderId: string;
	status: string;
	amount: number;
	paymentLink: string;
}

export function isAulaaConfigured(): boolean {
	return Boolean(readServerEnv('AULAA_API_KEY'));
}

export function getAulaaWebhookSecret(): string {
	return readServerEnv('AULAA_WEBHOOK_SECRET');
}

export async function createAulaaPaymentLink(input: {
	orderNumber: string;
	amount: number;
	redirectUrl?: string;
}): Promise<AulaaPaymentResult> {
	const apiKey = readServerEnv('AULAA_API_KEY');
	if (!apiKey) {
		throw new Error('AULAA_API_KEY belum dikonfigurasi.');
	}

	const res = await fetch(`${AULAA_API_BASE}/payments`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			order_id: input.orderNumber,
			amount: Math.round(input.amount),
			...(input.redirectUrl ? { redirect_url: input.redirectUrl } : {})
		})
	});

	const payload = (await res.json().catch(() => ({}))) as {
		id?: string;
		order_id?: string;
		status?: string;
		amount?: number;
		payment_link?: string;
		message?: string;
		error?: string;
	};

	if (!res.ok || !payload.payment_link) {
		throw new Error(payload.message || payload.error || 'Gagal membuat tautan pembayaran Aulaa.');
	}

	return {
		id: String(payload.id ?? ''),
		orderId: String(payload.order_id ?? input.orderNumber),
		status: String(payload.status ?? 'pending'),
		amount: Number(payload.amount ?? input.amount),
		paymentLink: String(payload.payment_link)
	};
}

function timingSafeHexEqual(a: string, b: string): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	let mismatch = 0;
	for (let i = 0; i < a.length; i++) {
		mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return mismatch === 0;
}

export async function verifyAulaaWebhookSignature(
	rawBody: string,
	signatureHeader: string | null,
	secretOverride?: string
): Promise<boolean> {
	const secret = (secretOverride ?? getAulaaWebhookSecret()).trim();
	const provided = (signatureHeader ?? '').trim().toLowerCase().replace(/^sha256=/, '');
	if (!secret || !provided) return false;

	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
	const expected = Array.from(new Uint8Array(mac))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');

	return timingSafeHexEqual(expected, provided);
}
