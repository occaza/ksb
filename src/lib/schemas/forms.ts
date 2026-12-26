import { z } from 'zod';

export const FORM_FIELD_TYPES = [
	'text',
	'email',
	'tel',
	'number',
	'textarea',
	'select',
	'checkbox'
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const FORM_FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
	text: 'Teks Singkat',
	email: 'Email',
	tel: 'Telepon / WhatsApp',
	number: 'Angka',
	textarea: 'Paragraf / Pesan',
	select: 'Pilihan Dropdown',
	checkbox: 'Centang (Ya/Tidak)'
};

export const formFieldSchema = z.object({
	id: z.string().trim().min(1).max(60),
	label: z.string().trim().min(1).max(120),
	type: z.enum(FORM_FIELD_TYPES).default('text'),
	placeholder: z.string().max(160).default(''),
	required: z.boolean().default(false),
	width: z.enum(['full', 'half']).default('full'),
	options: z.string().max(600).default('')
});

export type FormFieldConfig = z.infer<typeof formFieldSchema>;

export const DEFAULT_FORM_FIELDS: FormFieldConfig[] = [
	{
		id: 'nama',
		label: 'Nama Lengkap',
		type: 'text',
		placeholder: 'Nama Anda',
		required: true,
		width: 'half',
		options: ''
	},
	{
		id: 'email',
		label: 'Email',
		type: 'email',
		placeholder: 'nama@email.com',
		required: false,
		width: 'half',
		options: ''
	},
	{
		id: 'telepon',
		label: 'Nomor Telepon / WhatsApp',
		type: 'tel',
		placeholder: '08123456789',
		required: false,
		width: 'full',
		options: ''
	},
	{
		id: 'pesan',
		label: 'Pesan',
		type: 'textarea',
		placeholder: 'Tuliskan kebutuhan atau pertanyaan Anda...',
		required: true,
		width: 'full',
		options: ''
	}
];

export const FORM_SUBMISSION_STATUSES = ['unread', 'read', 'archived'] as const;
export type FormSubmissionStatus = (typeof FORM_SUBMISSION_STATUSES)[number];

export const formSubmissionInputSchema = z.object({
	formId: z.string().trim().min(1).max(120),
	formTitle: z.string().trim().min(1).max(160).default('Formulir'),
	pagePath: z.string().trim().max(300).default('/'),
	notifyEmail: z.boolean().default(true),
	notifyTelegram: z.boolean().default(true),
	turnstileToken: z.string().max(4000).optional().default(''),
	entries: z
		.array(
			z.object({
				key: z.string().trim().min(1).max(80),
				label: z.string().trim().min(1).max(120),
				value: z.string().max(4000)
			})
		)
		.min(1)
		.max(40)
});
