import { fail } from '@sveltejs/kit';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import {
	bulkDeleteMedia,
	deleteMedia,
	listMedia,
	updateMediaMetadata,
	uploadMedia
} from '#lib/server/media-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'media.manage');
	await requireModuleEnabled('media', locals.supabase);

	return {
		items: await listMedia(locals.supabase)
	};
};

export const actions: Actions = {
	upload: async ({ request, locals }) => {
		requirePermission(locals, 'media.manage');
		await requireModuleEnabled('media', locals.supabase);

		const formData = await request.formData();
		const entries = [...formData.getAll('files'), ...formData.getAll('file')].filter(
			(entry): entry is File => entry instanceof File && entry.size > 0
		);
		const altText = formData.get('altText');
		const altStr = typeof altText === 'string' ? altText : '';

		if (entries.length === 0) {
			return fail(400, { error: 'Pilih atau tarik minimal satu file untuk diunggah.' });
		}

		try {
			let uploadedCount = 0;
			for (const file of entries) {
				const record = await uploadMedia(file, altStr, locals);
				uploadedCount += 1;
				await recordAuditLog(
					{
						action: 'media.upload',
						targetType: 'media',
						targetId: record.id
					},
					locals
				);
			}
			return {
				success:
					uploadedCount === 1
						? 'File berhasil diunggah.'
						: `${uploadedCount} file berhasil diunggah.`
			};
		} catch (err) {
			return fail(400, {
				error: err instanceof Error ? err.message : 'Gagal mengunggah file.'
			});
		}
	},

	delete: async ({ request, locals }) => {
		requirePermission(locals, 'media.manage');
		await requireModuleEnabled('media', locals.supabase);

		const formData = await request.formData();
		const id = formData.get('id');
		if (typeof id !== 'string' || !id) {
			return fail(400, { error: 'ID file tidak valid.' });
		}

		await deleteMedia(id, locals);
		await recordAuditLog(
			{
				action: 'media.delete',
				targetType: 'media',
				targetId: id
			},
			locals
		);

		return { success: 'File dihapus.' };
	},

	updateMetadata: async ({ request, locals }) => {
		requirePermission(locals, 'media.manage');
		await requireModuleEnabled('media', locals.supabase);

		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const altText = String(formData.get('altText') ?? '');
		const fileName = String(formData.get('fileName') ?? '').trim();

		if (!id) {
			return fail(400, { error: 'ID file tidak valid.' });
		}

		try {
			const updated = await updateMediaMetadata(id, { altText, fileName }, locals);
			if (!updated) {
				return fail(404, { error: 'File media tidak ditemukan.' });
			}
			await recordAuditLog(
				{
					action: 'media.update_metadata',
					targetType: 'media',
					targetId: id
				},
				locals
			);
			return { success: 'Metadata media diperbarui.', updatedId: id };
		} catch (err) {
			return fail(500, {
				error: err instanceof Error ? err.message : 'Gagal memperbarui metadata.'
			});
		}
	},

	bulkDelete: async ({ request, locals }) => {
		requirePermission(locals, 'media.manage');
		await requireModuleEnabled('media', locals.supabase);

		const formData = await request.formData();
		const ids = formData.getAll('ids').map((v) => String(v).trim()).filter(Boolean);
		if (ids.length === 0) {
			return fail(400, { error: 'Pilih minimal satu file untuk dihapus.' });
		}

		const count = await bulkDeleteMedia(ids, locals);
		await recordAuditLog(
			{
				action: 'media.bulk_delete',
				targetType: 'media',
				targetId: `${count} items`
			},
			locals
		);
		return { success: `${count} file berhasil dihapus.` };
	}
};
