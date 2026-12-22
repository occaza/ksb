import { fail } from '@sveltejs/kit';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { deleteBlogPost, listBlogPosts } from '#lib/server/blog-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	await requireModuleEnabled('blog', locals.supabase);

	return {
		posts: await listBlogPosts(locals.supabase, false)
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const id = formData.get('id');
		if (typeof id !== 'string' || !id) {
			return fail(400, { error: 'ID postingan tidak valid.' });
		}

		await deleteBlogPost(id, locals.supabase);
		await recordAuditLog({ action: 'blog.delete', targetType: 'blog_post', targetId: id }, locals);
		return { success: 'Postingan dihapus.' };
	}
};
