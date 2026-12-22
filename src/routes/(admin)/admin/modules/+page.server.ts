import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { listModulesWithState, setModuleEnabled } from '#lib/server/module-store.js';
import type { Actions, PageServerLoad } from './$types';

const toggleSchema = z.object({
	moduleId: z.string().min(1),
	enabled: z.enum(['true', 'false']).transform((v) => v === 'true')
});

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'modules.manage');
	return {
		modules: await listModulesWithState(locals.supabase)
	};
};

export const actions: Actions = {
	toggle: async ({ request, locals }) => {
		requirePermission(locals, 'modules.manage');
		const formData = await request.formData();

		const parsed = toggleSchema.safeParse({
			moduleId: formData.get('moduleId'),
			enabled: formData.get('enabled')
		});

		if (!parsed.success) {
			return fail(400, { error: 'Permintaan modul tidak valid.' });
		}

		try {
			await setModuleEnabled(parsed.data.moduleId, parsed.data.enabled, locals.supabase);
			await recordAuditLog(
				{
					action: parsed.data.enabled ? 'module.enable' : 'module.disable',
					targetType: 'module',
					targetId: parsed.data.moduleId
				},
				locals
			);
		} catch (err) {
			return fail(400, {
				error: err instanceof Error ? err.message : 'Gagal mengubah status modul.'
			});
		}

		return { success: 'Status modul diperbarui.' };
	}
};
