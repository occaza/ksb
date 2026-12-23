import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserAccess } from '#lib/server/auth.js';
import { createSupabaseServerClient, isSupabaseConfigured } from '#lib/server/supabase.js';

let cfEnvSynced = false;

function syncCloudflareEnvToProcess(): void {
	if (cfEnvSynced || typeof process === 'undefined' || !process.env) return;
	cfEnvSynced = true;
	const raw = cfEnv as unknown as Record<string, unknown> | undefined;
	if (!raw || typeof raw !== 'object') return;
	for (const [key, val] of Object.entries(raw)) {
		if (typeof val === 'string' && val.trim() && !process.env[key]) {
			process.env[key] = val;
		}
	}
}

export const handle: Handle = async ({ event, resolve }) => {
	syncCloudflareEnvToProcess();

	const configured = isSupabaseConfigured();
	const supabase = createSupabaseServerClient(event.cookies);

	const platformEnv = (event.platform as { env?: { MEDIA_BUCKET?: App.R2BucketLike } } | undefined)
		?.env;
	const cfWorkerEnv = cfEnv as unknown as {
		MEDIA_BUCKET?: App.R2BucketLike;
	};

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
