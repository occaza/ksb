import { z } from 'zod';

export const COMMENT_PROVIDERS = ['none', 'native', 'giscus', 'disqus'] as const;
export type CommentProvider = (typeof COMMENT_PROVIDERS)[number];

export const COMMENT_STATUSES = ['pending', 'approved', 'spam'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const commentSettingsSchema = z.object({
	provider: z.enum(COMMENT_PROVIDERS).default('native'),
	requireModeration: z.boolean().default(true),
	giscusRepo: z
		.string()
		.trim()
		.max(160)
		.refine((val) => val === '' || /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(val), {
			message: 'Format repo Giscus harus owner/repo.'
		})
		.default(''),
	giscusRepoId: z.string().trim().max(120).default(''),
	giscusCategory: z.string().trim().max(120).default(''),
	giscusCategoryId: z.string().trim().max(120).default(''),
	disqusShortname: z
		.string()
		.trim()
		.max(80)
		.refine((val) => val === '' || /^[a-z0-9-]+$/.test(val), {
			message: 'Shortname Disqus hanya boleh huruf kecil, angka, dan tanda hubung.'
		})
		.default('')
});

export const commentInputSchema = z.object({
	postId: z.string().trim().min(1),
	authorName: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
	authorEmail: z.string().trim().email('Format email tidak valid.').max(160),
	content: z
		.string()
		.trim()
		.min(3, 'Komentar terlalu singkat.')
		.max(2000, 'Komentar maksimal 2000 karakter.')
});

export type CommentSettings = z.infer<typeof commentSettingsSchema>;
export type CommentInput = z.infer<typeof commentInputSchema>;

export const DEFAULT_COMMENT_SETTINGS: CommentSettings = commentSettingsSchema.parse({});

export interface BlogCommentRecord {
	id: string;
	postId: string;
	postTitle?: string;
	postSlug?: string;
	authorName: string;
	authorEmail: string;
	content: string;
	status: CommentStatus;
	createdAt: string;
}
