import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';

const MEDIA_DIR = path.resolve(process.cwd(), '.karsabuilder');
const UPLOADS_DIR = path.join(MEDIA_DIR, 'uploads');
const MEDIA_META_FILE = path.join(MEDIA_DIR, 'media.json');

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MEDIA_TYPES = new Set([
	'image/png',
	'image/jpeg',
	'image/webp',
	'application/pdf'
]);

export interface MediaRecord {
	id: string;
	fileName: string;
	storagePath: string;
	publicUrl: string;
	mimeType: string;
	sizeBytes: number;
	altText: string;
	createdAt: string;
}

interface SupabaseMediaRow {
	id: string;
	file_name: string;
	storage_path: string;
	public_url: string;
	mime_type: string;
	size_bytes: number;
	alt_text: string;
	created_at: string;
}

async function readLocalMedia(): Promise<MediaRecord[]> {
	try {
		const raw = await readFile(MEDIA_META_FILE, 'utf-8');
		const parsed = JSON.parse(raw) as unknown;
		return Array.isArray(parsed) ? (parsed as MediaRecord[]) : [];
	} catch {
		return [];
	}
}

async function writeLocalMedia(items: MediaRecord[]): Promise<void> {
	await mkdir(MEDIA_DIR, { recursive: true });
	await writeFile(MEDIA_META_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

export async function listMedia(
	supabase?: SupabaseClient | null,
	limit = 100
): Promise<MediaRecord[]> {
	if (supabase) {
		const { data, error } = await supabase
			.from('media')
			.select(
				'id, file_name, storage_path, public_url, mime_type, size_bytes, alt_text, created_at'
			)
			.order('created_at', { ascending: false })
			.limit(limit)
			.returns<SupabaseMediaRow[]>();

		if (error) {
			throw new Error(error.message);
		}
		if (data) {
			return data.map((row) => ({
				id: row.id,
				fileName: row.file_name,
				storagePath: row.storage_path,
				publicUrl: row.public_url,
				mimeType: row.mime_type,
				sizeBytes: row.size_bytes,
				altText: row.alt_text,
				createdAt: row.created_at
			}));
		}
		return [];
	}

	return readLocalMedia();
}

export async function uploadMedia(
	file: File,
	altText: string,
	locals: App.Locals
): Promise<MediaRecord> {
	if (!ALLOWED_MEDIA_TYPES.has(file.type)) {
		throw new Error('Tipe file tidak didukung. Gunakan PNG, JPEG, WebP, atau PDF.');
	}
	if (file.size <= 0 || file.size > MAX_MEDIA_BYTES) {
		throw new Error('Ukuran file maksimal 5 MB.');
	}

	const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '-');
	const id = randomUUID();
	const storagePath = `${id}-${safeName}`;
	const rawBytes = new Uint8Array(await file.arrayBuffer());
	const r2BaseUrl = (process.env.R2_PUBLIC_BASE_URL ?? '').trim().replace(/\/+$/, '');

	if (locals.supabase) {
		let publicUrl = '';
		if (locals.mediaBucket && r2BaseUrl) {
			await locals.mediaBucket.put(storagePath, rawBytes, {
				httpMetadata: {
					contentType: file.type,
					cacheControl: 'public, max-age=31536000, immutable'
				}
			});
			publicUrl = `${r2BaseUrl}/${storagePath}`;
		} else {
			const { error: uploadError } = await locals.supabase.storage
				.from('media')
				.upload(storagePath, rawBytes, {
					contentType: file.type,
					cacheControl: '31536000',
					upsert: false
				});

			if (uploadError) {
				throw new Error(`Gagal upload ke Supabase Storage: ${uploadError.message}`);
			}

			const {
				data: { publicUrl: sbPublicUrl }
			} = locals.supabase.storage.from('media').getPublicUrl(storagePath);
			publicUrl = sbPublicUrl;
		}

		const { data: inserted, error: dbError } = await locals.supabase
			.from('media')
			.insert({
				id,
				file_name: safeName,
				storage_path: storagePath,
				public_url: publicUrl,
				mime_type: file.type,
				size_bytes: file.size,
				alt_text: altText.trim(),
				uploaded_by: locals.user?.id ?? null
			})
			.select(
				'id, file_name, storage_path, public_url, mime_type, size_bytes, alt_text, created_at'
			)
			.single<SupabaseMediaRow>();

		if (dbError || !inserted) {
			throw new Error(dbError?.message ?? 'Gagal menyimpan metadata media.');
		}

		return {
			id: inserted.id,
			fileName: inserted.file_name,
			storagePath: inserted.storage_path,
			publicUrl: inserted.public_url,
			mimeType: inserted.mime_type,
			sizeBytes: inserted.size_bytes,
			altText: inserted.alt_text,
			createdAt: inserted.created_at
		};
	}

	await mkdir(UPLOADS_DIR, { recursive: true });
	await writeFile(path.join(UPLOADS_DIR, storagePath), rawBytes);

	const record: MediaRecord = {
		id,
		fileName: safeName,
		storagePath,
		publicUrl: `/api/media/${id}`,
		mimeType: file.type,
		sizeBytes: file.size,
		altText: altText.trim(),
		createdAt: new Date().toISOString()
	};

	const items = await readLocalMedia();
	items.unshift(record);
	await writeLocalMedia(items);
	return record;
}

export async function deleteMedia(id: string, locals: App.Locals): Promise<void> {
	if (locals.supabase) {
		const { data: row } = await locals.supabase
			.from('media')
			.select('storage_path, public_url')
			.eq('id', id)
			.maybeSingle<{ storage_path: string; public_url: string }>();

		if (row?.storage_path) {
			const r2BaseUrl = (process.env.R2_PUBLIC_BASE_URL ?? '').trim().replace(/\/+$/, '');
			if (locals.mediaBucket && r2BaseUrl && row.public_url.startsWith(r2BaseUrl)) {
				await locals.mediaBucket.delete(row.storage_path).catch(() => {});
			} else {
				await locals.supabase.storage.from('media').remove([row.storage_path]);
			}
		}

		const { error } = await locals.supabase.from('media').delete().eq('id', id);
		if (error) {
			throw new Error(error.message);
		}
		return;
	}

	const items = await readLocalMedia();
	const target = items.find((item) => item.id === id);
	if (target) {
		await unlink(path.join(UPLOADS_DIR, path.basename(target.storagePath))).catch(() => {});
	}
	await writeLocalMedia(items.filter((item) => item.id !== id));
}

export async function updateMediaMetadata(
	id: string,
	patch: { altText: string; fileName?: string },
	locals: App.Locals
): Promise<MediaRecord | null> {
	const cleanAlt = patch.altText.trim().slice(0, 240);
	const cleanName = patch.fileName?.trim().slice(0, 140);

	if (locals.supabase) {
		const { createSupabaseAdminClient } = await import('#lib/server/supabase.js');
		const db = createSupabaseAdminClient() ?? locals.supabase;
		const updatePayload: { alt_text: string; file_name?: string } = { alt_text: cleanAlt };
		if (cleanName) updatePayload.file_name = cleanName;

		const { data, error } = await db
			.from('media')
			.update(updatePayload)
			.eq('id', id)
			.select(
				'id, file_name, storage_path, public_url, mime_type, size_bytes, alt_text, created_at'
			)
			.maybeSingle<SupabaseMediaRow>();

		if (error) {
			throw new Error(`Gagal memperbarui metadata media: ${error.message}`);
		}
		if (!data) return null;
		return {
			id: data.id,
			fileName: data.file_name,
			storagePath: data.storage_path,
			publicUrl: data.public_url,
			mimeType: data.mime_type,
			sizeBytes: data.size_bytes,
			altText: data.alt_text,
			createdAt: data.created_at
		};
	}

	const items = await readLocalMedia();
	let updated: MediaRecord | null = null;
	const next = items.map((item) => {
		if (item.id !== id) return item;
		updated = {
			...item,
			altText: cleanAlt,
			fileName: cleanName || item.fileName
		};
		return updated;
	});
	if (updated) {
		await writeLocalMedia(next);
	}
	return updated;
}

export async function bulkDeleteMedia(ids: string[], locals: App.Locals): Promise<number> {
	const uniqueIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
	let deleted = 0;
	for (const id of uniqueIds) {
		await deleteMedia(id, locals);
		deleted += 1;
	}
	return deleted;
}

export async function getLocalMediaFile(
	id: string
): Promise<{ record: MediaRecord; buffer: Buffer } | null> {
	const items = await readLocalMedia();
	const record = items.find((item) => item.id === id);
	if (!record) return null;

	try {
		const buffer = await readFile(path.join(UPLOADS_DIR, path.basename(record.storagePath)));
		return { record, buffer };
	} catch {
		return null;
	}
}
