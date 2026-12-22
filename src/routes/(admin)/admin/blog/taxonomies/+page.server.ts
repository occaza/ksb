import { fail } from '@sveltejs/kit';
import { taxonomyInputSchema, termInputSchema } from '#lib/schemas/taxonomy.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import {
	deleteTaxonomy,
	deleteTerm,
	listTaxonomies,
	listTerms,
	upsertTaxonomy,
	upsertTerm
} from '#lib/server/taxonomy-store.js';
import type { Actions, PageServerLoad } from './$types';

const getText = (value: FormDataEntryValue | null, fallback = '') =>
	typeof value === 'string' ? value : fallback;

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	await requireModuleEnabled('blog', locals.supabase);

	const [taxonomies, terms] = await Promise.all([
		listTaxonomies(locals.supabase),
		listTerms(locals.supabase)
	]);

	return { taxonomies, terms };
};

export const actions: Actions = {
	saveTaxonomy: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const objectTypesRaw = formData.getAll('objectTypes').map((v) => String(v).trim()).filter(Boolean);
		const raw = {
			id: getText(formData.get('id')) || undefined,
			name: getText(formData.get('name')),
			slug: getText(formData.get('slug')),
			description: getText(formData.get('description')),
			hierarchical: formData.get('hierarchical') === 'on' || formData.get('hierarchical') === 'true',
			objectTypes: objectTypesRaw.length > 0 ? objectTypesRaw : ['post']
		};

		const parsed = taxonomyInputSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Data taksonomi tidak valid.'
			});
		}

		try {
			const saved = await upsertTaxonomy(parsed.data, locals.supabase);
			await recordAuditLog(
				{
					action: 'taxonomy.save',
					targetType: 'taxonomy',
					targetId: saved.slug
				},
				locals
			);
			return { success: `Taksonomi "${saved.name}" disimpan.`, taxonomy: saved };
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan taksonomi.'
			});
		}
	},

	deleteTaxonomy: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const id = getText(formData.get('id'));
		if (!id) {
			return fail(400, { error: 'ID taksonomi tidak valid.' });
		}

		try {
			await deleteTaxonomy(id, locals.supabase);
			await recordAuditLog(
				{
					action: 'taxonomy.delete',
					targetType: 'taxonomy',
					targetId: id
				},
				locals
			);
			return { success: 'Taksonomi dihapus.' };
		} catch (err) {
			return fail(400, {
				error: err instanceof Error ? err.message : 'Gagal menghapus taksonomi.'
			});
		}
	},

	saveTerm: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const raw = {
			id: getText(formData.get('id')) || undefined,
			taxonomySlug: getText(formData.get('taxonomySlug')),
			name: getText(formData.get('name')),
			slug: getText(formData.get('slug')),
			description: getText(formData.get('description')),
			parentId: getText(formData.get('parentId')) || null,
			color: getText(formData.get('color'))
		};

		const parsed = termInputSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Data term tidak valid.'
			});
		}

		try {
			const saved = await upsertTerm(parsed.data, locals.supabase);
			await recordAuditLog(
				{
					action: 'term.save',
					targetType: 'term',
					targetId: `${saved.taxonomySlug}:${saved.slug}`
				},
				locals
			);
			return { success: `Term "${saved.name}" disimpan.`, term: saved };
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan term.'
			});
		}
	},

	deleteTerm: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('blog', locals.supabase);

		const formData = await request.formData();
		const id = getText(formData.get('id'));
		if (!id) {
			return fail(400, { error: 'ID term tidak valid.' });
		}

		try {
			await deleteTerm(id, locals.supabase);
			await recordAuditLog(
				{
					action: 'term.delete',
					targetType: 'term',
					targetId: id
				},
				locals
			);
			return { success: 'Term dihapus.' };
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menghapus term.'
			});
		}
	}
};
