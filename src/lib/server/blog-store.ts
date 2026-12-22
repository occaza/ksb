import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	calculateReadingTimeMinutes,
	type BlogPostInput,
	type BlogPostRecord
} from '#lib/schemas/blog.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';
import {
	deleteObjectTerms,
	getObjectTermsMap,
	setObjectTerms
} from '#lib/server/taxonomy-store.js';

const BLOG_DIR = path.resolve(process.cwd(), '.karsabuilder');
const BLOG_FILE = path.join(BLOG_DIR, 'blog-posts.json');

interface SupabaseBlogRow {
	id: string;
	slug: string;
	title: string;
	excerpt: string;
	author_name: string;
	profiles: { full_name: string | null; email: string } | null;
	content: string;
	cover_image_url: string;
	status: 'draft' | 'published';
	published_at: string | null;
	updated_at: string;
}

function mapRow(row: SupabaseBlogRow): BlogPostRecord {
	return {
		id: row.id,
		slug: row.slug,
		title: row.title,
		excerpt: row.excerpt,
		authorName:
			row.author_name || row.profiles?.full_name?.trim() || row.profiles?.email || 'Admin',
		content: row.content,
		coverImageUrl: row.cover_image_url,
		status: row.status,
		publishedAt: row.published_at,
		updatedAt: row.updated_at,
		readingTimeMinutes: calculateReadingTimeMinutes(row.content)
	};
}

async function readLocalPosts(): Promise<BlogPostRecord[]> {
	try {
		const raw = await readFile(BLOG_FILE, 'utf-8');
		const parsed = JSON.parse(raw) as unknown;
		return Array.isArray(parsed) ? (parsed as BlogPostRecord[]) : [];
	} catch {
		return [];
	}
}

async function writeLocalPosts(posts: BlogPostRecord[]): Promise<void> {
	await mkdir(BLOG_DIR, { recursive: true });
	await writeFile(BLOG_FILE, JSON.stringify(posts, null, 2), 'utf-8');
}

const BLOG_SELECT_COLUMNS =
	'id, slug, title, excerpt, author_name, profiles(full_name, email), content, cover_image_url, status, published_at, updated_at';

export async function listBlogPosts(
	supabase?: SupabaseClient | null,
	onlyPublished = false,
	limit = 100
): Promise<BlogPostRecord[]> {
	if (supabase) {
		let query = supabase.from('blog_posts').select(BLOG_SELECT_COLUMNS).limit(limit);

		if (onlyPublished) {
			query = query.eq('status', 'published').order('published_at', { ascending: false });
		} else {
			query = query.order('updated_at', { ascending: false });
		}

		const { data, error } = await query.returns<SupabaseBlogRow[]>();
		if (error) {
			throw new Error(`Gagal memuat daftar blog: ${error.message}`);
		}
		const mapped = (data ?? []).map(mapRow);
		const termsMap = await getObjectTermsMap(
			'post',
			mapped.map((p) => p.id),
			supabase
		);
		return mapped.map((p) => ({ ...p, terms: termsMap[p.id] ?? [] }));
	}

	const local = await readLocalPosts();
	const filtered = onlyPublished ? local.filter((p) => p.status === 'published') : local;
	const sorted = [...filtered]
		.map((p) => ({
			...p,
			authorName: p.authorName || 'Admin',
			readingTimeMinutes: p.readingTimeMinutes || calculateReadingTimeMinutes(p.content)
		}))
		.sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
	const termsMap = await getObjectTermsMap(
		'post',
		sorted.map((p) => p.id),
		null
	);
	return sorted.map((p) => ({ ...p, terms: termsMap[p.id] ?? [] }));
}

export async function getPublishedBlogPostBySlug(
	slug: string,
	supabase?: SupabaseClient | null
): Promise<BlogPostRecord | null> {
	if (supabase) {
		const { data, error } = await supabase
			.from('blog_posts')
			.select(BLOG_SELECT_COLUMNS)
			.eq('slug', slug)
			.eq('status', 'published')
			.maybeSingle<SupabaseBlogRow>();

		if (!error && data) {
			const mapped = mapRow(data);
			const termsMap = await getObjectTermsMap('post', [mapped.id], supabase);
			return { ...mapped, terms: termsMap[mapped.id] ?? [] };
		}
		return null;
	}

	const local = await readLocalPosts();
	const found = local.find((p) => p.slug === slug && p.status === 'published');
	if (!found) return null;
	const termsMap = await getObjectTermsMap('post', [found.id], null);
	return {
		...found,
		authorName: found.authorName || 'Admin',
		readingTimeMinutes: found.readingTimeMinutes || calculateReadingTimeMinutes(found.content),
		terms: termsMap[found.id] ?? []
	};
}

export async function getBlogPostById(
	id: string,
	supabase?: SupabaseClient | null
): Promise<BlogPostRecord | null> {
	if (supabase) {
		const { data, error } = await supabase
			.from('blog_posts')
			.select(BLOG_SELECT_COLUMNS)
			.eq('id', id)
			.maybeSingle<SupabaseBlogRow>();

		if (!error && data) {
			const mapped = mapRow(data);
			const termsMap = await getObjectTermsMap('post', [mapped.id], supabase);
			return { ...mapped, terms: termsMap[mapped.id] ?? [] };
		}
		return null;
	}

	const local = await readLocalPosts();
	const found = local.find((p) => p.id === id);
	if (!found) return null;
	const termsMap = await getObjectTermsMap('post', [found.id], null);
	return {
		...found,
		authorName: found.authorName || 'Admin',
		readingTimeMinutes: found.readingTimeMinutes || calculateReadingTimeMinutes(found.content),
		terms: termsMap[found.id] ?? []
	};
}

export async function upsertBlogPost(
	input: BlogPostInput,
	locals: App.Locals
): Promise<BlogPostRecord> {
	const now = new Date().toISOString();
	const safeContent = sanitizeBlogHtml(input.content);
	let profileFullName = '';
	if (!input.authorName.trim() && locals.supabase && locals.user) {
		const { data: profile } = await locals.supabase
			.from('profiles')
			.select('full_name')
			.eq('id', locals.user.id)
			.maybeSingle<{ full_name: string | null }>();
		profileFullName = profile?.full_name?.trim() ?? '';
	}

	const resolvedAuthorName =
		input.authorName.trim() ||
		profileFullName ||
		(locals.user?.user_metadata?.full_name as string | undefined)?.trim() ||
		locals.user?.email ||
		'Admin';
	const customPublishedAt = input.publishedAt ? new Date(input.publishedAt).toISOString() : null;
	const readingTimeMinutes = calculateReadingTimeMinutes(safeContent);

	if (locals.supabase) {
		let existingPublishedAt: string | null = null;
		if (input.id) {
			const existing = await getBlogPostById(input.id, locals.supabase);
			existingPublishedAt = existing?.publishedAt ?? null;
		}

		const publishedAt =
			customPublishedAt ??
			(input.status === 'published' ? (existingPublishedAt ?? now) : existingPublishedAt);

		const payload = {
			slug: input.slug,
			title: input.title,
			excerpt: input.excerpt,
			author_name: resolvedAuthorName,
			content: safeContent,
			cover_image_url: input.coverImageUrl,
			status: input.status,
			published_at: publishedAt,
			author_id: locals.user?.id ?? null,
			updated_at: now
		};

		const query = input.id
			? locals.supabase.from('blog_posts').update(payload).eq('id', input.id)
			: locals.supabase.from('blog_posts').upsert(payload, { onConflict: 'slug' });

		const { data, error } = await query.select(BLOG_SELECT_COLUMNS).single<SupabaseBlogRow>();

		if (error || !data) {
			throw new Error(error?.message ?? 'Gagal menyimpan postingan.');
		}
		await setObjectTerms('post', data.id, input.termIds ?? [], locals.supabase);
		const termsMap = await getObjectTermsMap('post', [data.id], locals.supabase);
		return { ...mapRow(data), terms: termsMap[data.id] ?? [] };
	}

	const local = await readLocalPosts();
	const index = input.id
		? local.findIndex((p) => p.id === input.id)
		: local.findIndex((p) => p.slug === input.slug);

	const existing = index >= 0 ? local[index] : null;
	const publishedAt =
		customPublishedAt ??
		(input.status === 'published'
			? (existing?.publishedAt ?? now)
			: (existing?.publishedAt ?? null));

	const record: BlogPostRecord = {
		id: input.id || existing?.id || randomUUID(),
		slug: input.slug,
		title: input.title,
		excerpt: input.excerpt,
		authorName: resolvedAuthorName,
		content: safeContent,
		coverImageUrl: input.coverImageUrl,
		status: input.status,
		publishedAt,
		updatedAt: now,
		readingTimeMinutes
	};

	if (index >= 0) {
		local[index] = record;
	} else {
		local.unshift(record);
	}

	await writeLocalPosts(local);
	await setObjectTerms('post', record.id, input.termIds ?? [], null);
	const termsMap = await getObjectTermsMap('post', [record.id], null);
	return { ...record, terms: termsMap[record.id] ?? [] };
}

export async function deleteBlogPost(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		await deleteObjectTerms('post', id, supabase);
		const { error } = await supabase.from('blog_posts').delete().eq('id', id);
		if (error) {
			throw new Error(error.message);
		}
		return;
	}

	await deleteObjectTerms('post', id, null);
	const local = await readLocalPosts();
	await writeLocalPosts(local.filter((p) => p.id !== id));
}
