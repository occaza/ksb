import { json } from '@sveltejs/kit';
import { hasPermission } from '#lib/server/auth.js';
import { listMedia } from '#lib/server/media-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals }) => {
	if (!hasPermission(locals, 'media.manage') && !hasPermission(locals, 'content.manage')) {
		return json({ error: 'Anda tidak memiliki izin mengakses media.' }, { status: 403 });
	}

	await requireModuleEnabled('media', locals.supabase);
	const typeFilter = url.searchParams.get('type');
	const items = await listMedia(locals.supabase, 60);
	const filtered =
		typeFilter === 'image' ? items.filter((item) => item.mimeType.startsWith('image/')) : items;

	return json({ items: filtered });
};
