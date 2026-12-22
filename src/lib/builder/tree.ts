import type { BuilderNode } from '#lib/builder/types.js';

export function createNodeId(prefix = 'node'): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function findNodeById(tree: BuilderNode[], id: string): BuilderNode | null {
	for (const node of tree) {
		if (node.id === id) return node;
		if (node.children.length > 0) {
			const found = findNodeById(node.children, id);
			if (found) return found;
		}
	}
	return null;
}

export function insertNode(
	tree: BuilderNode[],
	parentId: string | null,
	newNode: BuilderNode,
	index?: number
): BuilderNode[] {
	if (parentId === null) {
		const next = [...tree];
		if (index !== undefined && index >= 0 && index <= next.length) {
			next.splice(index, 0, newNode);
		} else {
			next.push(newNode);
		}
		return next;
	}

	return tree.map((node) => {
		if (node.id === parentId) {
			const nextChildren = [...node.children];
			if (index !== undefined && index >= 0 && index <= nextChildren.length) {
				nextChildren.splice(index, 0, newNode);
			} else {
				nextChildren.push(newNode);
			}
			return { ...node, children: nextChildren };
		}
		if (node.children.length > 0) {
			return { ...node, children: insertNode(node.children, parentId, newNode, index) };
		}
		return node;
	});
}

export function updateNode(
	tree: BuilderNode[],
	id: string,
	updater: (node: BuilderNode) => BuilderNode
): BuilderNode[] {
	return tree.map((node) => {
		if (node.id === id) {
			return updater(node);
		}
		if (node.children.length > 0) {
			return { ...node, children: updateNode(node.children, id, updater) };
		}
		return node;
	});
}

export function removeNode(tree: BuilderNode[], id: string): BuilderNode[] {
	return tree
		.filter((node) => node.id !== id)
		.map((node) =>
			node.children.length > 0 ? { ...node, children: removeNode(node.children, id) } : node
		);
}

export function cloneNodeWithFreshIds(node: BuilderNode): BuilderNode {
	const plain = JSON.parse(JSON.stringify(node)) as BuilderNode;
	return {
		...plain,
		id: createNodeId(plain.type),
		children: plain.children.map(cloneNodeWithFreshIds)
	};
}

function isNodeOrDescendant(node: BuilderNode, targetId: string): boolean {
	if (node.id === targetId) return true;
	return node.children.some((child) => isNodeOrDescendant(child, targetId));
}

export function moveNodeToTarget(
	tree: BuilderNode[],
	sourceId: string,
	targetParentId: string | null,
	targetIndex?: number
): BuilderNode[] {
	if (sourceId === targetParentId) return tree;
	const sourceNode = findNodeById(tree, sourceId);
	if (!sourceNode) return tree;
	if (targetParentId && isNodeOrDescendant(sourceNode, targetParentId)) {
		return tree;
	}

	const withoutSource = removeNode(tree, sourceId);
	return insertNode(withoutSource, targetParentId, sourceNode, targetIndex);
}

export function duplicateNode(
	tree: BuilderNode[],
	id: string
): { tree: BuilderNode[]; duplicatedId: string | null } {
	let duplicatedId: string | null = null;

	function walk(nodes: BuilderNode[]): BuilderNode[] {
		const next: BuilderNode[] = [];
		for (const node of nodes) {
			if (node.id === id) {
				const copy = cloneNodeWithFreshIds(node);
				duplicatedId = copy.id;
				next.push(node, copy);
			} else if (node.children.length > 0) {
				next.push({ ...node, children: walk(node.children) });
			} else {
				next.push(node);
			}
		}
		return next;
	}

	return { tree: walk(tree), duplicatedId };
}

export function moveNode(tree: BuilderNode[], id: string, delta: -1 | 1): BuilderNode[] {
	const idx = tree.findIndex((n) => n.id === id);
	if (idx >= 0) {
		const target = idx + delta;
		if (target < 0 || target >= tree.length) return tree;
		const next = [...tree];
		const [item] = next.splice(idx, 1);
		next.splice(target, 0, item);
		return next;
	}

	return tree.map((node) =>
		node.children.length > 0 ? { ...node, children: moveNode(node.children, id, delta) } : node
	);
}

export function getMaxTreeDepth(tree: BuilderNode[], depth = 1): number {
	let max = 0;
	for (const node of tree) {
		const childDepth = node.children.length > 0 ? getMaxTreeDepth(node.children, depth + 1) : depth;
		if (childDepth > max) max = childDepth;
	}
	return max;
}

export function createColumnsContainer(columnCount: number, customGridColumns?: string): BuilderNode {
	const count = Math.max(1, Math.min(6, Math.floor(columnCount)));
	const minColWidth = count <= 2 ? '260px' : count === 3 ? '210px' : '150px';
	const gridColumns =
		customGridColumns?.trim() ||
		(count === 1 ? '1fr' : `repeat(auto-fit, minmax(${minColWidth}, 1fr))`);

	const children: BuilderNode[] = Array.from({ length: count }, (_, idx) => ({
		id: createNodeId('col'),
		type: 'container',
		label: `Kolom ${idx + 1}`,
		hidden: false,
		settings: {},
		styles: {
			display: 'flex',
			flexDirection: 'column',
			flexWrap: 'nowrap',
			gap: '0.75rem',
			paddingTop: '1rem',
			paddingRight: '1rem',
			paddingBottom: '1rem',
			paddingLeft: '1rem',
			width: '100%'
		},
		responsive: {},
		classes: [],
		children: []
	}));

	return {
		id: createNodeId('section'),
		type: 'container',
		label: `Section ${count} Kolom`,
		hidden: false,
		settings: {},
		styles: {
			display: 'grid',
			gridColumns,
			gap: '1.25rem',
			width: '100%'
		},
		responsive: {},
		classes: [],
		children
	};
}
