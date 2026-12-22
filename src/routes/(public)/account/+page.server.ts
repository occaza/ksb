import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { getStoreSettings, listOrdersByEmail } from '#lib/server/store-service.js';
import type { Actions, PageServerLoad } from './$types';

const profileSchema = z.object({
	fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
	phone: z.string().trim().max(32).default(''),
	address: z.string().trim().max(500).default(''),
	postalCode: z
		.string()
		.trim()
		.max(10)
		.refine((val) => val === '' || /^\d{5}$/.test(val), 'Kode pos harus 5 digit angka.')
		.default('')
});

const passwordSchema = z
	.object({
		newPassword: z.string().min(6, 'Password baru minimal 6 karakter.').max(128),
		confirmPassword: z.string().min(6, 'Konfirmasi password wajib diisi.').max(128)
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: 'Konfirmasi password tidak cocok.',
		path: ['confirmPassword']
	});

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	const modules = await getModuleStateMap(locals.supabase);
	const isAdminUser = locals.permissions.length > 0;
	const storeSettings = modules.store ? await getStoreSettings(locals.supabase) : null;
	const orders =
		modules.store && locals.user.email
			? await listOrdersByEmail(locals.user.email, locals.supabase, 50)
			: [];

	const meta = (locals.user.user_metadata ?? {}) as Record<string, unknown>;

	return {
		userEmail: locals.user.email ?? '',
		profile: {
			fullName: typeof meta.full_name === 'string' ? meta.full_name : '',
			phone: typeof meta.phone === 'string' ? meta.phone : '',
			address: typeof meta.address === 'string' ? meta.address : '',
			postalCode: typeof meta.postal_code === 'string' ? meta.postal_code : ''
		},
		isAdminUser,
		storeEnabled: Boolean(modules.store),
		storeSettings,
		orders
	};
};

export const actions: Actions = {
	updateProfile: async ({ request, locals }) => {
		if (!locals.user || !locals.supabase) {
			return fail(401, { section: 'profile' as const, error: 'Silakan masuk terlebih dahulu.' });
		}

		const formData = await request.formData();
		const parsed = profileSchema.safeParse({
			fullName: formData.get('fullName') ?? '',
			phone: formData.get('phone') ?? '',
			address: formData.get('address') ?? '',
			postalCode: formData.get('postalCode') ?? ''
		});

		if (!parsed.success) {
			return fail(400, {
				section: 'profile' as const,
				error: parsed.error.issues[0]?.message ?? 'Data profil tidak valid.'
			});
		}

		const { error } = await locals.supabase.auth.updateUser({
			data: {
				full_name: parsed.data.fullName,
				phone: parsed.data.phone,
				address: parsed.data.address,
				postal_code: parsed.data.postalCode
			}
		});

		if (error) {
			return fail(400, {
				section: 'profile' as const,
				error: error.message || 'Gagal menyimpan profil.'
			});
		}

		return {
			section: 'profile' as const,
			success: 'Profil dan alamat pengiriman berhasil disimpan.'
		};
	},

	updatePassword: async ({ request, locals }) => {
		if (!locals.user || !locals.supabase) {
			return fail(401, { section: 'security' as const, error: 'Silakan masuk terlebih dahulu.' });
		}

		const formData = await request.formData();
		const parsed = passwordSchema.safeParse({
			newPassword: formData.get('newPassword') ?? '',
			confirmPassword: formData.get('confirmPassword') ?? ''
		});

		if (!parsed.success) {
			return fail(400, {
				section: 'security' as const,
				error: parsed.error.issues[0]?.message ?? 'Password tidak valid.'
			});
		}

		const { error } = await locals.supabase.auth.updateUser({
			password: parsed.data.newPassword
		});

		if (error) {
			return fail(400, {
				section: 'security' as const,
				error: error.message || 'Gagal memperbarui password.'
			});
		}

		return {
			section: 'security' as const,
			success: 'Password akun berhasil diperbarui.'
		};
	}
};
