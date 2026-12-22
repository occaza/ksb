import { error } from '@sveltejs/kit';
import { getBuilderDocument, sanitizeBuilderTree } from '#lib/server/builder-store.js';
import { getPublishedPageBySlug } from '#lib/server/content-store.js';
import { isModuleEnabled } from '#lib/server/module-store.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const contentEnabled = await isModuleEnabled('content', locals.supabase);
	if (!contentEnabled) {
		error(404, 'Halaman tidak ditemukan.');
	}

	const pageRecord = await getPublishedPageBySlug(params.slug, locals.supabase);
	if (!pageRecord) {
		error(404, 'Halaman tidak ditemukan.');
	}

	const builderTree =
		pageRecord.editorMode === 'builder'
			? sanitizeBuilderTree(
					(await getBuilderDocument(`page:${pageRecord.slug}`, locals.supabase)).tree
				)
			: [];

	return {
		pageRecord:
			pageRecord.editorMode === 'classic'
				? { ...pageRecord, content: sanitizeBlogHtml(pageRecord.content) }
				: pageRecord,
		builderTree
	};
};
