import { fail } from '@sveltejs/kit';
import { COMMENT_STATUSES, commentSettingsSchema, type CommentStatus } from '#lib/schemas/comment.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import {
	deleteBlogComment,
	getCommentSettings,
	listAllComments,
	saveCommentSettings,
	updateCommentStatus
} from '#lib/server/comment-store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');

	const settings = await getCommentSettings(locals.supabase);
	let comments: Awaited<ReturnType<typeof listAllComments>> = [];
	let tableWarning = '';

	try {
		comments = await listAllComments(locals.supabase, 150);
	} catch (e) {
		tableWarning = e instanceof Error ? e.message : 'Tabel komentar belum tersedia.';
	}

	return {
		commentSettings: settings,
		comments,
		tableWarning
	};
};

export const actions: Actions = {
	saveSettings: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');

		const formData = await request.formData();
		const parsed = commentSettingsSchema.safeParse({
			provider: formData.get('provider') ?? 'native',
			requireModeration: formData.get('requireModeration') === 'on',
			giscusRepo: formData.get('giscusRepo') ?? '',
			giscusRepoId: formData.get('giscusRepoId') ?? '',
			giscusCategory: formData.get('giscusCategory') ?? '',
			giscusCategoryId: formData.get('giscusCategoryId') ?? '',
			disqusShortname: formData.get('disqusShortname') ?? ''
		});

		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Pengaturan komentar tidak valid.'
			});
		}

		await saveCommentSettings(parsed.data, locals.supabase);
		await recordAuditLog(
			{
				action: 'blog.comments.settings',
				targetType: 'builder_documents',
				targetId: 'global:comment_settings'
			},
			locals
		);

		return { success: 'Pengaturan sistem komentar berhasil disimpan.' };
	},

	setStatus: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const status = String(formData.get('status') ?? '').trim() as CommentStatus;

		if (!id || !COMMENT_STATUSES.includes(status)) {
			return fail(400, { error: 'Permintaan moderasi tidak valid.' });
		}

		await updateCommentStatus(id, status, locals.supabase);
		await recordAuditLog(
			{
				action: 'blog.comments.moderate',
				targetType: 'blog_comments',
				targetId: id,
				metadata: { status }
			},
			locals
		);

		return { success: 'Status komentar diperbarui.' };
	},

	delete: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'ID komentar tidak valid.' });

		await deleteBlogComment(id, locals.supabase);
		await recordAuditLog(
			{
				action: 'blog.comments.delete',
				targetType: 'blog_comments',
				targetId: id
			},
			locals
		);

		return { success: 'Komentar berhasil dihapus.' };
	}
};
