-- Add author_name column to blog_posts for editable display author

alter table public.blog_posts
	add column if not exists author_name text not null default '';
