import type { BuilderNode } from '#lib/builder/types.js';
import type { IndustryPreset, PresetPageBlueprint } from '#lib/schemas/preset.js';

function freshId(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneBuilderTreeWithFreshIds(nodes: BuilderNode[]): BuilderNode[] {
	return nodes.map((node) => ({
		...structuredClone(node),
		id: freshId(node.type),
		children: node.children.length > 0 ? cloneBuilderTreeWithFreshIds(node.children) : []
	}));
}

export function selectPresetHomepage(preset: IndustryPreset): PresetPageBlueprint {
	return preset.pages.find((p) => p.isHomepage) ?? preset.pages[0];
}

export function clonePresetPageTree(preset: IndustryPreset, pageSlug?: string): BuilderNode[] {
	const targetPage = pageSlug
		? (preset.pages.find((p) => p.slug === pageSlug) ?? selectPresetHomepage(preset))
		: selectPresetHomepage(preset);
	return cloneBuilderTreeWithFreshIds(targetPage.documentTree);
}

export function summarizePresetComponents(preset: IndustryPreset): string[] {
	const seen = new Set<string>();
	function walk(nodes: BuilderNode[]) {
		for (const n of nodes) {
			seen.add(n.type);
			if (n.children.length > 0) walk(n.children);
		}
	}
	for (const p of preset.pages) {
		walk(p.documentTree);
	}
	return [...seen];
}
