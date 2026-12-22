import { listAuditLogs } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import { listModulesWithState } from '#lib/server/module-store.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'admin.access');

	const [modules, auditLogs] = await Promise.all([
		listModulesWithState(locals.supabase),
		listAuditLogs(locals.supabase, 30)
	]);

	return {
		systemInfo: {
			nodeVersion: process.version,
			supabaseConfigured: locals.isSupabaseConfigured,
			activeModules: modules.filter((m) => m.enabled).length,
			totalModules: modules.length
		},
		auditLogs
	};
};
