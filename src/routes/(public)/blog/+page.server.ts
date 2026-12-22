import { error } from '@sveltejs/kit';
import { listBlogPosts } from '#lib/server/blog-store.js';
import { isModuleEnabled } from '#lib/server/module-store.js';
import { listTaxonomies, listTerms } from '#lib/server/taxonomy-store.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const enabled = await isModuleEnabled('blog', locals.supabase);
	if (!enabled) {
		error(404, 'Halaman blog tidak tersedia.');
	}

	const [posts, taxonomies, terms] = await Promise.all([
		listBlogPosts(locals.supabase, true),
		listTaxonomies(locals.supabase, 'post'),
		listTerms(locals.supabase)
	]);

	return {
		posts,
		taxonomies,
		terms,
		activeTaxonomy: url.searchParams.get('taxonomy') ?? '',
		activeTerm: url.searchParams.get('term') ?? ''
	};
};
