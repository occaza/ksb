import { error, fail } from '@sveltejs/kit';
import { commentInputSchema } from '#lib/schemas/comment.js';
import { getPublishedBlogPostBySlug, listBlogPosts } from '#lib/server/blog-store.js';
import {
	createBlogComment,
	getCommentSettings,
	listPostComments
} from '#lib/server/comment-store.js';
import { isModuleEnabled } from '#lib/server/module-store.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';
import { verifyTurnstileFormData } from '#lib/server/turnstile.js';
import { extractHeadingsAndInjectIds } from '#lib/utils/blog-headings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const enabled = await isModuleEnabled('blog', locals.supabase);
	if (!enabled) {
		error(404, 'Artikel tidak ditemukan.');
	}

	const post = await getPublishedBlogPostBySlug(params.slug, locals.supabase);
	if (!post) {
		error(404, 'Artikel tidak ditemukan.');
	}

	const sanitized = sanitizeBlogHtml(post.content);
	const { html, headings } = extractHeadingsAndInjectIds(sanitized);

	const [recentPosts, commentSettings, comments] = await Promise.all([
		listBlogPosts(locals.supabase, true, 4),
		getCommentSettings(locals.supabase),
		listPostComments(post.id, locals.supabase, true)
	]);

	const relatedPosts = recentPosts
		.filter((item) => item.id !== post.id)
		.slice(0, 2)
		.map((item) => ({
			id: item.id,
			slug: item.slug,
			title: item.title,
			excerpt: item.excerpt,
			authorName: item.authorName,
			publishedAt: item.publishedAt,
			readingTimeMinutes: item.readingTimeMinutes
		}));

	return {
		post: {
			...post,
			content: html
		},
		headings,
		relatedPosts,
		commentSettings,
		comments
	};
};

export const actions: Actions = {
	submitComment: async ({ request, locals }) => {
		const enabled = await isModuleEnabled('blog', locals.supabase);
		if (!enabled) return fail(404, { commentError: 'Modul blog tidak aktif.' });

		const settings = await getCommentSettings(locals.supabase);
		if (settings.provider !== 'native') {
			return fail(400, { commentError: 'Komentar bawaan sedang tidak aktif.' });
		}

		const formData = await request.formData();
		// Honeypot sederhana untuk bot spam
		if (String(formData.get('website') ?? '').trim() !== '') {
			return { commentSuccess: 'Terima kasih, komentar Anda telah diterima.' };
		}

		const turnstile = await verifyTurnstileFormData(formData, request);
		if (!turnstile.ok) {
			return fail(400, {
				commentError: turnstile.error ?? 'Verifikasi keamanan gagal.'
			});
		}

		const parsed = commentInputSchema.safeParse({
			postId: formData.get('postId'),
			authorName: formData.get('authorName'),
			authorEmail: formData.get('authorEmail'),
			content: formData.get('content')
		});

		if (!parsed.success) {
			return fail(400, {
				commentError: parsed.error.issues[0]?.message ?? 'Data komentar tidak valid.'
			});
		}

		const status = settings.requireModeration ? 'pending' : 'approved';
		try {
			await createBlogComment(parsed.data, status, locals.supabase);
			return {
				commentSuccess: settings.requireModeration
					? 'Komentar terkirim dan menunggu persetujuan admin.'
					: 'Komentar berhasil ditambahkan.'
			};
		} catch (e) {
			return fail(500, {
				commentError: e instanceof Error ? e.message : 'Gagal mengirim komentar.'
			});
		}
	}
};
