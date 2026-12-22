import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getUserAccess } from '#lib/server/auth.js';
import { verifyTurnstileFormData } from '#lib/server/turnstile.js';
import type { Actions, PageServerLoad } from './$types';

const authSchema = z.object({
	email: z.string().trim().email('Format email tidak valid.'),
	password: z.string().min(6, 'Password minimal 6 karakter.')
});

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) {
		redirect(303, locals.permissions.length > 0 ? '/admin' : '/account');
	}

	return {
		configured: locals.isSupabaseConfigured
	};
};

export const actions: Actions = {
	login: async ({ request, locals }) => {
		if (!locals.supabase) {
			return fail(503, {
				error:
					'Supabase belum dikonfigurasi. Isi PUBLIC_SUPABASE_URL dan PUBLIC_SUPABASE_ANON_KEY di .env.',
				email: '',
				mode: 'login' as const
			});
		}

		const formData = await request.formData();
		const turnstile = await verifyTurnstileFormData(formData, request);
		if (!turnstile.ok) {
			return fail(400, {
				error: turnstile.error ?? 'Verifikasi keamanan gagal.',
				email: typeof formData.get('email') === 'string' ? String(formData.get('email')) : '',
				mode: 'login' as const
			});
		}

		const email = formData.get('email');
		const password = formData.get('password');

		const parsed = authSchema.safeParse({
			email: typeof email === 'string' ? email : '',
			password: typeof password === 'string' ? password : ''
		});

		if (!parsed.success) {
			const firstIssue = parsed.error.issues[0]?.message ?? 'Email atau password tidak valid.';
			return fail(400, {
				error: firstIssue,
				email: typeof email === 'string' ? email : '',
				mode: 'login' as const
			});
		}

		const { data, error } = await locals.supabase.auth.signInWithPassword(parsed.data);
		if (error) {
			return fail(401, {
				error: 'Email atau password salah.',
				email: parsed.data.email,
				mode: 'login' as const
			});
		}

		const access = data.user ? await getUserAccess(locals.supabase, data.user.id) : { permissions: [] };
		redirect(303, access.permissions.length > 0 ? '/admin' : '/account');
	},

	register: async ({ request, locals }) => {
		if (!locals.supabase) {
			return fail(503, {
				error: 'Supabase belum dikonfigurasi.',
				email: '',
				mode: 'register' as const
			});
		}

		const formData = await request.formData();
		const turnstile = await verifyTurnstileFormData(formData, request);
		if (!turnstile.ok) {
			return fail(400, {
				error: turnstile.error ?? 'Verifikasi keamanan gagal.',
				email: typeof formData.get('email') === 'string' ? String(formData.get('email')) : '',
				mode: 'register' as const
			});
		}

		const email = formData.get('email');
		const password = formData.get('password');

		const parsed = authSchema.safeParse({
			email: typeof email === 'string' ? email : '',
			password: typeof password === 'string' ? password : ''
		});

		if (!parsed.success) {
			const firstIssue = parsed.error.issues[0]?.message ?? 'Email atau password tidak valid.';
			return fail(400, {
				error: firstIssue,
				email: typeof email === 'string' ? email : '',
				mode: 'register' as const
			});
		}

		const { data, error } = await locals.supabase.auth.signUp({
			email: parsed.data.email,
			password: parsed.data.password
		});

		if (error) {
			return fail(400, {
				error: error.message || 'Gagal mendaftarkan akun.',
				email: parsed.data.email,
				mode: 'register' as const
			});
		}

		if (data.session) {
			redirect(303, '/account');
		}

		return {
			success: 'Akun berhasil dibuat. Periksa inbox email Anda jika verifikasi email diaktifkan, lalu silakan masuk.',
			email: parsed.data.email,
			mode: 'login' as const
		};
	}
};
