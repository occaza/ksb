-- Add manual AdSense ad unit slot IDs to analytics_settings

alter table public.analytics_settings
	add column if not exists ad_slot_blog_list text not null default '',
	add column if not exists ad_slot_post_top text not null default '',
	add column if not exists ad_slot_post_sidebar text not null default '',
	add column if not exists ad_slot_post_bottom text not null default '';
