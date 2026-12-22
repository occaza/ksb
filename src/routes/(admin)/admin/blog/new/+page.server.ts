import { fail, redirect } from '@sveltejs/kit';
import { blogPostInputSchema } from '#lib/schemas/blog.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { getBlogPostById, upsertBlogPost } from '#lib/server/blog-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import { listTaxonomies, listTerms } from '#lib/server/taxonomy-store.js';
import type { Actions, PageServerLoad } from './$types';

const getText = (value: FormDataEntryValue | null, fallback = '') =>
	typeof value === 'string' ? value : fallback;

export const load: PageServerLoad = async ({ url, locals }) => {
	requirePermission(locals, 'content.manage');
	await requireModuleEnabled('blog', locals.supabase);

	const editId = url.searchParams.get('edit');
	const [post, taxonomies, terms] = await Promise.all([
		editId ? getBlogPostById(editId, locals.supabase) : Promise.resolve(null),
		listTaxonomies(locals.supabase, 'post'),
		listTerms(locals.supabase)
	]);

	let profileFullName = '';
	if (locals.supabase && locals.user) {
		const { data: profile } = await locals.supabase
			.from('profiles')
			.select('full_name')
			.eq('id', locals.user.id)
			.maybeSingle<{ full_name: string | null }>();
		profileFullName = profile?.full_name?.trim() ?? '';
	}

	const defaultAuthorName =
		profileFullName ||
		(locals.user?.user_metadata?.full_name as string | undefined)?.trim() ||
		locals.user?.email ||
		'Admin';

	return { post, defaultAuthorName, taxonomies, terms };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const termIds = formData
			.getAll('termIds')
			.map((v) => String(v).trim())
			.filter(Boolean);
		const raw = {
			id: getText(formData.get('id')) || undefined,
			title: getText(formData.get('title')),
			slug: getText(formData.get('slug')),
			excerpt: getText(formData.get('excerpt')),
			authorName: getText(formData.get('authorName')),
			coverImageUrl: getText(formData.get('coverImageUrl')),
			content: getText(formData.get('content')),
			publishedAt: getText(formData.get('publishedAt')) || undefined,
			status: getText(formData.get('status'), 'draft'),
			termIds
		};

		const parsed = blogPostInputSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Data postingan tidak valid.',
				values: raw
			});
		}

		try {
			const saved = await upsertBlogPost(parsed.data, locals);
			await recordAuditLog(
				{
					action: 'blog.save',
					targetType: 'blog_post',
					targetId: saved.slug
				},
				locals
			);
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan postingan.',
				values: raw
			});
		}

		redirect(303, '/admin/blog');
	}
};
