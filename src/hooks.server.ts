import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserAccess } from '#lib/server/auth.js';
import { createSupabaseServerClient, isSupabaseConfigured } from '#lib/server/supabase.js';

export const handle: Handle = async ({ event, resolve }) => {
	const configured = isSupabaseConfigured();
	const supabase = createSupabaseServerClient(event.cookies);

	const platformEnv = (event.platform as { env?: { MEDIA_BUCKET?: App.R2BucketLike } } | undefined)
		?.env;
	const cfWorkerEnv = cfEnv as unknown as {
		MEDIA_BUCKET?: App.R2BucketLike;
		R2_PUBLIC_BASE_URL?: string;
	};
	if (cfWorkerEnv?.R2_PUBLIC_BASE_URL && typeof process !== 'undefined' && process.env && !process.env.R2_PUBLIC_BASE_URL) {
		process.env.R2_PUBLIC_BASE_URL = cfWorkerEnv.R2_PUBLIC_BASE_URL;
	}

	event.locals.isSupabaseConfigured = configured;
	event.locals.supabase = supabase;
	event.locals.mediaBucket = cfWorkerEnv?.MEDIA_BUCKET ?? platformEnv?.MEDIA_BUCKET ?? null;
	event.locals.user = null;
	event.locals.roles = [];
	event.locals.permissions = [];

	if (supabase) {
		const {
			data: { user },
			error: userError
		} = await supabase.auth.getUser();

		if (!userError && user) {
			event.locals.user = user;
			const access = await getUserAccess(supabase, user.id);
			event.locals.roles = access.roles;
			event.locals.permissions = access.permissions;
		}
	}

	if (event.url.pathname.startsWith('/admin')) {
		if (!configured) {
			if (!dev) {
				redirect(303, '/login');
			}
		} else {
			if (!event.locals.user) {
				redirect(303, '/login');
			}
			if (!event.locals.permissions.includes('admin.access')) {
				error(403, 'Anda tidak memiliki izin untuk mengakses dashboard admin.');
			}
		}
	}

	return resolve(event);
};
