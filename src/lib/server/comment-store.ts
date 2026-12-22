import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	commentSettingsSchema,
	DEFAULT_COMMENT_SETTINGS,
	type BlogCommentRecord,
	type CommentInput,
	type CommentSettings,
	type CommentStatus
} from '#lib/schemas/comment.js';
import { getBuilderDocument, saveBuilderDocument } from '#lib/server/builder-store.js';

const STATE_DIR = path.resolve(process.cwd(), '.karsabuilder');
const COMMENTS_FILE = path.join(STATE_DIR, 'blog-comments.json');
const COMMENT_SETTINGS_DOC_ID = 'global:comment_settings';

interface SupabaseCommentRow {
	id: string;
	post_id: string;
	author_name: string;
	author_email: string;
	content: string;
	status: CommentStatus;
	created_at: string;
	blog_posts?: { title?: string; slug?: string } | Array<{ title?: string; slug?: string }> | null;
}

function mapCommentRow(row: SupabaseCommentRow): BlogCommentRecord {
	const postMeta = Array.isArray(row.blog_posts) ? row.blog_posts[0] : row.blog_posts;
	return {
		id: row.id,
		postId: row.post_id,
		postTitle: postMeta?.title,
		postSlug: postMeta?.slug,
		authorName: row.author_name,
		authorEmail: row.author_email,
		content: row.content,
		status: row.status,
		createdAt: row.created_at
	};
}

async function readLocalComments(): Promise<BlogCommentRecord[]> {
	try {
		const raw = await readFile(COMMENTS_FILE, 'utf-8');
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as BlogCommentRecord[]) : [];
	} catch {
		return [];
	}
}

async function writeLocalComments(list: BlogCommentRecord[]): Promise<void> {
	await mkdir(STATE_DIR, { recursive: true });
	await writeFile(COMMENTS_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

export async function getCommentSettings(supabase?: SupabaseClient | null): Promise<CommentSettings> {
	const doc = await getBuilderDocument(COMMENT_SETTINGS_DOC_ID, supabase);
	const raw = doc.tree[0]?.settings;
	if (!raw) return { ...DEFAULT_COMMENT_SETTINGS };
	const parsed = commentSettingsSchema.safeParse(raw);
	return parsed.success ? parsed.data : { ...DEFAULT_COMMENT_SETTINGS };
}

export async function saveCommentSettings(
	settings: CommentSettings,
	supabase?: SupabaseClient | null
): Promise<CommentSettings> {
	const validated = commentSettingsSchema.parse(settings);
	await saveBuilderDocument(
		{
			id: COMMENT_SETTINGS_DOC_ID,
			docType: 'template',
			title: 'Global Comment Settings',
			status: 'published',
			tree: [
				{
					id: 'comment-settings-root',
					type: 'container',
					label: 'Comment Settings',
					settings: validated as unknown as Record<string, unknown>,
					styles: {},
					responsive: {},
					classes: [],
					children: []
				}
			]
		},
		supabase
	);
	return validated;
}

export async function listPostComments(
	postId: string,
	supabase?: SupabaseClient | null,
	approvedOnly = true
): Promise<BlogCommentRecord[]> {
	if (supabase) {
		let query = supabase
			.from('blog_comments')
			.select('id, post_id, author_name, author_email, content, status, created_at')
			.eq('post_id', postId)
			.order('created_at', { ascending: false })
			.limit(100);
		if (approvedOnly) {
			query = query.eq('status', 'approved');
		}
		const { data, error } = await query.returns<SupabaseCommentRow[]>();
		if (error) {
			// Jika tabel belum dibuat di Supabase, kembalikan array kosong agar artikel tetap bisa dibaca
			return [];
		}
		return (data ?? []).map(mapCommentRow);
	}

	const list = await readLocalComments();
	return list
		.filter((c) => c.postId === postId && (!approvedOnly || c.status === 'approved'))
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllComments(
	supabase?: SupabaseClient | null,
	limit = 150
): Promise<BlogCommentRecord[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('blog_comments')
			.select('id, post_id, author_name, author_email, content, status, created_at, blog_posts(title, slug)')
			.order('created_at', { ascending: false })
			.limit(limit)
			.returns<SupabaseCommentRow[]>();
		if (error) {
			throw new Error(`Gagal memuat komentar: ${error.message}`);
		}
		return (data ?? []).map(mapCommentRow);
	}

	const list = await readLocalComments();
	return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export async function createBlogComment(
	input: CommentInput,
	status: CommentStatus,
	supabase?: SupabaseClient | null
): Promise<BlogCommentRecord> {
	const now = new Date().toISOString();

	if (supabase) {
		const { data, error } = await supabase
			.from('blog_comments')
			.insert({
				post_id: input.postId,
				author_name: input.authorName,
				author_email: input.authorEmail,
				content: input.content,
				status,
				created_at: now
			})
			.select('id, post_id, author_name, author_email, content, status, created_at')
			.single<SupabaseCommentRow>();
		if (error) {
			throw new Error(`Gagal menyimpan komentar: ${error.message}`);
		}
		return mapCommentRow(data);
	}

	const list = await readLocalComments();
	const record: BlogCommentRecord = {
		id: `cmt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
		postId: input.postId,
		authorName: input.authorName,
		authorEmail: input.authorEmail,
		content: input.content,
		status,
		createdAt: now
	};
	await writeLocalComments([record, ...list]);
	return record;
}

export async function updateCommentStatus(
	id: string,
	status: CommentStatus,
	supabase?: SupabaseClient | null
): Promise<void> {
	if (supabase) {
		const { error } = await supabase.from('blog_comments').update({ status }).eq('id', id);
		if (error) throw new Error(`Gagal memperbarui status komentar: ${error.message}`);
		return;
	}

	const list = await readLocalComments();
	await writeLocalComments(list.map((c) => (c.id === id ? { ...c, status } : c)));
}

export async function deleteBlogComment(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		const { error } = await supabase.from('blog_comments').delete().eq('id', id);
		if (error) throw new Error(`Gagal menghapus komentar: ${error.message}`);
		return;
	}

	const list = await readLocalComments();
	await writeLocalComments(list.filter((c) => c.id !== id));
}
