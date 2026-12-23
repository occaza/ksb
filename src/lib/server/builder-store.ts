import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { BuilderDocument, BuilderNode } from '#lib/builder/types.js';
import { getDefaultBuilderTree } from '#lib/builder/widget-registry.js';
import { builderDocumentSchema, builderTreeSchema } from '#lib/schemas/builder.js';
import { sanitizeBlogHtml } from '#lib/server/sanitize.js';

const STATE_DIR = path.resolve(process.cwd(), '.karsabuilder');
const DOCS_FILE = path.join(STATE_DIR, 'builder-documents.json');

interface SupabaseBuilderRow {
	id: string;
	doc_type: string;
	title: string;
	status: string;
	tree: unknown;
	updated_at: string;
}

export function sanitizeBuilderTree(tree: BuilderNode[]): BuilderNode[] {
	return tree.map((node) => {
		let nextSettings = node.settings;
		if (node.type === 'text_editor' && typeof node.settings.html === 'string') {
			nextSettings = { ...node.settings, html: sanitizeBlogHtml(node.settings.html) };
		} else if (node.type === 'html' && typeof node.settings.code === 'string') {
			nextSettings = { ...node.settings, code: sanitizeBlogHtml(node.settings.code) };
		}
		return {
			...node,
			settings: nextSettings,
			children: node.children.length > 0 ? sanitizeBuilderTree(node.children) : []
		};
	});
}

function createEmptyDocument(id: string): BuilderDocument {
	const isGlobalTemplate = id.startsWith('global:');
	const title =
		id === 'homepage'
			? 'Homepage'
			: id === 'global:header'
				? 'Global Header'
				: id === 'global:footer'
					? 'Global Footer'
					: id;
	const defaultTree = getDefaultBuilderTree(id) ?? [];
	return {
		id,
		docType: isGlobalTemplate ? 'template' : 'page',
		title,
		status: 'published',
		tree: defaultTree,
		updatedAt: new Date().toISOString()
	};
}

async function readLocalDocs(): Promise<Record<string, BuilderDocument>> {
	try {
		const raw = await readFile(DOCS_FILE, 'utf-8');
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		return parsed && typeof parsed === 'object' ? (parsed as Record<string, BuilderDocument>) : {};
	} catch {
		return {};
	}
}

async function writeLocalDocs(docs: Record<string, BuilderDocument>): Promise<void> {
	await mkdir(STATE_DIR, { recursive: true });
	await writeFile(DOCS_FILE, JSON.stringify(docs, null, 2), 'utf-8');
}

export async function getBuilderDocument(
	id: string,
	supabase?: SupabaseClient | null
): Promise<BuilderDocument> {
	if (supabase) {
		const { data, error } = await supabase
			.from('builder_documents')
			.select('id, doc_type, title, status, tree, updated_at')
			.eq('id', id)
			.maybeSingle<SupabaseBuilderRow>();

		if (error) {
			throw new Error(`Gagal memuat dokumen builder: ${error.message}`);
		}

		if (!data) {
			return createEmptyDocument(id);
		}

		const parsed = builderDocumentSchema.safeParse({
			id: data.id,
			docType: data.doc_type,
			title: data.title,
			status: data.status,
			tree: data.tree,
			updatedAt: data.updated_at
		});
		return parsed.success ? parsed.data : createEmptyDocument(id);
	}

	const docs = await readLocalDocs();
	const rawDoc = docs[id];
	if (!rawDoc) return createEmptyDocument(id);
	const parsed = builderDocumentSchema.safeParse(rawDoc);
	return parsed.success ? parsed.data : createEmptyDocument(id);
}

export async function saveBuilderDocument(
	doc: {
		id: string;
		docType?: 'page' | 'listing' | 'template';
		title?: string;
		status?: 'draft' | 'published';
		tree: BuilderNode[];
	},
	supabase?: SupabaseClient | null
): Promise<BuilderDocument> {
	const validatedTree = builderTreeSchema.parse(doc.tree);
	const next: BuilderDocument = builderDocumentSchema.parse({
		id: doc.id,
		docType: doc.docType ?? 'page',
		title: doc.title ?? (doc.id === 'homepage' ? 'Homepage' : doc.id),
		status: doc.status ?? 'published',
		tree: validatedTree,
		updatedAt: new Date().toISOString()
	});

	if (supabase) {
		const { error } = await supabase.from('builder_documents').upsert({
			id: next.id,
			doc_type: next.docType,
			title: next.title,
			status: next.status,
			tree: next.tree,
			updated_at: next.updatedAt
		});
		if (error) {
			throw new Error(error.message);
		}
		return next;
	}

	const docs = await readLocalDocs();
	docs[next.id] = next;
	await writeLocalDocs(docs);
	return next;
}

export async function deleteBuilderDocument(
	id: string,
	supabase?: SupabaseClient | null
): Promise<void> {
	if (supabase) {
		await supabase.from('builder_documents').delete().eq('id', id);
		return;
	}

	const docs = await readLocalDocs();
	if (id in docs) {
		delete docs[id];
		await writeLocalDocs(docs);
	}
}

export async function renameBuilderDocument(
	oldId: string,
	newId: string,
	supabase?: SupabaseClient | null
): Promise<void> {
	if (oldId === newId) return;

	if (supabase) {
		await supabase
			.from('builder_documents')
			.update({ id: newId, title: newId, updated_at: new Date().toISOString() })
			.eq('id', oldId);
		return;
	}

	const docs = await readLocalDocs();
	if (docs[oldId]) {
		docs[newId] = { ...docs[oldId], id: newId, title: newId, updatedAt: new Date().toISOString() };
		delete docs[oldId];
		await writeLocalDocs(docs);
	}
}

export async function listBuilderTemplates(
	supabase?: SupabaseClient | null
): Promise<BuilderDocument[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('builder_documents')
			.select('id, doc_type, title, status, tree, updated_at')
			.eq('doc_type', 'template')
			.order('updated_at', { ascending: false })
			.returns<SupabaseBuilderRow[]>();

		if (error) {
			return [];
		}

		const items: BuilderDocument[] = [];
		for (const row of data ?? []) {
			const parsed = builderDocumentSchema.safeParse({
				id: row.id,
				docType: row.doc_type,
				title: row.title,
				status: row.status,
				tree: row.tree,
				updatedAt: row.updated_at
			});
			if (parsed.success) items.push(parsed.data);
		}
		return items;
	}

	const docs = await readLocalDocs();
	return Object.values(docs)
		.filter((doc) => doc.docType === 'template')
		.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function restoreDefaultBuilderDocument(
	docId: string,
	supabase?: SupabaseClient | null
): Promise<BuilderDocument | null> {
	const defaultTree = getDefaultBuilderTree(docId);
	if (!defaultTree) return null;

	const current = await getBuilderDocument(docId, supabase);
	if (current.tree.length > 0) {
		const stamp = new Date().toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
		const label =
			docId === 'global:header' ? 'Header' : docId === 'global:footer' ? 'Footer' : 'Homepage';
		await saveBuilderDocument(
			{
				id: `template:backup-${docId.replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
				docType: 'template',
				title: `Backup ${label} (${stamp})`,
				status: 'published',
				tree: current.tree
			},
			supabase
		).catch(() => {});
	}

	return saveBuilderDocument(
		{
			id: docId,
			docType: docId.startsWith('global:') ? 'template' : 'page',
			title:
				docId === 'homepage'
					? 'Homepage'
					: docId === 'global:header'
						? 'Global Header'
						: 'Global Footer',
			status: 'published',
			tree: defaultTree
		},
		supabase
	);
}
