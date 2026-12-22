export type NodeDisplayMode = 'flex' | 'grid' | 'block';
export type FlexDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';
export type FlexWrap = 'nowrap' | 'wrap';
export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type OverflowMode = 'visible' | 'hidden' | 'auto';
export type PositionMode = 'static' | 'relative' | 'absolute' | 'sticky';

export interface NodeStyleConfig {
	display?: NodeDisplayMode;
	flexDirection?: FlexDirection;
	flexWrap?: FlexWrap;
	gridColumns?: string;
	gap?: string;
	alignItems?: string;
	justifyContent?: string;

	width?: string;
	height?: string;
	minWidth?: string;
	maxWidth?: string;
	minHeight?: string;
	maxHeight?: string;

	marginTop?: string;
	marginRight?: string;
	marginBottom?: string;
	marginLeft?: string;

	paddingTop?: string;
	paddingRight?: string;
	paddingBottom?: string;
	paddingLeft?: string;

	backgroundColor?: string;
	backgroundGradient?: string;
	backgroundImage?: string;
	backgroundPosition?: string;
	backgroundSize?: string;

	borderWidth?: string;
	borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
	borderColor?: string;
	borderRadius?: string;
	boxShadow?: string;

	overflow?: OverflowMode;
	position?: PositionMode;
	zIndex?: string;

	color?: string;
	fontFamily?: string;
	fontSize?: string;
	fontWeight?: string;
	lineHeight?: string;
	textAlign?: TextAlign;
}

export interface ResponsiveStyleOverrides {
	tablet?: Partial<NodeStyleConfig>;
	mobile?: Partial<NodeStyleConfig>;
	hideOnDesktop?: boolean;
	hideOnTablet?: boolean;
	hideOnMobile?: boolean;
}

export type AnimationEntranceType =
	| 'none'
	| 'fade'
	| 'slide-up'
	| 'slide-down'
	| 'slide-left'
	| 'slide-right'
	| 'zoom-in';

export type AnimationHoverEffect = 'none' | 'lift' | 'scale' | 'glow';

export interface NodeAnimationConfig {
	entrance?: AnimationEntranceType;
	durationMs?: number;
	delayMs?: number;
	once?: boolean;
	hoverEffect?: AnimationHoverEffect;
}

export interface BuilderNode {
	id: string;
	type: string;
	label?: string;
	hidden?: boolean;
	settings: Record<string, unknown>;
	styles: NodeStyleConfig;
	responsive: ResponsiveStyleOverrides;
	animation?: NodeAnimationConfig;
	classes: string[];
	children: BuilderNode[];
}

export interface BuilderDocument {
	id: string;
	docType: 'page' | 'listing' | 'template';
	title: string;
	status: 'draft' | 'published';
	tree: BuilderNode[];
	updatedAt: string;
}
