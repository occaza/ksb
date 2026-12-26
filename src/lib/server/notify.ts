import { readServerEnv } from '#lib/server/env.js';
import {
	formatStorePrice,
	isDigitalDeliveryUnlocked,
	type OrderRecord,
	type StoreSettings
} from '#lib/schemas/store.js';

function readEnv(key: string): string {
	return readServerEnv(key);
}

function escapeHtml(raw: string): string {
	return raw
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function getBaseUrl(): string {
	return (readEnv('PUBLIC_APP_URL') || 'http://localhost:5173').replace(/\/$/, '');
}

async function sendResendEmail(params: {
	to: string;
	subject: string;
	html: string;
}): Promise<boolean> {
	const apiKey = readEnv('RESEND_API_KEY');
	const from = readEnv('NOTIFICATION_FROM_EMAIL') || 'onboarding@resend.dev';
	if (!apiKey || !params.to) return false;

	try {
		const res = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				from,
				to: [params.to],
				subject: params.subject,
				html: params.html
			})
		});
		return res.ok;
	} catch {
		return false;
	}
}

async function sendTelegramMessage(text: string): Promise<boolean> {
	const token = readEnv('TELEGRAM_BOT_TOKEN');
	const chatId = readEnv('TELEGRAM_CHAT_ID');
	if (!token || !chatId) return false;

	try {
		const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				chat_id: chatId,
				text,
				disable_web_page_preview: true
			})
		});
		return res.ok;
	} catch {
		return false;
	}
}

const STATUS_LABELS: Record<string, string> = {
	pending: 'Menunggu Pembayaran',
	paid: 'Sudah Dibayar',
	processing: 'Sedang Diproses',
	shipped: 'Sedang Dikirim',
	completed: 'Selesai',
	cancelled: 'Dibatalkan'
};

export async function notifyOrderCreated(order: OrderRecord, settings: StoreSettings): Promise<void> {
	const baseUrl = getBaseUrl();
	const trackUrl = `${baseUrl}/shop/order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;
	const totalFormatted = formatStorePrice(order.total, settings);
	const itemRowsHtml = order.items
		.map(
			(it) =>
				`<li>${escapeHtml(it.title)} (${it.quantity}×) — ${escapeHtml(formatStorePrice(it.price * it.quantity, settings))}</li>`
		)
		.join('');

	const hasDigital = order.items.some((it) => it.productType === 'digital');
	const paymentNote =
		order.paymentMethod === 'aulaa'
			? `<p>Silakan selesaikan pembayaran online (QRIS, Virtual Account, atau E-Wallet) melalui tautan pembayaran Aulaa.</p>`
			: order.paymentMethod === 'bank_transfer'
				? `<p><strong>Instruksi Transfer:</strong><br/>${escapeHtml(settings.bankAccountInfo || 'Hubungi admin untuk info rekening.')}</p>`
				: order.paymentMethod === 'whatsapp'
					? `<p>Silakan lanjutkan konfirmasi pembayaran melalui WhatsApp toko kami.</p>`
					: `<p>Pesanan akan dibayar tunai saat paket tiba (COD).</p>`;

	const customerHtml = `
		<div style="font-family: sans-serif; line-height: 1.6; color: #111;">
			<h2>Terima kasih atas pesanan Anda di ${escapeHtml(settings.storeName)}</h2>
			<p>Nomor Pesanan: <strong>${escapeHtml(order.orderNumber)}</strong></p>
			<p>Status: <strong>${escapeHtml(STATUS_LABELS[order.status] ?? order.status)}</strong></p>
			<ul>${itemRowsHtml}</ul>
			<p>Total Tagihan: <strong>${escapeHtml(totalFormatted)}</strong></p>
			${paymentNote}
			${hasDigital ? '<p><em>Catatan: Akses produk digital akan otomatis terbuka setelah pembayaran Anda dikonfirmasi admin.</em></p>' : ''}
			<p><a href="${escapeHtml(trackUrl)}">Cek Status &amp; Akses Pesanan</a></p>
		</div>
	`;

	const ownerEmail = readEnv('OWNER_NOTIFICATION_EMAIL');
	const adminOrdersUrl = `${baseUrl}/admin/store/orders`;
	const ownerHtml = `
		<div style="font-family: sans-serif; line-height: 1.6; color: #111;">
			<h2>Pesanan Baru: ${escapeHtml(order.orderNumber)}</h2>
			<p>Pelanggan: <strong>${escapeHtml(order.customerName)}</strong> (${escapeHtml(order.customerEmail)} / ${escapeHtml(order.customerPhone)})</p>
			<ul>${itemRowsHtml}</ul>
			<p>Total: <strong>${escapeHtml(totalFormatted)}</strong> (${escapeHtml(order.paymentMethod)})</p>
			<p><a href="${escapeHtml(adminOrdersUrl)}">Kelola Pesanan di Admin</a></p>
		</div>
	`;

	const tgLines = [
		`Pesanan Baru: ${order.orderNumber}`,
		`Toko: ${settings.storeName}`,
		`Pembeli: ${order.customerName} (${order.customerPhone})`,
		`Total: ${totalFormatted} (${order.paymentMethod})`,
		`Item: ${order.items.map((it) => `${it.title} x${it.quantity}`).join(', ')}`,
		`Kelola: ${adminOrdersUrl}`
	].join('\n');

	await Promise.allSettled([
		sendResendEmail({
			to: order.customerEmail,
			subject: `[${settings.storeName}] Konfirmasi Pesanan ${order.orderNumber}`,
			html: customerHtml
		}),
		ownerEmail
			? sendResendEmail({
					to: ownerEmail,
					subject: `[Order Baru] ${order.orderNumber} — ${totalFormatted}`,
					html: ownerHtml
				})
			: Promise.resolve(false),
		sendTelegramMessage(tgLines)
	]);
}

export async function notifyOrderStatusUpdated(
	order: OrderRecord,
	settings: StoreSettings
): Promise<void> {
	const baseUrl = getBaseUrl();
	const trackUrl = `${baseUrl}/shop/order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;
	const statusLabel = STATUS_LABELS[order.status] ?? order.status;
	const digitalUnlocked =
		isDigitalDeliveryUnlocked(order.status) &&
		order.items.some((it) => it.productType === 'digital');

	const html = `
		<div style="font-family: sans-serif; line-height: 1.6; color: #111;">
			<h2>Pembaruan Pesanan ${escapeHtml(order.orderNumber)}</h2>
			<p>Status pesanan Anda di <strong>${escapeHtml(settings.storeName)}</strong> kini: <strong>${escapeHtml(statusLabel)}</strong>.</p>
			${order.trackingNumber ? `<p>Nomor Resi Pengiriman: <strong>${escapeHtml(order.trackingNumber)}</strong></p>` : ''}
			${digitalUnlocked ? '<p>Akses produk digital Anda sudah dibuka dan siap diunduh melalui halaman pesanan.</p>' : ''}
			<p><a href="${escapeHtml(trackUrl)}">Lihat Detail &amp; Akses Pesanan</a></p>
		</div>
	`;

	await sendResendEmail({
		to: order.customerEmail,
		subject: `[${settings.storeName}] Status Pesanan ${order.orderNumber}: ${statusLabel}`,
		html
	});
}

export async function notifyFormSubmitted(params: {
	formTitle: string;
	pagePath: string;
	entries: Array<{ label: string; value: string }>;
	notifyEmail?: boolean;
	notifyTelegram?: boolean;
}): Promise<void> {
	const ownerEmail = (env.OWNER_NOTIFICATION_EMAIL ?? '').trim();
	const baseUrl = getBaseUrl();
	const inboxUrl = `${baseUrl}/admin/forms`;

	const rowsHtml = params.entries
		.map(
			(e) =>
				`<tr><td style="padding:6px 10px;border:1px solid #e5e7eb;font-weight:600;vertical-align:top;">${escapeHtml(e.label)}</td><td style="padding:6px 10px;border:1px solid #e5e7eb;">${escapeHtml(e.value || '-')}</td></tr>`
		)
		.join('');

	const emailHtml = `
		<div style="font-family: sans-serif; line-height: 1.6; color: #111;">
			<h2>Isian Formulir Baru: ${escapeHtml(params.formTitle)}</h2>
			<p style="color:#555;font-size:13px;">Halaman: <code>${escapeHtml(params.pagePath)}</code></p>
			<table style="border-collapse:collapse;width:100%;max-width:600px;font-size:14px;">
				<tbody>${rowsHtml}</tbody>
			</table>
			<p style="margin-top:16px;"><a href="${escapeHtml(inboxUrl)}">Buka Kotak Masuk Formulir di Admin</a></p>
		</div>
	`;

	const tgLines = [
		`<b>[Form Baru] ${escapeHtml(params.formTitle)}</b>`,
		`Halaman: <code>${escapeHtml(params.pagePath)}</code>`,
		'',
		...params.entries.map((e) => `• <b>${escapeHtml(e.label)}:</b> ${escapeHtml(e.value || '-')}`),
		'',
		`Admin: ${escapeHtml(inboxUrl)}`
	].join('\n');

	await Promise.all([
		params.notifyEmail !== false && ownerEmail
			? sendResendEmail({
					to: ownerEmail,
					subject: `[Form Masuk] ${params.formTitle}`,
					html: emailHtml
				})
			: Promise.resolve(false),
		params.notifyTelegram !== false ? sendTelegramMessage(tgLines) : Promise.resolve(false)
	]);
}
