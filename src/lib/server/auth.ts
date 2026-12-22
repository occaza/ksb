import { dev } from '$app/env';
import { error } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface UserAccess {
	roles: string[];
	permissions: string[];
}

interface RoleRow {
	roles: {
		slug: string;
		role_permissions: Array<{
			permissions: { code: string } | null;
		}>;
	} | null;
}

export async function getUserAccess(supabase: SupabaseClient, userId: string): Promise<UserAccess> {
	const { data, error: queryError } = await supabase
		.from('user_roles')
		.select('roles(slug, role_permissions(permissions(code)))')
		.eq('user_id', userId)
		.returns<RoleRow[]>();

	if (queryError || !data) {
		return { roles: [], permissions: [] };
	}

	const roleSet = new Set<string>();
	const permissionSet = new Set<string>();

	for (const row of data) {
		if (!row.roles) continue;
		roleSet.add(row.roles.slug);
		for (const rp of row.roles.role_permissions) {
			if (rp.permissions?.code) {
				permissionSet.add(rp.permissions.code);
			}
		}
	}

	return {
		roles: [...roleSet],
		permissions: [...permissionSet]
	};
}

export function hasPermission(locals: App.Locals, code: string): boolean {
	if (!locals.isSupabaseConfigured) {
		return dev;
	}
	return locals.permissions.includes(code);
}

export function requirePermission(locals: App.Locals, code: string): void {
	if (!locals.isSupabaseConfigured) {
		if (dev) return;
		error(503, 'Autentikasi belum dikonfigurasi.');
	}

	if (!locals.user) {
		error(401, 'Silakan masuk terlebih dahulu.');
	}

	if (!locals.permissions.includes(code)) {
		error(403, 'Anda tidak memiliki izin untuk melakukan aksi ini.');
	}
}
