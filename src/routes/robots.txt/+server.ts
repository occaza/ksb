import { getSeoSettings } from '#lib/server/seo-store.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const seo = await getSeoSettings(locals.supabase);
	const baseUrl = seo.canonicalBaseUrl || url.origin;

	const body = seo.customRobotsTxt
		? seo.customRobotsTxt
		: (seo.robotsIndex
				? [
						'User-agent: *',
						'Allow: /',
						'Disallow: /admin',
						'Disallow: /login',
						'',
						`Sitemap: ${baseUrl}/sitemap.xml`
					]
				: ['User-agent: *', 'Disallow: /']
			).join('\n');

	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=300'
		}
	});
};
