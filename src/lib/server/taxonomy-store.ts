import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	DEFAULT_SYSTEM_TAXONOMIES,
	type TaxonomyInput,
	type TaxonomyRecord,
	type TermInput,
	type TermRecord,
	type TermSummary
} from '#lib/schemas/taxonomy.js';

const DATA_DIR = path.resolve(process.cwd(), '.karsabuilder');
const TAXONOMIES_FILE = path.join(DATA_DIR, 'taxonomies.json');
const TERMS_FILE = path.join(DATA_DIR, 'terms.json');
const RELATIONSHIPS_FILE = path.join(DATA_DIR, 'term-relationships.json');

interface SupabaseTaxonomyRow {
	id: string;
	slug: string;
	name: string;
	description: string;
	hierarchical: boolean;
	object_types: string[] | null;
	is_system: boolean;
	updated_at: string;
}

interface SupabaseTermRow {
	id: string;
	taxonomy_slug: string;
	slug: string;
	name: string;
	description: string;
	parent_id: string | null;
	color: string;
	updated_at: string;
}

interface LocalRelationship {
	objectType: string;
	objectId: string;
	termId: string;
}

function mapTaxonomyRow(row: SupabaseTaxonomyRow): TaxonomyRecord {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		description: row.description ?? '',
		hierarchical: Boolean(row.hierarchical),
		objectTypes: Array.isArray(row.object_types) && row.object_types.length > 0 ? row.object_types : ['post'],
		isSystem: Boolean(row.is_system),
		updatedAt: row.updated_at
	};
}

function mapTermRow(row: SupabaseTermRow): TermRecord {
	return {
		id: row.id,
		taxonomySlug: row.taxonomy_slug,
		slug: row.slug,
		name: row.name,
		description: row.description ?? '',
		parentId: row.parent_id ?? null,
		color: row.color ?? '',
		updatedAt: row.updated_at
	};
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
	try {
		const raw = await readFile(filePath, 'utf-8');
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
}

async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
	await mkdir(DATA_DIR, { recursive: true });
	await writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

async function readLocalTaxonomies(): Promise<TaxonomyRecord[]> {
	const existing = await readJsonFile<TaxonomyRecord[]>(TAXONOMIES_FILE, []);
	if (existing.length > 0) return existing;

	const now = new Date().toISOString();
	const seeded: TaxonomyRecord[] = DEFAULT_SYSTEM_TAXONOMIES.map((item) => ({
		...item,
		updatedAt: now
	}));
	await writeJsonFile(TAXONOMIES_FILE, seeded);
	return seeded;
}

async function readLocalTerms(): Promise<TermRecord[]> {
	return readJsonFile<TermRecord[]>(TERMS_FILE, []);
}

async function readLocalRelationships(): Promise<LocalRelationship[]> {
	return readJsonFile<LocalRelationship[]>(RELATIONSHIPS_FILE, []);
}

export async function listTaxonomies(
	supabase?: SupabaseClient | null,
	objectType?: string
): Promise<TaxonomyRecord[]> {
	let items: TaxonomyRecord[];
	if (supabase) {
		const { data, error } = await supabase
			.from('taxonomies')
			.select('id, slug, name, description, hierarchical, object_types, is_system, updated_at')
			.order('is_system', { ascending: false })
			.order('name', { ascending: true })
			.returns<SupabaseTaxonomyRow[]>();
		if (error) {
			throw new Error(`Gagal memuat taksonomi: ${error.message}`);
		}
		items = (data ?? []).map(mapTaxonomyRow);
	} else {
		items = await readLocalTaxonomies();
	}

	if (!objectType) return items;
	return items.filter((tax) => tax.objectTypes.includes(objectType));
}

export async function upsertTaxonomy(
	input: TaxonomyInput,
	supabase?: SupabaseClient | null
): Promise<TaxonomyRecord> {
	const now = new Date().toISOString();

	if (supabase) {
		if (input.id) {
			const { data: existing } = await supabase
				.from('taxonomies')
				.select('id, slug, is_system')
				.eq('id', input.id)
				.maybeSingle<{ id: string; slug: string; is_system: boolean }>();

			const payload = {
				slug: existing?.is_system ? existing.slug : input.slug,
				name: input.name,
				description: input.description,
				hierarchical: input.hierarchical,
				object_types: input.objectTypes,
				updated_at: now
			};

			const { data, error } = await supabase
				.from('taxonomies')
				.update(payload)
				.eq('id', input.id)
				.select('id, slug, name, description, hierarchical, object_types, is_system, updated_at')
				.single<SupabaseTaxonomyRow>();
			if (error || !data) {
				throw new Error(error?.message ?? 'Gagal memperbarui taksonomi.');
			}
			return mapTaxonomyRow(data);
		}

		const { data, error } = await supabase
			.from('taxonomies')
			.insert({
				slug: input.slug,
				name: input.name,
				description: input.description,
				hierarchical: input.hierarchical,
				object_types: input.objectTypes,
				is_system: false,
				updated_at: now
			})
			.select('id, slug, name, description, hierarchical, object_types, is_system, updated_at')
			.single<SupabaseTaxonomyRow>();

		if (error || !data) {
			throw new Error(error?.message ?? 'Gagal membuat taksonomi.');
		}
		return mapTaxonomyRow(data);
	}

	const local = await readLocalTaxonomies();
	const idx = input.id
		? local.findIndex((t) => t.id === input.id)
		: local.findIndex((t) => t.slug === input.slug);

	if (idx >= 0) {
		const existing = local[idx];
		const updated: TaxonomyRecord = {
			...existing,
			slug: existing.isSystem ? existing.slug : input.slug,
			name: input.name,
			description: input.description,
			hierarchical: input.hierarchical,
			objectTypes: input.objectTypes,
			updatedAt: now
		};
		local[idx] = updated;
		await writeJsonFile(TAXONOMIES_FILE, local);
		return updated;
	}

	const created: TaxonomyRecord = {
		id: randomUUID(),
		slug: input.slug,
		name: input.name,
		description: input.description,
		hierarchical: input.hierarchical,
		objectTypes: input.objectTypes,
		isSystem: false,
		updatedAt: now
	};
	local.push(created);
	await writeJsonFile(TAXONOMIES_FILE, local);
	return created;
}

export async function deleteTaxonomy(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		const { data: existing, error: fetchError } = await supabase
			.from('taxonomies')
			.select('id, is_system')
			.eq('id', id)
			.maybeSingle<{ id: string; is_system: boolean }>();
		if (fetchError) throw new Error(fetchError.message);
		if (!existing) return;
		if (existing.is_system) {
			throw new Error('Taksonomi bawaan sistem tidak dapat dihapus.');
		}
		const { error } = await supabase.from('taxonomies').delete().eq('id', id);
		if (error) throw new Error(error.message);
		return;
	}

	const local = await readLocalTaxonomies();
	const target = local.find((t) => t.id === id);
	if (!target) return;
	if (target.isSystem) {
		throw new Error('Taksonomi bawaan sistem tidak dapat dihapus.');
	}

	const nextTaxonomies = local.filter((t) => t.id !== id);
	const terms = await readLocalTerms();
	const removedTermIds = new Set(
		terms.filter((term) => term.taxonomySlug === target.slug).map((term) => term.id)
	);
	const nextTerms = terms.filter((term) => term.taxonomySlug !== target.slug);
	const relationships = await readLocalRelationships();
	const nextRelationships = relationships.filter((rel) => !removedTermIds.has(rel.termId));

	await writeJsonFile(TAXONOMIES_FILE, nextTaxonomies);
	await writeJsonFile(TERMS_FILE, nextTerms);
	await writeJsonFile(RELATIONSHIPS_FILE, nextRelationships);
}

export async function listTerms(
	supabase?: SupabaseClient | null,
	taxonomySlug?: string
): Promise<TermRecord[]> {
	if (supabase) {
		let query = supabase
			.from('terms')
			.select('id, taxonomy_slug, slug, name, description, parent_id, color, updated_at')
			.order('name', { ascending: true });
		if (taxonomySlug) {
			query = query.eq('taxonomy_slug', taxonomySlug);
		}
		const { data, error } = await query.returns<SupabaseTermRow[]>();
		if (error) {
			throw new Error(`Gagal memuat daftar term: ${error.message}`);
		}
		return (data ?? []).map(mapTermRow);
	}

	const local = await readLocalTerms();
	const filtered = taxonomySlug ? local.filter((t) => t.taxonomySlug === taxonomySlug) : local;
	return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
}

export async function upsertTerm(
	input: TermInput,
	supabase?: SupabaseClient | null
): Promise<TermRecord> {
	const now = new Date().toISOString();
	const cleanParentId = input.parentId && input.parentId !== input.id ? input.parentId : null;

	if (supabase) {
		const payload = {
			taxonomy_slug: input.taxonomySlug,
			slug: input.slug,
			name: input.name,
			description: input.description,
			parent_id: cleanParentId,
			color: input.color,
			updated_at: now
		};

		const query = input.id
			? supabase.from('terms').update(payload).eq('id', input.id)
			: supabase.from('terms').upsert(payload, { onConflict: 'taxonomy_slug,slug' });

		const { data, error } = await query
			.select('id, taxonomy_slug, slug, name, description, parent_id, color, updated_at')
			.single<SupabaseTermRow>();
		if (error || !data) {
			throw new Error(error?.message ?? 'Gagal menyimpan term.');
		}
		return mapTermRow(data);
	}

	const local = await readLocalTerms();
	const idx = input.id
		? local.findIndex((t) => t.id === input.id)
		: local.findIndex((t) => t.taxonomySlug === input.taxonomySlug && t.slug === input.slug);

	const record: TermRecord = {
		id: input.id || (idx >= 0 ? local[idx].id : randomUUID()),
		taxonomySlug: input.taxonomySlug,
		slug: input.slug,
		name: input.name,
		description: input.description,
		parentId: cleanParentId,
		color: input.color,
		updatedAt: now
	};

	if (idx >= 0) {
		local[idx] = record;
	} else {
		local.push(record);
	}
	await writeJsonFile(TERMS_FILE, local);
	return record;
}

export async function deleteTerm(id: string, supabase?: SupabaseClient | null): Promise<void> {
	if (supabase) {
		const { error } = await supabase.from('terms').delete().eq('id', id);
		if (error) throw new Error(error.message);
		return;
	}

	const local = await readLocalTerms();
	const nextTerms = local
		.filter((t) => t.id !== id)
		.map((t) => (t.parentId === id ? { ...t, parentId: null } : t));
	const relationships = await readLocalRelationships();
	const nextRelationships = relationships.filter((rel) => rel.termId !== id);

	await writeJsonFile(TERMS_FILE, nextTerms);
	await writeJsonFile(RELATIONSHIPS_FILE, nextRelationships);
}

export async function getObjectTermsMap(
	objectType: string,
	objectIds: string[],
	supabase?: SupabaseClient | null
): Promise<Record<string, TermSummary[]>> {
	const result: Record<string, TermSummary[]> = {};
	if (objectIds.length === 0) return result;

	if (supabase) {
		const { data, error } = await supabase
			.from('term_relationships')
			.select('object_id, terms(id, taxonomy_slug, slug, name, color)')
			.eq('object_type', objectType)
			.in('object_id', objectIds);

		if (error) {
			throw new Error(`Gagal memuat relasi term: ${error.message}`);
		}

		for (const row of data ?? []) {
			const objId = String((row as { object_id: string }).object_id);
			const termRaw = (row as { terms?: unknown }).terms;
			const term = Array.isArray(termRaw) ? termRaw[0] : termRaw;
			if (term && typeof term === 'object') {
				const t = term as {
					id: string;
					taxonomy_slug: string;
					slug: string;
					name: string;
					color?: string;
				};
				if (!result[objId]) result[objId] = [];
				result[objId].push({
					id: t.id,
					taxonomySlug: t.taxonomy_slug,
					slug: t.slug,
					name: t.name,
					color: t.color ?? ''
				});
			}
		}
		return result;
	}

	const [relationships, terms] = await Promise.all([readLocalRelationships(), readLocalTerms()]);
	const termMap = new Map(terms.map((t) => [t.id, t]));
	const idSet = new Set(objectIds);

	for (const rel of relationships) {
		if (rel.objectType !== objectType || !idSet.has(rel.objectId)) continue;
		const term = termMap.get(rel.termId);
		if (!term) continue;
		if (!result[rel.objectId]) result[rel.objectId] = [];
		result[rel.objectId].push({
			id: term.id,
			taxonomySlug: term.taxonomySlug,
			slug: term.slug,
			name: term.name,
			color: term.color
		});
	}
	return result;
}

export async function setObjectTerms(
	objectType: string,
	objectId: string,
	termIds: string[],
	supabase?: SupabaseClient | null
): Promise<void> {
	const uniqueIds = Array.from(new Set(termIds.map((id) => id.trim()).filter(Boolean)));

	if (supabase) {
		const { error: delError } = await supabase
			.from('term_relationships')
			.delete()
			.eq('object_type', objectType)
			.eq('object_id', objectId);
		if (delError) {
			throw new Error(`Gagal memperbarui term: ${delError.message}`);
		}

		if (uniqueIds.length > 0) {
			const rows = uniqueIds.map((termId) => ({
				object_type: objectType,
				object_id: objectId,
				term_id: termId
			}));
			const { error: insError } = await supabase.from('term_relationships').insert(rows);
			if (insError) {
				throw new Error(`Gagal menyimpan term: ${insError.message}`);
			}
		}
		return;
	}

	const relationships = await readLocalRelationships();
	const filtered = relationships.filter(
		(rel) => !(rel.objectType === objectType && rel.objectId === objectId)
	);
	for (const termId of uniqueIds) {
		filtered.push({ objectType, objectId, termId });
	}
	await writeJsonFile(RELATIONSHIPS_FILE, filtered);
}

export async function deleteObjectTerms(
	objectType: string,
	objectId: string,
	supabase?: SupabaseClient | null
): Promise<void> {
	await setObjectTerms(objectType, objectId, [], supabase);
}
