import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { AppSettings } from '#lib/schemas/app-settings.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface R2BucketLike {
			put(
				key: string,
				value: ArrayBuffer | ArrayBufferView | ReadableStream | Blob | string,
				options?: {
					httpMetadata?: {
						contentType?: string;
						cacheControl?: string;
					};
				}
			): Promise<unknown>;
			delete(keys: string | string[]): Promise<void>;
		}
		// interface Error {}
		interface Locals {
			supabase: SupabaseClient | null;
			isSupabaseConfigured: boolean;
			mediaBucket: R2BucketLike | null;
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
