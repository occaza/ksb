-- Add ad_preview_enabled toggle to analytics_settings

alter table public.analytics_settings
	add column if not exists ad_preview_enabled boolean not null default false;
