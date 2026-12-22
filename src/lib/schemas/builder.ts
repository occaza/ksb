import { z } from 'zod';
import type { BuilderNode, NodeStyleConfig } from '#lib/builder/types.js';

function getMaxTreeDepth(tree: BuilderNode[], depth = 1): number {
	let max = 0;
	for (const node of tree) {
		const childDepth = node.children.length > 0 ? getMaxTreeDepth(node.children, depth + 1) : depth;
		if (childDepth > max) max = childDepth;
	}
	return max;
}

const safeStyleString = z.string().max(240).optional();

export const nodeStyleConfigSchema: z.ZodType<NodeStyleConfig> = z
	.object({
		display: z.enum(['flex', 'grid', 'block']).optional(),
		flexDirection: z.enum(['row', 'column', 'row-reverse', 'column-reverse']).optional(),
		flexWrap: z.enum(['nowrap', 'wrap']).optional(),
		gridColumns: safeStyleString,
		gap: safeStyleString,
		alignItems: safeStyleString,
		justifyContent: safeStyleString,

		width: safeStyleString,
		height: safeStyleString,
		minWidth: safeStyleString,
		maxWidth: safeStyleString,
		minHeight: safeStyleString,
		maxHeight: safeStyleString,

		marginTop: safeStyleString,
		marginRight: safeStyleString,
		marginBottom: safeStyleString,
		marginLeft: safeStyleString,

		paddingTop: safeStyleString,
		paddingRight: safeStyleString,
		paddingBottom: safeStyleString,
		paddingLeft: safeStyleString,

		backgroundColor: safeStyleString,
		backgroundGradient: safeStyleString,
		backgroundImage: safeStyleString,
		backgroundPosition: safeStyleString,
		backgroundSize: safeStyleString,

		borderWidth: safeStyleString,
		borderStyle: z.enum(['none', 'solid', 'dashed', 'dotted']).optional(),
		borderColor: safeStyleString,
		borderRadius: safeStyleString,
		boxShadow: safeStyleString,

		overflow: z.enum(['visible', 'hidden', 'auto']).optional(),
		position: z.enum(['static', 'relative', 'absolute', 'sticky']).optional(),
		zIndex: safeStyleString,

		color: safeStyleString,
		fontFamily: safeStyleString,
		fontSize: safeStyleString,
		fontWeight: safeStyleString,
		lineHeight: safeStyleString,
		textAlign: z.enum(['left', 'center', 'right', 'justify']).optional()
	})
	.default({});

export const nodeAnimationSchema = z
	.object({
		entrance: z
			.enum(['none', 'fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'zoom-in'])
			.optional(),
		durationMs: z.number().min(100).max(3000).optional(),
		delayMs: z.number().min(0).max(3000).optional(),
		once: z.boolean().optional(),
		hoverEffect: z.enum(['none', 'lift', 'scale', 'glow']).optional()
	})
	.optional();

export const builderNodeSchema: z.ZodType<BuilderNode> = z.lazy(() =>
	z.object({
		id: z.string().trim().min(1).max(80),
		type: z.string().trim().min(1).max(60),
		label: z.string().trim().max(100).optional(),
		hidden: z.boolean().optional(),
		settings: z.record(z.string(), z.unknown()).default({}),
		styles: nodeStyleConfigSchema,
		responsive: z
			.object({
				tablet: nodeStyleConfigSchema.optional(),
				mobile: nodeStyleConfigSchema.optional(),
				hideOnDesktop: z.boolean().optional(),
				hideOnTablet: z.boolean().optional(),
				hideOnMobile: z.boolean().optional()
			})
			.default({}),
		animation: nodeAnimationSchema,
		classes: z.array(z.string().trim().max(64)).max(20).default([]),
		children: z.array(builderNodeSchema).max(100).default([])
	})
);

export const builderTreeSchema = z
	.array(builderNodeSchema)
	.max(100)
	.refine((tree) => getMaxTreeDepth(tree) <= 12, {
		message: 'Kedalaman container bersarang maksimal 12 level.'
	});

export const builderDocumentSchema = z.object({
	id: z.string().trim().min(1).max(80),
	docType: z.enum(['page', 'listing', 'template']).default('page'),
	title: z.string().trim().min(1).max(120).default('Homepage'),
	status: z.enum(['draft', 'published']).default('published'),
	tree: builderTreeSchema,
	updatedAt: z.string().default(() => new Date().toISOString())
});
