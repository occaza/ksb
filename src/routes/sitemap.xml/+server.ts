import { listBlogPosts } from '#lib/server/blog-store.js';
import { listPages } from '#lib/server/content-store.js';
import { isModuleEnabled } from '#lib/server/module-store.js';
import { getSeoSettings } from '#lib/server/seo-store.js';
import type { RequestHandler } from './$types';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export const GET: RequestHandler = async ({ locals, url }) => {
	const [seo, pages, blogEnabled] = await Promise.all([
		getSeoSettings(locals.supabase),
		listPages(locals.supabase, 200),
		isModuleEnabled('blog', locals.supabase)
	]);

	const posts = blogEnabled ? await listBlogPosts(locals.supabase, true, 500) : [];
	const baseUrl = seo.canonicalBaseUrl || url.origin;

	const entries: Array<{ loc: string; lastmod?: string; priority: string }> = [
		{ loc: `${baseUrl}/`, priority: '1.0' }
	];

	if (blogEnabled) {
		entries.push({ loc: `${baseUrl}/blog`, priority: '0.8' });
	}

	for (const p of pages) {
		if (p.status !== 'published') continue;
		entries.push({
			loc: `${baseUrl}/${p.slug}`,
			lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString() : undefined,
			priority: '0.7'
		});
	}

	for (const post of posts) {
		entries.push({
			loc: `${baseUrl}/blog/${post.slug}`,
			lastmod: (post.updatedAt || post.publishedAt)
				? new Date(post.updatedAt || post.publishedAt!).toISOString()
				: undefined,
			priority: '0.6'
		});
	}

	const xml = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...entries.map((item) => {
			const lastmodTag = item.lastmod ? `<lastmod>${escapeXml(item.lastmod)}</lastmod>` : '';
			return `  <url><loc>${escapeXml(item.loc)}</loc>${lastmodTag}<priority>${item.priority}</priority></url>`;
		}),
		'</urlset>'
	].join('\n');

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=300'
		}
	});
};
