import { error } from '@sveltejs/kit';
import { getLocalMediaFile } from '#lib/server/media-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals }) => {
	await requireModuleEnabled('media', locals.supabase);

	const found = await getLocalMediaFile(params.id);
	if (!found) {
		error(404, 'File tidak ditemukan.');
	}

	return new Response(new Uint8Array(found.buffer), {
		headers: {
			'Content-Type': found.record.mimeType,
			'X-Content-Type-Options': 'nosniff',
			'Content-Security-Policy': "default-src 'none'; sandbox",
			'Cache-Control': 'private, max-age=3600'
		}
	});
};
