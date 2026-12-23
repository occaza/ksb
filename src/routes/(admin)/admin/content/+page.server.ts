import { fail, redirect } from '@sveltejs/kit';
import { navItemInputSchema, pageInputSchema } from '#lib/schemas/content.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import {
	createNavigationItem,
	deleteNavigationItem,
	deletePage,
	listNavigationItems,
	listPages,
	upsertPage
} from '#lib/server/content-store.js';
import { buildLegalPageTemplates } from '#lib/server/legal-templates.js';
import { getModuleStateMap, requireModuleEnabled } from '#lib/server/module-store.js';
import { getSeoSettings } from '#lib/server/seo-store.js';
import { getAppSettings } from '#lib/server/settings-store.js';
import type { Actions, PageServerLoad } from './$types';

const getText = (value: FormDataEntryValue | null, fallback = '') =>
	typeof value === 'string' ? value : fallback;

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.manage');
	await requireModuleEnabled('content', locals.supabase);

	const [pages, navigationItems] = await Promise.all([
		listPages(locals.supabase),
		listNavigationItems(locals.supabase, false)
	]);

	return {
		pages,
		navigationItems
	};
};

export const actions: Actions = {
	savePage: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);
		const formData = await request.formData();

		const parsed = pageInputSchema.safeParse({
			id: getText(formData.get('id')) || undefined,
			slug: getText(formData.get('slug')),
			title: getText(formData.get('title')),
			content: getText(formData.get('content')),
			seoDescription: getText(formData.get('seoDescription')),
			status: getText(formData.get('status'), 'draft'),
			editorMode: getText(formData.get('editorMode'), 'classic')
		});

		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Data halaman tidak valid.'
			});
		}

		try {
			await upsertPage(parsed.data, locals.supabase);
			await recordAuditLog(
				{
					action: 'page.save',
					targetType: 'page',
					targetId: parsed.data.slug
				},
				locals
			);
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan halaman.'
			});
		}

		return { success: 'Halaman berhasil disimpan.' };
	},

	saveAndOpenBuilder: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);
		const formData = await request.formData();

		const parsed = pageInputSchema.safeParse({
			id: getText(formData.get('id')) || undefined,
			slug: getText(formData.get('slug')),
			title: getText(formData.get('title')),
			content: getText(formData.get('content')),
			seoDescription: getText(formData.get('seoDescription')),
			status: getText(formData.get('status'), 'draft'),
			editorMode: 'builder'
		});

		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Data halaman tidak valid.'
			});
		}

		try {
			await upsertPage(parsed.data, locals.supabase);
			await recordAuditLog(
				{
					action: 'page.save',
					targetType: 'page',
					targetId: parsed.data.slug
				},
				locals
			);
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menyimpan halaman.'
			});
		}

		redirect(303, `/admin/builder?doc=page:${encodeURIComponent(parsed.data.slug)}`);
	},

	deletePage: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);
		const formData = await request.formData();
		const id = getText(formData.get('id'));
		if (!id) {
			return fail(400, { error: 'ID halaman tidak valid.' });
		}

		await deletePage(id, locals.supabase);
		await recordAuditLog({ action: 'page.delete', targetType: 'page', targetId: id }, locals);
		return { success: 'Halaman dihapus.' };
	},

	addNav: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);
		const formData = await request.formData();

		const parsed = navItemInputSchema.safeParse({
			location: getText(formData.get('location'), 'header'),
			label: getText(formData.get('label')),
			href: getText(formData.get('href')),
			sortOrder: getText(formData.get('sortOrder'), '0'),
			isVisible: true
		});

		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Item navigasi tidak valid.'
			});
		}

		try {
			await createNavigationItem(parsed.data, locals.supabase);
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal menambah navigasi.'
			});
		}

		return { success: 'Item navigasi ditambahkan.' };
	},

	deleteNav: async ({ request, locals }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);
		const formData = await request.formData();
		const id = getText(formData.get('id'));
		if (!id) {
			return fail(400, { error: 'ID navigasi tidak valid.' });
		}

		await deleteNavigationItem(id, locals.supabase);
		return { success: 'Item navigasi dihapus.' };
	},

	generateLegalPages: async ({ locals, url }) => {
		requirePermission(locals, 'content.manage');
		await requireModuleEnabled('content', locals.supabase);

		const [appSettings, seoSettings, moduleStates, existingPages, existingNav] = await Promise.all([
			getAppSettings(locals.supabase),
			getSeoSettings(locals.supabase),
			getModuleStateMap(locals.supabase),
			listPages(locals.supabase),
			listNavigationItems(locals.supabase, false)
		]);

		const templates = buildLegalPageTemplates({
			siteName: appSettings.siteName,
			siteUrl: seoSettings.canonicalBaseUrl || url.origin,
			contactEmail:
				(typeof process !== 'undefined' ? process.env.OWNER_NOTIFICATION_EMAIL?.trim() : '') ||
				locals.user?.email ||
				'admin@example.com',
			storeEnabled: Boolean(moduleStates.store),
			analyticsEnabled: Boolean(moduleStates.analytics)
		});

		const existingSlugs = new Set(existingPages.map((p) => p.slug));
		const existingFooterHrefs = new Set(
			existingNav.filter((n) => n.location === 'footer').map((n) => n.href)
		);

		let createdCount = 0;
		let navOrder = existingNav.filter((n) => n.location === 'footer').length;

		for (const tpl of templates) {
			if (!existingSlugs.has(tpl.slug)) {
				await upsertPage(tpl, locals.supabase);
				createdCount += 1;
			}
			const href = `/${tpl.slug}`;
			if (!existingFooterHrefs.has(href)) {
				navOrder += 1;
				await createNavigationItem(
					{
						location: 'footer',
						label: tpl.title,
						href,
						sortOrder: navOrder,
						isVisible: true
					},
					locals.supabase
				);
			}
		}

		await recordAuditLog(
			{
				action: 'page.generate_legal',
				targetType: 'page',
				targetId: `${createdCount} created`
			},
			locals
		);

		return {
			success:
				createdCount > 0
					? `${createdCount} halaman legal berhasil dibuat dan ditambahkan ke footer.`
					: 'Semua halaman legal (Privasi, Syarat & Ketentuan, Disclaimer) sudah tersedia.'
		};
	}
};
