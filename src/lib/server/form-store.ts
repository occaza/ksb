import type { SupabaseClient } from '@supabase/supabase-js';
import type { FormSubmissionStatus } from '#lib/schemas/forms.js';

export interface FormSubmissionEntry {
	key: string;
	label: string;
	value: string;
}

export interface FormSubmissionRecord {
	id: string;
	formId: string;
	formTitle: string;
	pagePath: string;
	entries: FormSubmissionEntry[];
	status: FormSubmissionStatus;
	createdAt: string;
}

function mapSubmissionRow(row: Record<string, unknown>): FormSubmissionRecord {
	const rawPayload =
		row.payload && typeof row.payload === 'object' ? (row.payload as Record<string, unknown>) : {};
	const entries: FormSubmissionEntry[] = Array.isArray(rawPayload.entries)
		? rawPayload.entries
				.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
				.map((item) => ({
					key: String(item.key ?? ''),
					label: String(item.label ?? item.key ?? ''),
					value: String(item.value ?? '')
				}))
		: Object.entries(rawPayload).map(([k, v]) => ({
				key: k,
				label: k,
				value: typeof v === 'string' ? v : JSON.stringify(v ?? '')
			}));

	const rawStatus = String(row.status ?? 'unread');
	const status: FormSubmissionStatus =
		rawStatus === 'read' || rawStatus === 'archived' ? rawStatus : 'unread';

	return {
		id: String(row.id),
		formId: String(row.form_id ?? ''),
		formTitle: String(row.form_title ?? 'Formulir'),
		pagePath: String(row.page_path ?? '/'),
		entries,
		status,
		createdAt: String(row.created_at ?? '')
	};
}

export async function insertFormSubmission(
	supabase: SupabaseClient | null,
	input: {
		formId: string;
		formTitle: string;
		pagePath: string;
		entries: FormSubmissionEntry[];
	}
): Promise<{ ok: boolean; error?: string }> {
	if (!supabase) return { ok: false, error: 'Database belum terhubung.' };

	// Jangan pakai .select() agar pengunjung non-admin tetap bisa insert tanpa hak SELECT
	const { error } = await supabase.from('form_submissions').insert({
		form_id: input.formId,
		form_title: input.formTitle,
		page_path: input.pagePath,
		payload: { entries: input.entries },
		status: 'unread'
	});

	if (error) {
		return { ok: false, error: error.message };
	}
	return { ok: true };
}

export async function listFormSubmissions(
	supabase: SupabaseClient | null,
	options: { status?: 'all' | FormSubmissionStatus; formId?: string; limit?: number } = {}
): Promise<FormSubmissionRecord[]> {
	if (!supabase) return [];

	let query = supabase
		.from('form_submissions')
		.select('id, form_id, form_title, page_path, payload, status, created_at')
		.order('created_at', { ascending: false })
		.limit(options.limit ?? 200);

	if (options.status && options.status !== 'all') {
		query = query.eq('status', options.status);
	}
	if (options.formId && options.formId !== 'all') {
		query = query.eq('form_id', options.formId);
	}

	const { data, error } = await query;
	if (error || !data) return [];
	return data.map((r) => mapSubmissionRow(r as Record<string, unknown>));
}

export async function updateFormSubmissionStatus(
	supabase: SupabaseClient | null,
	id: string,
	status: FormSubmissionStatus
): Promise<{ ok: boolean; error?: string }> {
	if (!supabase) return { ok: false, error: 'Database belum terhubung.' };
	const { error } = await supabase.from('form_submissions').update({ status }).eq('id', id);
	if (error) return { ok: false, error: error.message };
	return { ok: true };
}

export async function deleteFormSubmission(
	supabase: SupabaseClient | null,
	id: string
): Promise<{ ok: boolean; error?: string }> {
	if (!supabase) return { ok: false, error: 'Database belum terhubung.' };
	const { error } = await supabase.from('form_submissions').delete().eq('id', id);
	if (error) return { ok: false, error: error.message };
	return { ok: true };
}
