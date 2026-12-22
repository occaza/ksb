import { existsSync } from 'node:fs';
import path from 'node:path';

let envLoaded = false;

/**
 * Ensures local `.env` variables are loaded in Node.js CLI/dev environments.
 * Safe no-op on Cloudflare Workers and other edge runtimes where `process.loadEnvFile` is absent.
 */
export function ensureServerEnvLoaded(probeKey?: string): void {
	if (envLoaded) return;
	if (probeKey && typeof process !== 'undefined' && process.env?.[probeKey]?.trim()) {
		return;
	}

	envLoaded = true;
	if (typeof process === 'undefined' || typeof process.loadEnvFile !== 'function') {
		return;
	}

	try {
		const envPath = path.resolve(process.cwd(), '.env');
		if (existsSync(envPath)) {
			process.loadEnvFile(envPath);
		}
	} catch {
		// Abaikan di edge runtime atau jika .env tidak terbaca
	}
}

export function readServerEnv(key: string): string {
	ensureServerEnvLoaded(key);
	if (typeof process === 'undefined' || !process.env) return '';
	return (process.env[key] ?? '').trim();
}
