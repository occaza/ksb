import type { BuilderNode, NodeStyleConfig } from '#lib/builder/types.js';

export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

const UNSAFE_CSS_PATTERN = /[;{}<>]|javascript:|expression\s*\(/i;

function safeCssValue(val: string | undefined): string | null {
	if (!val) return null;
	const trimmed = val.trim();
	if (!trimmed || UNSAFE_CSS_PATTERN.test(trimmed)) return null;
	return trimmed;
}

function safeCssUrl(val: string | undefined): string | null {
	const clean = safeCssValue(val);
	if (!clean) return null;
	if (clean.startsWith('/') || /^https?:\/\//i.test(clean)) {
		return `url("${clean.replace(/"/g, '')}")`;
	}
	return null;
}

export function buildNodeInlineStyle(
	styles?: NodeStyleConfig,
	inheritedDisplay?: string
): string {
	if (!styles) return '';
	const declarations: string[] = [];
	const effectiveDisplay = styles.display ?? inheritedDisplay;

	const map: Array<[string, string | undefined]> = [
		['display', styles.display],
		['flex-direction', styles.flexDirection],
		['flex-wrap', styles.flexWrap],
		['grid-template-columns', effectiveDisplay === 'grid' ? styles.gridColumns : undefined],
		['gap', styles.gap],
		['align-items', styles.alignItems],
		['justify-content', styles.justifyContent],

		['width', styles.width],
		['height', styles.height],
		['min-width', styles.minWidth],
		['max-width', styles.maxWidth],
		['min-height', styles.minHeight],
		['max-height', styles.maxHeight],

		['margin-top', styles.marginTop],
		['margin-right', styles.marginRight],
		['margin-bottom', styles.marginBottom],
		['margin-left', styles.marginLeft],

		['padding-top', styles.paddingTop],
		['padding-right', styles.paddingRight],
		['padding-bottom', styles.paddingBottom],
		['padding-left', styles.paddingLeft],

		['background-color', styles.backgroundColor],
		['border-width', styles.borderWidth],
		[
			'border-style',
			styles.borderStyle && styles.borderStyle !== 'none' ? styles.borderStyle : undefined
		],
		['border-color', styles.borderColor],
		['border-radius', styles.borderRadius],
		['box-shadow', styles.boxShadow],

		['overflow', styles.overflow],
		['position', styles.position],
		['top', styles.position === 'sticky' ? '0' : undefined],
		['z-index', styles.zIndex],

		['color', styles.color],
		['font-family', styles.fontFamily],
		['font-size', styles.fontSize],
		['font-weight', styles.fontWeight],
		['line-height', styles.lineHeight],
		['text-align', styles.textAlign]
	];

	for (const [prop, rawVal] of map) {
		const clean = safeCssValue(rawVal);
		if (clean) {
			declarations.push(`${prop}: ${clean}`);
		}
	}

	const bgImage = safeCssUrl(styles.backgroundImage);
	const bgGrad = safeCssValue(styles.backgroundGradient);
	const bgPos = safeCssValue(styles.backgroundPosition) ?? 'center';
	const bgSize = safeCssValue(styles.backgroundSize) ?? 'cover';
	if (bgImage && bgGrad) {
		declarations.push(`background-image: ${bgGrad}, ${bgImage}`);
		declarations.push(`background-size: ${bgSize}`);
		declarations.push(`background-position: ${bgPos}`);
	} else if (bgImage) {
		declarations.push(`background-image: ${bgImage}`);
		declarations.push(`background-size: ${bgSize}`);
		declarations.push(`background-position: ${bgPos}`);
	} else if (bgGrad) {
		declarations.push(`background-image: ${bgGrad}`);
	}

	return declarations.join('; ');
}

export function resolveNodeStylesForDevice(
	node: BuilderNode,
	device: PreviewDevice
): NodeStyleConfig {
	if (device === 'desktop') return node.styles;
	if (device === 'tablet') {
		return { ...node.styles, ...(node.responsive?.tablet ?? {}) };
	}
	return {
		...node.styles,
		...(node.responsive?.tablet ?? {}),
		...(node.responsive?.mobile ?? {})
	};
}

function collectResponsiveRules(
	nodes: BuilderNode[],
	desktopRules: string[],
	tabletOnlyRules: string[],
	tabletRules: string[],
	mobileRules: string[]
) {
	for (const node of nodes) {
		const safeId = node.id.replace(/[^a-zA-Z0-9_-]/g, '');
		if (safeId) {
			if (node.responsive?.hideOnDesktop) {
				desktopRules.push(`[data-node-id="${safeId}"] { display: none !important; }`);
			}
			if (node.responsive?.hideOnTablet) {
				tabletOnlyRules.push(`[data-node-id="${safeId}"] { display: none !important; }`);
			}
			const tabletCss = node.responsive?.tablet
				? buildNodeInlineStyle(node.responsive.tablet as NodeStyleConfig, node.styles?.display)
				: '';
			if (tabletCss) {
				tabletRules.push(`[data-node-id="${safeId}"] { ${tabletCss.replace(/;/g, ' !important;')} !important; }`);
			}
			const effectiveMobileStyle = node.responsive?.mobile
				? ({ ...node.responsive.mobile } as NodeStyleConfig)
				: undefined;
			if (
				effectiveMobileStyle &&
				node.type === 'container' &&
				node.children.length >= 3 &&
				effectiveMobileStyle.gridColumns === '1fr auto'
			) {
				effectiveMobileStyle.gridColumns = '1fr auto auto';
			}
			const mobileCss = effectiveMobileStyle
				? buildNodeInlineStyle(
						effectiveMobileStyle,
						node.responsive?.tablet?.display ?? node.styles?.display
					)
				: '';
			if (mobileCss) {
				mobileRules.push(`[data-node-id="${safeId}"] { ${mobileCss.replace(/;/g, ' !important;')} !important; }`);
			}
			if (node.responsive?.hideOnMobile) {
				mobileRules.push(`[data-node-id="${safeId}"] { display: none !important; }`);
			}
		}
		if (node.children.length > 0) {
			collectResponsiveRules(node.children, desktopRules, tabletOnlyRules, tabletRules, mobileRules);
		}
	}
}

export function buildTreeResponsiveCss(tree: BuilderNode[]): string {
	const desktopRules: string[] = [];
	const tabletOnlyRules: string[] = [];
	const tabletRules: string[] = [];
	const mobileRules: string[] = [];
	collectResponsiveRules(tree, desktopRules, tabletOnlyRules, tabletRules, mobileRules);

	const chunks: string[] = [];
	if (desktopRules.length > 0) {
		chunks.push(`@media (min-width: 1024px) {\n${desktopRules.join('\n')}\n}`);
	}
	if (tabletOnlyRules.length > 0) {
		chunks.push(`@media (min-width: 640px) and (max-width: 1023px) {\n${tabletOnlyRules.join('\n')}\n}`);
	}
	if (tabletRules.length > 0) {
		chunks.push(`@media (max-width: 1023px) {\n${tabletRules.join('\n')}\n}`);
	}
	if (mobileRules.length > 0) {
		chunks.push(`@media (max-width: 639px) {\n${mobileRules.join('\n')}\n}`);
	}
	return chunks.join('\n');
}

function isValidPreloadUrl(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const clean = safeCssValue(raw);
	if (!clean) return null;
	if (clean.startsWith('/') || /^https?:\/\//i.test(clean)) {
		return clean;
	}
	return null;
}

export function extractFirstLcpImageUrl(nodes: BuilderNode[]): string | null {
	for (const node of nodes) {
		if (node.hidden || node.responsive?.hideOnDesktop) continue;

		const bg = isValidPreloadUrl(node.styles?.backgroundImage);
		if (bg) return bg;

		if (node.type === 'hero') {
			const heroBg = isValidPreloadUrl(node.settings?.backgroundImage);
			if (heroBg) return heroBg;
		} else if (node.type === 'image') {
			const imgSrc = isValidPreloadUrl(node.settings?.src);
			if (imgSrc) return imgSrc;
		} else if (node.type === 'slider' && Array.isArray(node.settings?.slides)) {
			const firstSlide = node.settings.slides[0] as { imageUrl?: unknown } | undefined;
			const slideImg = isValidPreloadUrl(firstSlide?.imageUrl);
			if (slideImg) return slideImg;
		}

		if (node.children.length > 0) {
			const childImg = extractFirstLcpImageUrl(node.children);
			if (childImg) return childImg;
		}
	}
	return null;
}
