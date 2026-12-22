-- Analytics & Ads tracking IDs (GA4, Google Ads, AdSense, GTM, Meta Pixel)

create table if not exists public.analytics_settings (
	id smallint primary key default 1 check (id = 1),
	ga_measurement_id text not null default '',
	google_ads_id text not null default '',
	google_adsense_client_id text not null default '',
	gtm_container_id text not null default '',
	meta_pixel_id text not null default '',
	updated_at timestamptz not null default now()
);

alter table public.analytics_settings enable row level security;

create policy "Anyone can read analytics_settings"
	on public.analytics_settings for select
	to anon, authenticated
	using (true);

create policy "Settings managers can insert analytics_settings"
	on public.analytics_settings for insert
	to authenticated
	with check (public.has_permission('settings.manage'));

create policy "Settings managers can update analytics_settings"
	on public.analytics_settings for update
	to authenticated
	using (public.has_permission('settings.manage'))
	with check (public.has_permission('settings.manage'));

insert into public.analytics_settings (id)
values (1)
on conflict (id) do nothing;

insert into public.module_states (id, enabled)
values ('analytics', false)
on conflict (id) do nothing;
