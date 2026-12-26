import { listBlogPosts } from '#lib/server/blog-store.js';
import { getBuilderDocument, sanitizeBuilderTree } from '#lib/server/builder-store.js';
import { getPublishedPageBySlug } from '#lib/server/content-store.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, request, setHeaders }) => {
	const hasAuthCookie = request.headers.get('cookie')?.includes('sb-') ?? false;
	if (!hasAuthCookie) {
		setHeaders({
			'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
		});
	}

	const { settings, moduleStates } = await parent();
	const blogEnabled = moduleStates?.blog ?? true;
	const contentEnabled = moduleStates?.content ?? true;

	if (settings.homepageMode === 'static_page') {
		const rawPage =
			contentEnabled && settings.homepagePageSlug
				? await getPublishedPageBySlug(settings.homepagePageSlug, locals.supabase)
				: null;

		const staticBuilderTree =
			rawPage && rawPage.editorMode === 'builder'
				? sanitizeBuilderTree((await getBuilderDocument(`page:${rawPage.slug}`, locals.supabase)).tree)
				: [];

		return {
			homepageMode: settings.homepageMode,
			builderTree: staticBuilderTree,
			staticPage: rawPage ? { ...rawPage, content: sanitizeBlogHtml(rawPage.content) } : null,
			blogEnabled,
			recentPosts: []
		};
	}

	if (settings.homepageMode === 'blog_feed') {
		const recentPosts = blogEnabled ? await listBlogPosts(locals.supabase, true, 12) : [];
		return {
			homepageMode: settings.homepageMode,
			builderTree: [],
			staticPage: null,
			blogEnabled,
			recentPosts
		};
	}

	const builderDoc = await getBuilderDocument('homepage', locals.supabase);
	return {
		homepageMode: settings.homepageMode,
		builderTree: sanitizeBuilderTree(builderDoc.tree),
		staticPage: null,
		blogEnabled,
		recentPosts: []
	};
};
