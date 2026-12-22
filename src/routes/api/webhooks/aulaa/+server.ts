import { json } from '@sveltejs/kit';
import { getAulaaWebhookSecret, verifyAulaaWebhookSignature } from '#lib/server/aulaa.js';
import { notifyOrderStatusUpdated } from '#lib/server/notify.js';
import { getStoreSettings, markOrderPaidByNumber } from '#lib/server/store-service.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!getAulaaWebhookSecret()) {
		return json({ error: 'Webhook secret Aulaa belum dikonfigurasi.' }, { status: 503 });
	}

	const rawBody = await request.text();
	const signature = request.headers.get('x-webhook-signature');
	const valid = await verifyAulaaWebhookSignature(rawBody, signature);
	if (!valid) {
		return json({ error: 'Signature webhook tidak valid.' }, { status: 401 });
	}

	let payload: { order_id?: unknown; status?: unknown; amount?: unknown };
	try {
		payload = JSON.parse(rawBody) as typeof payload;
	} catch {
		return json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
	}

	const orderNumber = typeof payload.order_id === 'string' ? payload.order_id.trim() : '';
	const status = typeof payload.status === 'string' ? payload.status.trim().toLowerCase() : '';
	const amount = Number(payload.amount);

	if (!orderNumber) {
		return json({ error: 'order_id tidak ditemukan.' }, { status: 400 });
	}

	if (status !== 'paid') {
		return json({ ok: true, ignored: true, status });
	}

	try {
		const result = await markOrderPaidByNumber(orderNumber, amount, locals.supabase);
		if (!result.found) {
			return json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
		}
		if (result.updated && result.order) {
			const settings = await getStoreSettings(locals.supabase);
			void notifyOrderStatusUpdated(result.order, settings);
		}
		return json({ ok: true, idempotent: !result.updated });
	} catch (e) {
		return json(
			{ error: e instanceof Error ? e.message : 'Gagal memproses webhook pembayaran.' },
			{ status: 400 }
		);
	}
};
