create policy "Media managers can update media"
	on public.media for update
	to authenticated
	using (public.has_permission('media.manage'))
	with check (public.has_permission('media.manage'));
