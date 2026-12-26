import { fail } from '@sveltejs/kit';
import { requirePermission } from '#lib/server/auth.js';
import { FORM_SUBMISSION_STATUSES, type FormSubmissionStatus } from '#lib/schemas/forms.js';
import {
	deleteFormSubmission,
	listFormSubmissions,
	updateFormSubmissionStatus
} from '#lib/server/form-store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	await requirePermission(event, 'content.manage');
	const url = event.url;
	const rawStatus = url.searchParams.get('status') ?? 'all';
	const status: 'all' | FormSubmissionStatus = (
		FORM_SUBMISSION_STATUSES as readonly string[]
	).includes(rawStatus)
		? (rawStatus as FormSubmissionStatus)
		: 'all';
	const formId = url.searchParams.get('form') ?? 'all';

	const [allSubmissions, filteredSubmissions] = await Promise.all([
		listFormSubmissions(event.locals.supabase, { status: 'all', limit: 300 }),
		listFormSubmissions(event.locals.supabase, { status, formId, limit: 200 })
	]);

	const formMap = new Map<string, string>();
	let unreadCount = 0;
	for (const sub of allSubmissions) {
		if (!formMap.has(sub.formId)) {
			formMap.set(sub.formId, sub.formTitle);
		}
		if (sub.status === 'unread') unreadCount += 1;
	}

	return {
		submissions: filteredSubmissions,
		totalCount: allSubmissions.length,
		unreadCount,
		forms: [...formMap.entries()].map(([id, title]) => ({ id, title })),
		filters: { status, formId }
	};
};

export const actions: Actions = {
	setStatus: async (event) => {
		await requirePermission(event, 'content.manage');
		const formData = await event.request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const status = String(formData.get('status') ?? '').trim() as FormSubmissionStatus;
		if (!id || !(FORM_SUBMISSION_STATUSES as readonly string[]).includes(status)) {
			return fail(400, { error: 'Parameter status tidak valid.' });
		}
		const res = await updateFormSubmissionStatus(event.locals.supabase, id, status);
		if (!res.ok) return fail(500, { error: res.error ?? 'Gagal mengubah status.' });
		return { ok: true };
	},
	deleteSubmission: async (event) => {
		await requirePermission(event, 'content.manage');
		const formData = await event.request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'ID submission tidak ditemukan.' });
		const res = await deleteFormSubmission(event.locals.supabase, id);
		if (!res.ok) return fail(500, { error: res.error ?? 'Gagal menghapus data.' });
		return { ok: true };
	}
};
