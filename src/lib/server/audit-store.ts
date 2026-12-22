import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';

const AUDIT_DIR = path.resolve(process.cwd(), '.karsabuilder');
const AUDIT_FILE = path.join(AUDIT_DIR, 'audit-logs.json');
const MAX_LOCAL_LOGS = 200;

export interface AuditLogRecord {
	id: string;
	actorEmail: string | null;
	action: string;
	targetType: string;
	targetId: string | null;
	createdAt: string;
}

interface SupabaseAuditRow {
	id: string;
	actor_email: string | null;
	action: string;
	target_type: string;
	target_id: string | null;
	created_at: string;
}

async function readLocalAuditLogs(): Promise<AuditLogRecord[]> {
	try {
		const raw = await readFile(AUDIT_FILE, 'utf-8');
		const parsed = JSON.parse(raw) as unknown;
		return Array.isArray(parsed) ? (parsed as AuditLogRecord[]) : [];
	} catch {
		return [];
	}
}

export async function recordAuditLog(
	input: {
		action: string;
		targetType: string;
		targetId?: string | null;
		metadata?: Record<string, unknown>;
	},
	locals: App.Locals
): Promise<void> {
	const actorEmail = locals.user?.email ?? 'dev@local';

	if (locals.supabase) {
		await locals.supabase.from('audit_logs').insert({
			actor_id: locals.user?.id ?? null,
			actor_email: actorEmail,
			action: input.action,
			target_type: input.targetType,
			target_id: input.targetId ?? null,
			metadata: input.metadata ?? {}
		});
		return;
	}

	const logs = await readLocalAuditLogs();
	logs.unshift({
		id: randomUUID(),
		actorEmail,
		action: input.action,
		targetType: input.targetType,
		targetId: input.targetId ?? null,
		createdAt: new Date().toISOString()
	});

	await mkdir(AUDIT_DIR, { recursive: true });
	await writeFile(AUDIT_FILE, JSON.stringify(logs.slice(0, MAX_LOCAL_LOGS), null, 2), 'utf-8');
}

export async function listAuditLogs(
	supabase?: SupabaseClient | null,
	limit = 50
): Promise<AuditLogRecord[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('audit_logs')
			.select('id, actor_email, action, target_type, target_id, created_at')
			.order('created_at', { ascending: false })
			.limit(limit)
			.returns<SupabaseAuditRow[]>();

		if (error) {
			throw new Error(`Gagal memuat audit log: ${error.message}`);
		}
		return (data ?? []).map((row) => ({
			id: row.id,
			actorEmail: row.actor_email,
			action: row.action,
			targetType: row.target_type,
			targetId: row.target_id,
			createdAt: row.created_at
		}));
	}

	const local = await readLocalAuditLogs();
	return local.slice(0, limit);
}
