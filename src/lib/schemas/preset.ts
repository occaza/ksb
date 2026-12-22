import { z } from 'zod';
import type { BuilderNode } from '#lib/builder/types.js';

const presetTreeSchema = z
	.array(
		z
			.object({
				id: z.string().trim().min(1),
				type: z.string().trim().min(1)
			})
			.passthrough()
	)
	.max(100) as unknown as z.ZodType<BuilderNode[]>;

export const presetCategorySchema = z.object({
	id: z.string().trim().min(1),
	name: z.string().trim().min(1),
	description: z.string().trim().min(1)
});

export type PresetCategory = z.infer<typeof presetCategorySchema>;

export const presetDesignTokensSchema = z.object({
	primaryColor: z.string().trim().optional(),
	accentColor: z.string().trim().optional(),
	backgroundColor: z.string().trim().optional(),
	textColor: z.string().trim().optional(),
	containerMaxWidth: z.string().trim().optional()
});

export type PresetDesignTokens = z.infer<typeof presetDesignTokensSchema>;

export const presetPageBlueprintSchema = z.object({
	id: z.string().trim().min(1),
	slug: z.string().trim().min(1),
	title: z.string().trim().min(1),
	isHomepage: z.boolean().default(false),
	documentTree: presetTreeSchema
});

export type PresetPageBlueprint = z.infer<typeof presetPageBlueprintSchema>;

export const industryPresetSchema = z.object({
	id: z.string().trim().min(1),
	slug: z.string().trim().min(1),
	name: z.string().trim().min(1),
	category: z.string().trim().min(1),
	description: z.string().trim().min(1),
	schemaVersion: z.number().int().min(1).default(1),
	tags: z.array(z.string()).default([]),
	featured: z.boolean().default(false),
	designTokens: presetDesignTokensSchema.default({}),
	pages: z.array(presetPageBlueprintSchema).min(1),
	requiredFeatures: z.array(z.string()).default([]),
	createdAt: z.string(),
	updatedAt: z.string()
});

export type IndustryPreset = z.infer<typeof industryPresetSchema>;
