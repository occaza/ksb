import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
	NavigationItemRecord,
	NavItemInput,
	PageInput,
	PageRecord
} from '#lib/schemas/content.js';
import { deleteBuilderDocument, renameBuilderDocument } from '#lib/server/builder-store.js';

const CONTENT_DIR = path.resolve(process.cwd(), '.karsabuilder');
const CONTENT_FILE = path.join(CONTENT_DIR, 'content.json');

interface LocalContentData {
	pages: PageRecord[];
	navigationItems: NavigationItemRecord[];
}

const DEFAULT_LOCAL_CONTENT: LocalContentData = {
	pages: [
		{
			id: 'default-tentang',
			slug: 'tentang',
			title: 'Tentang KarsaBuilder',
			content:
				'KarsaBuilder adalah fondasi web modular berbasis SvelteKit untuk membangun website dan aplikasi secara cepat.',
			seoDescription: 'Informasi mengenai KarsaBuilder.',
			status: 'published',
			updatedAt: '2026-12-07T00:00:00.000Z'
		}
	],
	navigationItems: [
		{
			id: 'nav-tentang-header',
			location: 'header',
			label: 'Tentang',
			href: '/tentang',
			sortOrder: 1,
			isVisible: true
		},
		{
			id: 'nav-tentang-footer',
			location: 'footer',
			label: 'Tentang',
			href: '/tentang',
			sortOrder: 1,
			isVisible: true
		}
	]
};

interface SupabasePageRow {
	id: string;
	slug: string;
	title: string;
	content: string;
	seo_description: string;
	status: 'draft' | 'published';
	editor_mode?: 'classic' | 'builder' | null;
	updated_at: string;
}

interface SupabaseNavRow {
	id: string;
	label: string;
	href: string;
	sort_order: number;
	is_visible: boolean;
	navigation_menus: { location: 'header' | 'footer' } | null;
}

async function readLocalContent(): Promise<LocalContentData> {
	try {
		const raw = await readFile(CONTENT_FILE, 'utf-8');
		const parsed = JSON.parse(raw) as Partial<LocalContentData>;
		return {
			pages: Array.isArray(parsed.pages) ? parsed.pages : DEFAULT_LOCAL_CONTENT.pages,
			navigationItems: Array.isArray(parsed.navigationItems)
				? parsed.navigationItems
				: DEFAULT_LOCAL_CONTENT.navigationItems
		};
	} catch {
		return structuredClone(DEFAULT_LOCAL_CONTENT);
	}
}

async function writeLocalContent(data: LocalContentData): Promise<void> {
	await mkdir(CONTENT_DIR, { recursive: true });
	await writeFile(CONTENT_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function listPages(
	supabase?: SupabaseClient | null,
	limit = 100
): Promise<PageRecord[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('pages')
			.select('id, slug, title, content, seo_description, status, editor_mode, updated_at')
			.order('updated_at', { ascending: false })
			.limit(limit)
			.returns<SupabasePageRow[]>();

		if (error) {
			throw new Error(`Gagal memuat halaman: ${error.message}`);
		}
		return (data ?? []).map((row) => ({
			id: row.id,
			slug: row.slug,
			title: row.title,
			content: row.content,
			seoDescription: row.seo_description,
			status: row.status,
			editorMode: row.editor_mode ?? 'classic',
			updatedAt: row.updated_at
		}));
	}

	const local = await readLocalContent();
	return local.pages.map((p) => ({ ...p, editorMode: p.editorMode ?? 'classic' }));
}

export async function getPublishedPageBySlug(
	slug: string,
	supabase?: SupabaseClient | null
): Promise<PageRecord | null> {
	if (supabase) {
		const { data, error } = await supabase
			.from('pages')
			.select('id, slug, title, content, seo_description, status, editor_mode, updated_at')
			.eq('slug', slug)
			.eq('status', 'published')
			.maybeSingle<SupabasePageRow>();

		if (!error && data) {
			return {
				id: data.id,
				slug: data.slug,
				title: data.title,
				content: data.content,
				seoDescription: data.seo_description,
				status: data.status,
				editorMode: data.editor_mode ?? 'classic',
				updatedAt: data.updated_at
			};
		}
		return null;
	}

	const local = await readLocalContent();
	const found = local.pages.find((p) => p.slug === slug && p.status === 'published');
	return found ? { ...found, editorMode: found.editorMode ?? 'classic' } : null;
}

export async function upsertPage(
	input: PageInput,
	supabase?: SupabaseClient | null
): Promise<void> {
	const now = new Date().toISOString();

	if (supabase) {
		let oldSlug: string | null = null;
		if (input.id) {
			const { data: existing } = await supabase
				.from('pages')
				.select('slug')
				.eq('id', input.id)
				.maybeSingle<{ slug: string }>();
			oldSlug = existing?.slug ?? null;
		}

		const payload = {
			slug: input.slug,
			title: input.title,
			content: input.content,
			seo_description: input.seoDescription,
			status: input.status,
			editor_mode: input.editorMode,
			updated_at: now
		};

		const { error } = input.id
			? await supabase.from('pages').update(payload).eq('id', input.id)
			: await supabase.from('pages').upsert(payload, { onConflict: 'slug' });

		if (error) {
			throw new Error(error.message);
		}
		if (oldSlug && oldSlug !== input.slug) {
			await renameBuilderDocument(`page:${oldSlug}`, `page:${input.slug}`, supabase);
		}
		return;
	}

	const local = await readLocalContent();
	const existingIndex = input.id
		? local.pages.findIndex((p) => p.id === input.id)
		: local.pages.findIndex((p) => p.slug === input.slug);
	const oldLocalSlug = existingIndex >= 0 ? local.pages[existingIndex].slug : null;

	const record: PageRecord = {
		id: input.id || (existingIndex >= 0 ? local.pages[existingIndex].id : randomUUID()),
		slug: input.slug,
		title: input.title,
		content: input.content,
		seoDescription: input.seoDescription,
		status: input.status,
		editorMode: input.editorMode,
		updatedAt: now
	};

	if (existingIndex >= 0) {
		local.pages[existingIndex] = record;
	} else {
		local.pages.unshift(record);
	}

	await writeLocalContent(local);
	if (oldLocalSlug && oldLocalSlug !== input.slug) {
		await renameBuilderDocument(`page:${oldLocalSlug}`, `page:${input.slug}`);
	}
}

export async function deletePage(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		const { data: existing } = await supabase
			.from('pages')
			.select('slug')
			.eq('id', id)
			.maybeSingle<{ slug: string }>();

		const { error } = await supabase.from('pages').delete().eq('id', id);
		if (error) {
			throw new Error(error.message);
		}
		if (existing?.slug) {
			await deleteBuilderDocument(`page:${existing.slug}`, supabase);
		}
		return;
	}

	const local = await readLocalContent();
	const target = local.pages.find((p) => p.id === id);
	local.pages = local.pages.filter((p) => p.id !== id);
	await writeLocalContent(local);
	if (target?.slug) {
		await deleteBuilderDocument(`page:${target.slug}`);
	}
}

export async function listNavigationItems(
	supabase?: SupabaseClient | null,
	onlyVisible = false
): Promise<NavigationItemRecord[]> {
	if (supabase) {
		let query = supabase
			.from('navigation_items')
			.select('id, label, href, sort_order, is_visible, navigation_menus(location)')
			.order('sort_order', { ascending: true });

		if (onlyVisible) {
			query = query.eq('is_visible', true);
		}

		const { data, error } = await query.returns<SupabaseNavRow[]>();
		if (error) {
			throw new Error(`Gagal memuat navigasi: ${error.message}`);
		}
		return (data ?? [])
			.filter((row) => row.navigation_menus !== null)
			.map((row) => ({
				id: row.id,
				location: row.navigation_menus!.location,
				label: row.label,
				href: row.href,
				sortOrder: row.sort_order,
				isVisible: row.is_visible
			}));
	}

	const local = await readLocalContent();
	const items = onlyVisible
		? local.navigationItems.filter((item) => item.isVisible)
		: local.navigationItems;
	return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createNavigationItem(
	input: NavItemInput,
	supabase?: SupabaseClient | null
): Promise<void> {
	if (supabase) {
		const { data: menu, error: menuError } = await supabase
			.from('navigation_menus')
			.select('id')
			.eq('location', input.location)
			.single<{ id: string }>();

		if (menuError || !menu) {
			throw new Error('Menu navigasi tidak ditemukan.');
		}

		const { error } = await supabase.from('navigation_items').insert({
			menu_id: menu.id,
			label: input.label,
			href: input.href,
			sort_order: input.sortOrder,
			is_visible: input.isVisible
		});

		if (error) {
			throw new Error(error.message);
		}
		return;
	}

	const local = await readLocalContent();
	local.navigationItems.push({
		id: randomUUID(),
		location: input.location,
		label: input.label,
		href: input.href,
		sortOrder: input.sortOrder,
		isVisible: input.isVisible
	});
	await writeLocalContent(local);
}

export async function deleteNavigationItem(
	id: string,
	supabase?: SupabaseClient | null
): Promise<void> {
	if (supabase) {
		const { error } = await supabase.from('navigation_items').delete().eq('id', id);
		if (error) {
			throw new Error(error.message);
		}
		return;
	}

	const local = await readLocalContent();
	local.navigationItems = local.navigationItems.filter((item) => item.id !== id);
	await writeLocalContent(local);
}
