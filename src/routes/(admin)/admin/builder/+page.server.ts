import { fail } from '@sveltejs/kit';
import { clonePresetPageTree } from '#lib/builder/presets/importer.js';
import { getIndustryPresetById } from '#lib/builder/presets/registry.js';
import { builderTreeSchema } from '#lib/schemas/builder.js';
import { appSettingsSchema } from '#lib/schemas/app-settings.js';
import { industryPresetSchema } from '#lib/schemas/preset.js';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import {
	deleteBuilderDocument,
	getBuilderDocument,
	listBuilderTemplates,
	restoreDefaultBuilderDocument,
	saveBuilderDocument
} from '#lib/server/builder-store.js';
import { listNavigationItems, listPages } from '#lib/server/content-store.js';
import { getAppSettings, updateAppSettings } from '#lib/server/settings-store.js';
import type { Actions, PageServerLoad } from './$types';

const readingSchema = appSettingsSchema.pick({
	homepageMode: true,
	homepagePageSlug: true,
	showAdminLinkInHeader: true
});

function resolveDocId(raw: string | null): string {
	const trimmed = (raw ?? '').trim();
	if (trimmed === '' || trimmed === 'homepage') return 'homepage';
	if (trimmed === 'global:header' || trimmed === 'global:footer') return trimmed;
	if (/^page:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed)) return trimmed;
	return 'homepage';
}

function requiredBuilderPermission(docId: string): string {
	return docId.startsWith('page:') ? 'content.manage' : 'settings.manage';
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const docId = resolveDocId(url.searchParams.get('doc'));
	requirePermission(locals, requiredBuilderPermission(docId));
	const [settings, builderDoc, pages, templates, navItems] = await Promise.all([
		getAppSettings(locals.supabase),
		getBuilderDocument(docId, locals.supabase),
		listPages(locals.supabase, 50),
		listBuilderTemplates(locals.supabase),
		listNavigationItems(locals.supabase, true)
	]);

	const pageSlug = docId.startsWith('page:') ? docId.slice(5) : null;
	const targetPage = pageSlug ? (pages.find((p) => p.slug === pageSlug) ?? null) : null;

	return {
		docId,
		pageSlug,
		targetPage,
		previewHref: pageSlug ? `/${pageSlug}` : '/',
		settings,
		builderDoc,
		templates,
		publishedPages: pages.filter((p) => p.status === 'published'),
		headerNav: navItems.filter((item) => item.location === 'header'),
		footerNav: navItems.filter((item) => item.location === 'footer')
	};
};

export const actions: Actions = {
	saveDocument: async ({ request, locals }) => {
		const formData = await request.formData();
		const docId = resolveDocId(String(formData.get('docId') ?? 'homepage'));
		requirePermission(locals, requiredBuilderPermission(docId));
		const rawTree = String(formData.get('treePayload') ?? '');

		let decoded: unknown;
		try {
			decoded = JSON.parse(rawTree);
		} catch {
			return fail(400, { error: 'Format struktur dokumen builder tidak valid.' });
		}

		const parsed = builderTreeSchema.safeParse(decoded);
		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message ?? 'Struktur blok halaman tidak valid.'
			});
		}

		await saveBuilderDocument(
			{
				id: docId,
				docType: docId.startsWith('global:') ? 'template' : 'page',
				title:
					docId === 'homepage'
						? 'Homepage'
						: docId === 'global:header'
							? 'Global Header'
							: docId === 'global:footer'
								? 'Global Footer'
								: docId,
				status: 'published',
				tree: parsed.data
			},
			locals.supabase
		);

		await recordAuditLog(
			{
				action: 'builder.document.save',
				targetType: 'builder_documents',
				targetId: docId
			},
			locals
		);

		return { success: true, message: 'Dokumen halaman berhasil disimpan.' };
	},

	saveReading: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');

		const formData = await request.formData();
		const rawSlug = String(formData.get('homepagePageSlug') ?? '').trim();

		const parsed = readingSchema.safeParse({
			homepageMode: formData.get('homepageMode'),
			homepagePageSlug: rawSlug ? rawSlug : null,
			showAdminLinkInHeader: formData.get('showAdminLinkInHeader') === 'on'
		});

		if (!parsed.success) {
			return fail(400, {
				error: 'Pengaturan mode halaman depan tidak valid.'
			});
		}

		if (parsed.data.homepageMode === 'static_page' && !parsed.data.homepagePageSlug) {
			return fail(400, {
				error: 'Pilih halaman statis terlebih dahulu sebelum menyimpan mode halaman statis.'
			});
		}

		await updateAppSettings(parsed.data, locals.supabase);
		await recordAuditLog(
			{
				action: 'homepage.reading.update',
				targetType: 'app_settings',
				targetId: parsed.data.homepageMode
			},
			locals
		);

		return { success: true, message: 'Pengaturan mode halaman depan disimpan.' };
	},

	applyIndustryPreset: async ({ request, locals }) => {
		const formData = await request.formData();
		const docId = resolveDocId(String(formData.get('docId') ?? 'homepage'));
		requirePermission(locals, requiredBuilderPermission(docId));
		const presetId = String(formData.get('presetId') ?? '').trim();
		const preset = getIndustryPresetById(presetId);

		if (!preset) {
			return fail(404, { error: 'Preset desain tidak ditemukan.' });
		}

		const validPreset = industryPresetSchema.safeParse(preset);
		if (!validPreset.success) {
			return fail(400, { error: 'Struktur preset tidak valid dan gagal divalidasi.' });
		}

		const clonedTree = clonePresetPageTree(validPreset.data);
		await saveBuilderDocument(
			{
				id: docId,
				docType: 'page',
				title: docId === 'homepage' ? 'Homepage' : docId,
				status: 'published',
				tree: clonedTree
			},
			locals.supabase
		);
		if (docId === 'homepage') {
			await updateAppSettings({ homepageMode: 'sections' }, locals.supabase);
		}
		await recordAuditLog(
			{
				action: 'builder.preset.apply',
				targetType: 'builder_documents',
				targetId: `${docId}:${preset.id}`
			},
			locals
		);

		return {
			success: true,
			message: `Preset "${preset.name}" berhasil diterapkan.`
		};
	},

	saveTemplate: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');
		const formData = await request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const rawTree = String(formData.get('treePayload') ?? '');
		if (!title) {
			return fail(400, { error: 'Nama template wajib diisi.' });
		}

		let decoded: unknown;
		try {
			decoded = JSON.parse(rawTree);
		} catch {
			return fail(400, { error: 'Format template tidak valid.' });
		}

		const parsed = builderTreeSchema.safeParse(decoded);
		if (!parsed.success || parsed.data.length === 0) {
			return fail(400, { error: 'Template harus berisi minimal satu elemen.' });
		}

		const slug =
			title
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/^-|-$/g, '') || 'section';
		const templateId = `template:${slug}-${Date.now().toString(36)}`;

		const saved = await saveBuilderDocument(
			{
				id: templateId,
				docType: 'template',
				title,
				status: 'published',
				tree: parsed.data
			},
			locals.supabase
		);

		return {
			success: true,
			message: `Template "${title}" disimpan.`,
			savedTemplate: saved
		};
	},

	deleteTemplate: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id.startsWith('template:')) {
			return fail(400, { error: 'ID template tidak valid.' });
		}
		await deleteBuilderDocument(id, locals.supabase);
		return { success: true, message: 'Template dihapus.', deletedTemplateId: id };
	},

	restoreDefault: async ({ request, locals }) => {
		const formData = await request.formData();
		const docId = resolveDocId(String(formData.get('docId') ?? 'homepage'));
		requirePermission(locals, requiredBuilderPermission(docId));

		const restored = await restoreDefaultBuilderDocument(docId, locals.supabase);
		if (!restored) {
			return fail(400, { error: 'Dokumen ini tidak memiliki template default bawaan.' });
		}

		await recordAuditLog(
			{
				action: 'builder.document.restore_default',
				targetType: 'builder_documents',
				targetId: docId
			},
			locals
		);

		return {
			success: true,
			message: 'Tampilan default profesional dipulihkan (cadangan versi sebelumnya tersimpan di tab Template).',
			restoredTree: restored.tree
		};
	}
};
