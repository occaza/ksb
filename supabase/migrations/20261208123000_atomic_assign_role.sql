-- Atomic role assignment RPC and tighter audit_logs insert RLS

create or replace function public.assign_user_role(target_user_id uuid, target_role_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
	if not public.has_permission('users.manage') then
		raise exception 'Anda tidak memiliki izin untuk mengelola role pengguna.';
	end if;

	if not exists (select 1 from public.roles where id = target_role_id) then
		raise exception 'Role tidak ditemukan.';
	end if;

	delete from public.user_roles where user_id = target_user_id;

	insert into public.user_roles (user_id, role_id)
	values (target_user_id, target_role_id);
end;
$$;

drop policy if exists "Authenticated users can insert audit_logs" on public.audit_logs;
create policy "Admin users can insert audit_logs"
	on public.audit_logs for insert
	to authenticated
	with check (public.has_permission('admin.access'));
