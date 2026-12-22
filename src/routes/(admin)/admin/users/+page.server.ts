import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { recordAuditLog } from '#lib/server/audit-store.js';
import { requirePermission } from '#lib/server/auth.js';
import type { Actions, PageServerLoad } from './$types';

interface ProfileRow {
	id: string;
	email: string;
	full_name: string | null;
	user_roles: Array<{
		role_id: string;
		roles: { slug: string; name: string } | null;
	}>;
}

interface RoleOption {
	id: string;
	slug: string;
	name: string;
	description: string | null;
}

const assignRoleSchema = z.object({
	userId: z.string().uuid('User ID tidak valid.'),
	roleId: z.string().uuid('Role ID tidak valid.')
});

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'users.manage');

	if (!locals.supabase) {
		return {
			configured: false,
			profiles: [] as ProfileRow[],
			roles: [] as RoleOption[]
		};
	}

	const [profilesRes, rolesRes] = await Promise.all([
		locals.supabase
			.from('profiles')
			.select('id, email, full_name, user_roles(role_id, roles(slug, name))')
			.order('created_at', { ascending: true })
			.returns<ProfileRow[]>(),
		locals.supabase
			.from('roles')
			.select('id, slug, name, description')
			.order('name', { ascending: true })
			.returns<RoleOption[]>()
	]);

	return {
		configured: true,
		profiles: profilesRes.data ?? [],
		roles: rolesRes.data ?? []
	};
};

export const actions: Actions = {
	assignRole: async ({ request, locals }) => {
		requirePermission(locals, 'users.manage');

		if (!locals.supabase) {
			return fail(503, { error: 'Supabase belum dikonfigurasi.' });
		}

		const formData = await request.formData();
		const userId = formData.get('userId');
		const roleId = formData.get('roleId');

		const parsed = assignRoleSchema.safeParse({
			userId: typeof userId === 'string' ? userId : '',
			roleId: typeof roleId === 'string' ? roleId : ''
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' });
		}

		const { error: rpcError } = await locals.supabase.rpc('assign_user_role', {
			target_user_id: parsed.data.userId,
			target_role_id: parsed.data.roleId
		});

		if (rpcError) {
			return fail(500, { error: 'Gagal menetapkan role pengguna.' });
		}

		await recordAuditLog(
			{
				action: 'user.role.assign',
				targetType: 'user_roles',
				targetId: parsed.data.userId
			},
			locals
		);

		return { success: true };
	}
};
