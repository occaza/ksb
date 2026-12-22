import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { error } from '@sveltejs/kit';
import {
	findModuleDefinition,
	MODULE_REGISTRY,
	type ModuleDefinition
} from '#lib/core/module-registry.js';

const STATE_DIR = path.resolve(process.cwd(), '.karsabuilder');
const STATE_FILE = path.join(STATE_DIR, 'modules.json');

export interface ModuleWithState extends ModuleDefinition {
	enabled: boolean;
}

type LocalModuleStateMap = Record<string, boolean>;

async function readLocalModuleStates(): Promise<LocalModuleStateMap> {
	try {
		const raw = await readFile(STATE_FILE, 'utf-8');
		return JSON.parse(raw) as LocalModuleStateMap;
	} catch {
		return {};
	}
}

async function writeLocalModuleStates(states: LocalModuleStateMap): Promise<void> {
	await mkdir(STATE_DIR, { recursive: true });
	await writeFile(STATE_FILE, JSON.stringify(states, null, 2), 'utf-8');
}

export async function getModuleStateMap(
	supabase?: SupabaseClient | null
): Promise<Record<string, boolean>> {
	const result: Record<string, boolean> = {};
	for (const mod of MODULE_REGISTRY) {
		result[mod.id] = mod.defaultEnabled;
	}

	if (supabase) {
		const { data, error: queryError } = await supabase
			.from('module_states')
			.select('id, enabled')
			.returns<Array<{ id: string; enabled: boolean }>>();

		if (queryError) {
			throw new Error(`Gagal memuat status modul: ${queryError.message}`);
		}
		if (data) {
			for (const row of data) {
				const def = findModuleDefinition(row.id);
				if (def) {
					result[row.id] = def.canDisable ? row.enabled : true;
				}
			}
		}
		return result;
	}

	const local = await readLocalModuleStates();
	for (const mod of MODULE_REGISTRY) {
		if (mod.canDisable && typeof local[mod.id] === 'boolean') {
			result[mod.id] = local[mod.id];
		}
	}
	return result;
}

export async function listModulesWithState(
	supabase?: SupabaseClient | null
): Promise<ModuleWithState[]> {
	const states = await getModuleStateMap(supabase);
	return MODULE_REGISTRY.map((mod) => ({
		...mod,
		enabled: states[mod.id] ?? mod.defaultEnabled
	}));
}

export async function isModuleEnabled(
	moduleId: string,
	supabase?: SupabaseClient | null
): Promise<boolean> {
	const def = findModuleDefinition(moduleId);
	if (!def) return false;
	if (!def.canDisable) return true;

	const states = await getModuleStateMap(supabase);
	return states[moduleId] ?? def.defaultEnabled;
}

export async function requireModuleEnabled(
	moduleId: string,
	supabase?: SupabaseClient | null
): Promise<void> {
	const enabled = await isModuleEnabled(moduleId, supabase);
	if (!enabled) {
		error(403, `Modul "${moduleId}" sedang dinonaktifkan.`);
	}
}

export async function setModuleEnabled(
	moduleId: string,
	enabled: boolean,
	supabase?: SupabaseClient | null
): Promise<void> {
	const def = findModuleDefinition(moduleId);
	if (!def) {
		throw new Error('Modul tidak ditemukan.');
	}
	if (!def.canDisable && !enabled) {
		throw new Error('Modul inti tidak dapat dinonaktifkan.');
	}

	if (supabase) {
		const { error: upsertError } = await supabase.from('module_states').upsert({
			id: moduleId,
			enabled,
			updated_at: new Date().toISOString()
		});

		if (upsertError) {
			throw new Error(upsertError.message);
		}
		return;
	}

	const local = await readLocalModuleStates();
	local[moduleId] = enabled;
	await writeLocalModuleStates(local);
}
