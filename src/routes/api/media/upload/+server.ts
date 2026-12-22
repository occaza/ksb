import { json } from '@sveltejs/kit';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { uploadMedia } from '#lib/server/media-store.js';
import { requireModuleEnabled } from '#lib/server/module-store.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	requirePermission(locals, 'media.manage');
	await requireModuleEnabled('media', locals.supabase);

	const formData = await request.formData();
	const file = formData.get('file');
	const alt = formData.get('alt');

	if (!(file instanceof File) || file.size === 0) {
		return json({ error: 'Pilih file gambar terlebih dahulu.' }, { status: 400 });
	}

	try {
		const record = await uploadMedia(file, typeof alt === 'string' ? alt : '', locals);
		await recordAuditLog(
			{
				action: 'media.upload',
				targetType: 'media',
				targetId: record.id
			},
			locals
		);

		return json({
			url: record.publicUrl,
			alt: record.altText || record.fileName
		});
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Gagal mengunggah gambar.' },
			{ status: 400 }
		);
	}
};
