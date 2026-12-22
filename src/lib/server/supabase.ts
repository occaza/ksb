import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Cookies } from '@sveltejs/kit';
import { ensureServerEnvLoaded } from '#lib/server/env.js';

function ensureEnvLoaded(): void {
	ensureServerEnvLoaded('PUBLIC_SUPABASE_URL');
}

function getPublicKey(): string | undefined {
	return (
		process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
		process.env.PUBLIC_SUPABASE_ANON_KEY?.trim()
	);
}

export function isSupabaseConfigured(): boolean {
	ensureEnvLoaded();
	return Boolean(process.env.PUBLIC_SUPABASE_URL?.trim() && getPublicKey());
}

export function createSupabaseServerClient(cookies: Cookies): SupabaseClient | null {
	ensureEnvLoaded();
	const url = process.env.PUBLIC_SUPABASE_URL?.trim();
	const publicKey = getPublicKey();

	if (!url || !publicKey) {
		return null;
	}

	return createServerClient(url, publicKey, {
		cookies: {
			getAll: () => cookies.getAll(),
			setAll: (cookiesToSet) => {
				for (const { name, value, options } of cookiesToSet) {
					cookies.set(name, value, { ...options, path: '/' });
				}
			}
		}
	});
}

export function createSupabaseAdminClient(): SupabaseClient | null {
	ensureEnvLoaded();
	const url = process.env.PUBLIC_SUPABASE_URL?.trim();
	const secretKey =
		process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

	if (!url || !secretKey) {
		return null;
	}

	return createClient(url, secretKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false
		}
	});
}
