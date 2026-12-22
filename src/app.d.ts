import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { AppSettings } from '#lib/schemas/app-settings.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			supabase: SupabaseClient | null;
			isSupabaseConfigured: boolean;
			user: User | null;
			roles: string[];
			permissions: string[];
		}
		interface PageData {
			settings?: AppSettings;
			moduleStates?: Record<string, boolean>;
			auth?: {
				configured: boolean;
				userEmail: string | null;
				roles: string[];
				permissions: string[];
			};
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
