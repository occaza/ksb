import { readServerEnv } from '#lib/server/env.js';

export interface TurnstileVerifyResult {
	ok: boolean;
	error?: string;
}

export function getTurnstileSiteKey(): string {
	return readServerEnv('PUBLIC_TURNSTILE_SITE_KEY');
}

export function isTurnstileConfigured(): boolean {
	return Boolean(getTurnstileSiteKey() && readServerEnv('TURNSTILE_SECRET_KEY'));
}

/**
 * Verifies a Cloudflare Turnstile token string.
 * Returns `{ ok: true }` automatically when Turnstile env keys are not configured.
 */
export async function verifyTurnstileToken(
	tokenRaw: string,
	request?: Request
): Promise<TurnstileVerifyResult> {
	if (!isTurnstileConfigured()) {
		return { ok: true };
	}

	const secret = readServerEnv('TURNSTILE_SECRET_KEY');
	const token = String(tokenRaw ?? '').trim();
	if (!token) {
		return {
			ok: false,
			error: 'Silakan selesaikan verifikasi keamanan terlebih dahulu.'
		};
	}

	const body = new URLSearchParams({
		secret,
		response: token
	});

	const ip =
		request?.headers.get('cf-connecting-ip')?.trim() ||
		request?.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	if (ip) {
		body.set('remoteip', ip);
	}

	try {
		const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body
		});
		if (!res.ok) {
			return {
				ok: false,
				error: 'Layanan verifikasi keamanan sedang sibuk. Silakan coba lagi.'
			};
		}
		const payload = (await res.json()) as { success?: boolean };
		if (!payload.success) {
			return {
				ok: false,
				error: 'Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi.'
			};
		}
		return { ok: true };
	} catch {
		return {
			ok: false,
			error: 'Gagal menghubungi layanan verifikasi keamanan. Silakan coba lagi.'
		};
	}
}

/**
 * Verifies a Cloudflare Turnstile token from FormData.
 */
export async function verifyTurnstileFormData(
	formData: FormData,
	request?: Request
): Promise<TurnstileVerifyResult> {
	return verifyTurnstileToken(String(formData.get('cf-turnstile-response') ?? ''), request);
}
