import { json } from '@sveltejs/kit';
import { formSubmissionInputSchema } from '#lib/schemas/forms.js';
import { insertFormSubmission } from '#lib/server/form-store.js';
import { notifyFormSubmitted } from '#lib/server/notify.js';
import { verifyTurnstileToken } from '#lib/server/turnstile.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return json({ error: 'Format data formulir tidak valid.' }, { status: 400 });
	}

	const parsed = formSubmissionInputSchema.safeParse(rawBody);
	if (!parsed.success) {
		return json(
			{ error: parsed.error.issues[0]?.message ?? 'Data formulir tidak valid.' },
			{ status: 400 }
		);
	}

	const { formId, formTitle, pagePath, entries, notifyEmail, notifyTelegram, turnstileToken } =
		parsed.data;

	const turnstile = await verifyTurnstileToken(turnstileToken, request);
	if (!turnstile.ok) {
		return json({ error: turnstile.error ?? 'Verifikasi keamanan gagal.' }, { status: 400 });
	}

	const saved = await insertFormSubmission(locals.supabase, {
		formId,
		formTitle,
		pagePath,
		entries
	});

	if (!saved.ok) {
		return json({ error: `Gagal menyimpan formulir: ${saved.error ?? 'Unknown error'}` }, { status: 500 });
	}

	await notifyFormSubmitted({
		formTitle,
		pagePath,
		entries,
		notifyEmail,
		notifyTelegram
	}).catch((err) => {
		console.error('[forms/submit] gagal kirim notifikasi:', err);
	});

	return json({ ok: true });
};
