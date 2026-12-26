<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowDown,
		ArrowUp,
		BookmarkPlus,
		ChevronDown,
		Copy,
		ExternalLink,
		Eye,
		EyeOff,
		FilePlus2,
		Layers,
		Link2,
		Monitor,
		Plus,
		Redo2,
		RotateCcw,
		Search,
		Smartphone,
		Tablet,
		Trash2,
		Undo2,
		Unlink2
	} from 'lucide-svelte';
	import {
		canRedo,
		canUndo,
		createHistory,
		pushHistory,
		redoHistory,
		undoHistory,
		type HistoryState
	} from '#lib/builder/history.js';
	import type { PreviewDevice } from '#lib/builder/styles.js';
	import {
		DEFAULT_FORM_FIELDS,
		FORM_FIELD_TYPES,
		FORM_FIELD_TYPE_LABELS,
		type FormFieldConfig
	} from '#lib/schemas/forms.js';
	import { BUILDER_ICON_META } from '#lib/builder/icon-meta.js';
	import { getBuilderIconComponent } from '#lib/builder/icons.js';
	import {
		cloneNodeWithFreshIds,
		createColumnsContainer,
		duplicateNode,
		findNodeById,
		insertNode,
		moveNode,
		moveNodeToTarget,
		removeNode,
		updateNode
	} from '#lib/builder/tree.js';
	import type { BuilderDocument, BuilderNode, NodeStyleConfig } from '#lib/builder/types.js';
	import {
		createFooterPresetTree,
		createHeaderPresetTree,
		createNodeFromWidget,
		FOOTER_PRESETS,
		getWidgetDefinition,
		HEADER_PRESETS,
		listWidgetDefinitions,
		type FooterPresetId,
		type HeaderPresetId
	} from '#lib/builder/widget-registry.js';
	import BuilderNodeRenderer, {
		type BuilderDropPayload
	} from '#lib/components/builder/BuilderNodeRenderer.svelte';
	import ColorPaletteField from '#lib/components/builder/ColorPaletteField.svelte';
	import PresetLibraryModal from '#lib/components/builder/PresetLibraryModal.svelte';
	import MediaPicker from '#lib/components/shared/media-picker.svelte';
	import RichTextEditor from '#lib/components/shared/rich-text-editor.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let tree = $state<BuilderNode[]>([]);
	let history = $state<HistoryState<BuilderNode[]>>(createHistory<BuilderNode[]>([]));
	let selectedId = $state<string | null>(null);
	let targetParentId = $state<string | null>(null);

	let leftTab = $state<'elements' | 'structure' | 'templates'>('elements');
	let rightTab = $state<'content' | 'style' | 'advanced' | 'page'>('content');
	let previewDevice = $state<PreviewDevice>('desktop');
	let widgetSearch = $state('');
	let showSaveTemplate = $state(false);
	let templateTitle = $state('');
	let savingTemplate = $state(false);
	let navigatorDragOverId = $state<string | null>(null);
	let confirmingDeleteId = $state<string | null>(null);
	let confirmingClearCanvas = $state(false);
	let confirmingRestoreDefault = $state(false);
	let restoringDefault = $state(false);

	let homepageMode = $state<'sections' | 'static_page' | 'blog_feed'>('sections');
	let homepagePageSlug = $state('');
	let showAdminLinkInHeader = $state(true);

	let mediaPickerOpen = $state(false);
	let presetLibraryOpen = $state(false);
	let mediaTarget = $state<
		| 'image'
		| 'bg'
		| 'image_box'
		| 'gallery'
		| 'hero'
		| 'slider'
		| 'site_brand'
		| 'team_member'
		| 'message_box'
		| 'banner_grid'
		| 'lightbox'
		| 'hotspot'
	>('image');
	let sliderMediaIndex = $state<number | null>(null);
	let iconSearch = $state('');
	let collapsedCategories = $state<Record<string, boolean>>({
		layout: false,
		basic: false,
		content: false,
		conversion: false,
		interactive: false,
		theme: false
	});
	let focusedBannerItemIndex = $state<number | null>(null);

	function handleSelectBannerItem(nodeId: string, itemIndex: number) {
		selectedId = nodeId;
		rightTab = 'content';
		focusedBannerItemIndex = itemIndex;
		setTimeout(() => {
			document.getElementById(`banner-item-${itemIndex}`)?.scrollIntoView({
				behavior: 'smooth',
				block: 'nearest'
			});
		}, 40);
	}

	function toggleCategory(cat: string) {
		collapsedCategories = {
			...collapsedCategories,
			[cat]: !collapsedCategories[cat]
		};
	}
	let customColCount = $state(2);
	let savingDoc = $state(false);
	let savingReading = $state(false);
	let radiusLinked = $state(true);
	let radiusUnit = $state<'px' | '%'>('px');

	const allWidgets = listWidgetDefinitions();

	$effect(() => {
		homepageMode = data.settings.homepageMode;
		homepagePageSlug = data.settings.homepagePageSlug ?? '';
		showAdminLinkInHeader = data.settings.showAdminLinkInHeader;
	});

	let lastDocSignature = '';
	$effect(() => {
		const docTree = data.builderDoc.tree;
		const sig = `${data.docId}:${JSON.stringify(docTree)}`;
		if (sig === lastDocSignature) return;
		lastDocSignature = sig;
		const nextTree = JSON.parse(JSON.stringify(docTree)) as BuilderNode[];
		tree = nextTree;
		history = createHistory(nextTree);
		selectedId = nextTree.length > 0 ? nextTree[0].id : null;
	});

	function commitTree(nextTree: BuilderNode[]) {
		tree = nextTree;
		history = pushHistory(history, nextTree);
	}

	let hasDefaultTemplate = $derived(
		data.docId === 'homepage' || data.docId === 'global:header' || data.docId === 'global:footer'
	);

	function handleUndo() {
		if (!canUndo(history)) return;
		history = undoHistory(history);
		tree = structuredClone(history.present);
		if (selectedId && !findNodeById(tree, selectedId)) {
			selectedId = tree[0]?.id ?? null;
		}
	}

	function handleRedo() {
		if (!canRedo(history)) return;
		history = redoHistory(history);
		tree = structuredClone(history.present);
		if (selectedId && !findNodeById(tree, selectedId)) {
			selectedId = tree[0]?.id ?? null;
		}
	}

	function handleBuilderKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		const isTyping =
			target &&
			(target.tagName === 'INPUT' ||
				target.tagName === 'TEXTAREA' ||
				target.tagName === 'SELECT' ||
				target.isContentEditable);
		if (isTyping) return;

		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			if (e.shiftKey) handleRedo();
			else handleUndo();
		} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
			e.preventDefault();
			handleRedo();
		} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
			if (selectedId) {
				e.preventDefault();
				handleDuplicateSelected();
			}
		} else if (e.key === 'Delete' || e.key === 'Backspace') {
			if (selectedId) {
				e.preventDefault();
				confirmingDeleteId = selectedId;
			}
		}
	}

	let selectedNode = $derived(selectedId ? findNodeById(tree, selectedId) : null);
	let selectedWidgetDef = $derived(
		selectedNode ? getWidgetDefinition(selectedNode.type) : undefined
	);

	let filteredWidgets = $derived(
		widgetSearch.trim() === ''
			? allWidgets
			: allWidgets.filter(
					(w) =>
						w.name.toLowerCase().includes(widgetSearch.toLowerCase()) ||
						w.description.toLowerCase().includes(widgetSearch.toLowerCase())
				)
	);

	function flattenTree(
		nodes: BuilderNode[],
		depth = 0
	): Array<{ node: BuilderNode; depth: number }> {
		const out: Array<{ node: BuilderNode; depth: number }> = [];
		for (const n of nodes) {
			out.push({ node: n, depth });
			if (n.children.length > 0) {
				out.push(...flattenTree(n.children, depth + 1));
			}
		}
		return out;
	}

	let flatStructure = $derived(flattenTree(tree));

	function handleAddWidget(type: string, forceRoot = false) {
		const newNode = createNodeFromWidget(type);
		const parentId: string | null = forceRoot ? null : targetParentId;
		commitTree(insertNode(tree, parentId, newNode));
		selectedId = newNode.id;
		targetParentId = null;
	}

	function handleAddChildPrompt(parentId: string) {
		targetParentId = parentId;
		selectedId = parentId;
		leftTab = 'elements';
	}

	function handleAddColumnSection(count: number) {
		const sectionNode = createColumnsContainer(count);
		commitTree(insertNode(tree, targetParentId, sectionNode));
		selectedId = sectionNode.children[0]?.id ?? sectionNode.id;
		targetParentId = null;
	}

	function handleDuplicateSelected() {
		if (!selectedId) return;
		const res = duplicateNode(tree, selectedId);
		commitTree(res.tree);
		if (res.duplicatedId) selectedId = res.duplicatedId;
	}

	function handleDeleteSelected() {
		if (!selectedId) return;
		const next = removeNode(tree, selectedId);
		commitTree(next);
		confirmingDeleteId = null;
		selectedId = next[0]?.id ?? null;
		if (targetParentId === selectedId) targetParentId = null;
	}

	function handleMoveSelected(delta: -1 | 1) {
		if (!selectedId) return;
		commitTree(moveNode(tree, selectedId, delta));
	}

	function handleDropNode(payload: BuilderDropPayload) {
		if (payload.kind === 'widget' && payload.widgetType) {
			const newNode = createNodeFromWidget(payload.widgetType);
			commitTree(insertNode(tree, payload.targetParentId, newNode, payload.targetIndex));
			selectedId = newNode.id;
		} else if (payload.kind === 'move' && payload.sourceId) {
			commitTree(
				moveNodeToTarget(tree, payload.sourceId, payload.targetParentId, payload.targetIndex)
			);
			selectedId = payload.sourceId;
		}
	}

	function handleUpdateSettingById(id: string, key: string, value: unknown) {
		commitTree(
			updateNode(tree, id, (n) => ({
				...n,
				settings: { ...n.settings, [key]: value }
			}))
		);
	}

	function handleInsertTemplate(tpl: BuilderDocument) {
		let next = tree;
		let firstInsertedId: string | null = null;
		for (const rootNode of tpl.tree) {
			const cloned = cloneNodeWithFreshIds(rootNode);
			if (!firstInsertedId) firstInsertedId = cloned.id;
			next = insertNode(next, targetParentId, cloned);
		}
		commitTree(next);
		if (firstInsertedId) selectedId = firstInsertedId;
		targetParentId = null;
	}

	function patchSelectedSetting(key: string, value: unknown) {
		if (!selectedId) return;
		commitTree(
			updateNode(tree, selectedId, (n) => ({
				...n,
				settings: { ...n.settings, [key]: value }
			}))
		);
	}

	function patchSelectedStyles(patch: Partial<NodeStyleConfig>) {
		if (!selectedId) return;
		if (previewDevice === 'desktop') {
			commitTree(
				updateNode(tree, selectedId, (n) => ({
					...n,
					styles: { ...n.styles, ...patch }
				}))
			);
		} else {
			const device = previewDevice;
			commitTree(
				updateNode(tree, selectedId, (n) => ({
					...n,
					responsive: {
						...n.responsive,
						[device]: {
							...(n.responsive?.[device] ?? {}),
							...patch
						}
					}
				}))
			);
		}
	}

	function patchSelectedStyle(key: keyof NodeStyleConfig, value: string) {
		patchSelectedStyles({ [key]: value || undefined });
	}

	function isBoxedBgFull(styles: NodeStyleConfig): boolean {
		return Boolean(styles.paddingLeft?.includes('calc((100% -'));
	}

	function applyWidthModeToAllSections(mode: 'full' | 'boxed') {
		if (tree.length === 0) return;
		const nextTree = tree.map((rootNode) => {
			const resetCalcPad = isBoxedBgFull(rootNode.styles);
			const nextStyles: NodeStyleConfig =
				mode === 'full'
					? {
							...rootNode.styles,
							width: '100%',
							maxWidth: undefined,
							marginLeft: undefined,
							marginRight: undefined,
							...(resetCalcPad ? { paddingLeft: '1.5rem', paddingRight: '1.5rem' } : {})
						}
					: {
							...rootNode.styles,
							width: '100%',
							maxWidth: undefined,
							marginLeft: undefined,
							marginRight: undefined,
							paddingLeft: 'max(1.5rem, calc((100% - 72rem) / 2))',
							paddingRight: 'max(1.5rem, calc((100% - 72rem) / 2))'
						};
			return {
				...rootNode,
				styles: nextStyles
			};
		});
		commitTree(nextTree);
	}

	function resetSelectedDeviceOverrides() {
		if (!selectedId || previewDevice === 'desktop') return;
		const device = previewDevice;
		commitTree(
			updateNode(tree, selectedId, (n) => {
				const nextResp = { ...n.responsive };
				delete nextResp[device];
				return { ...n, responsive: nextResp };
			})
		);
	}

	function patchSelectedNode(patch: Partial<BuilderNode>) {
		if (!selectedId) return;
		commitTree(updateNode(tree, selectedId, (n) => ({ ...n, ...patch })));
	}

	function openMediaFor(
		target:
			| 'image'
			| 'bg'
			| 'image_box'
			| 'gallery'
			| 'hero'
			| 'slider'
			| 'site_brand'
			| 'team_member'
			| 'banner_grid'
			| 'lightbox'
			| 'hotspot',
		slideIdx: number | null = null
	) {
		mediaTarget = target;
		sliderMediaIndex = slideIdx;
		mediaPickerOpen = true;
	}

	function parseRadiusState(raw?: string): {
		corners: [number, number, number, number];
		unit: 'px' | '%';
	} {
		const trimmed = (raw ?? '').trim();
		if (!trimmed) return { corners: [0, 0, 0, 0], unit: radiusUnit };
		const parts = trimmed.split(/\s+/);
		const detectedUnit: 'px' | '%' = trimmed.includes('%') ? '%' : 'px';
		const nums = parts.map((p) => {
			const m = p.match(/^(-?\d+(?:\.\d+)?)/);
			return m ? Math.max(0, Math.round(Number(m[1]))) : 0;
		});
		if (nums.length === 1) {
			const v = nums[0];
			return { corners: [v, v, v, v], unit: detectedUnit };
		}
		if (nums.length === 2) {
			return { corners: [nums[0], nums[1], nums[0], nums[1]], unit: detectedUnit };
		}
		if (nums.length === 3) {
			return { corners: [nums[0], nums[1], nums[2], nums[1]], unit: detectedUnit };
		}
		return {
			corners: [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0],
			unit: detectedUnit
		};
	}

	function applyRadiusCorners(corners: [number, number, number, number], unit: 'px' | '%') {
		const [tl, tr, br, bl] = corners.map((n) => Math.max(0, Math.round(n)));
		if (tl === tr && tr === br && br === bl) {
			patchSelectedStyle('borderRadius', `${tl}${unit}`);
		} else {
			patchSelectedStyle('borderRadius', `${tl}${unit} ${tr}${unit} ${br}${unit} ${bl}${unit}`);
		}
	}

	function handleMediaSelect(media: { url: string; alt: string }) {
		if (!selectedNode) return;
		if (mediaTarget === 'image' && selectedNode.type === 'image') {
			patchSelectedSetting('url', media.url);
			if (!selectedNode.settings.alt && media.alt) {
				patchSelectedSetting('alt', media.alt);
			}
		} else if (mediaTarget === 'image_box' && selectedNode.type === 'image_box') {
			patchSelectedSetting('imageUrl', media.url);
		} else if (mediaTarget === 'hero' && selectedNode.type === 'hero') {
			patchSelectedSetting('backgroundImage', media.url);
		} else if (mediaTarget === 'slider' && selectedNode.type === 'slider') {
			const slides = Array.isArray(selectedNode.settings.slides)
				? (selectedNode.settings.slides as Array<{ imageUrl: string; title: string; caption: string }>)
				: [];
			if (sliderMediaIndex !== null && slides[sliderMediaIndex]) {
				const next = slides.map((s, i) =>
					i === sliderMediaIndex ? { ...s, imageUrl: media.url } : s
				);
				patchSelectedSetting('slides', next);
			} else {
				patchSelectedSetting('slides', [
					...slides,
					{ imageUrl: media.url, title: media.alt || 'Slide Baru', caption: '' }
				]);
			}
		} else if (mediaTarget === 'gallery' && selectedNode.type === 'gallery') {
			const current = Array.isArray(selectedNode.settings.images)
				? (selectedNode.settings.images as Array<{ url: string; alt: string }>)
				: [];
			patchSelectedSetting('images', [...current, { url: media.url, alt: media.alt || '' }]);
		} else if (mediaTarget === 'site_brand' && selectedNode.type === 'site_brand') {
			patchSelectedSetting('logoUrl', media.url);
		} else if (mediaTarget === 'team_member' && selectedNode.type === 'team_member') {
			patchSelectedSetting('imageUrl', media.url);
		} else if (mediaTarget === 'message_box' && selectedNode.type === 'message_box') {
			patchSelectedSetting('backgroundImage', media.url);
		} else if (mediaTarget === 'lightbox' && selectedNode.type === 'lightbox') {
			patchSelectedSetting('thumbnailUrl', media.url);
			patchSelectedSetting('fullImageUrl', media.url);
		} else if (mediaTarget === 'hotspot' && selectedNode.type === 'hotspot') {
			patchSelectedSetting('imageUrl', media.url);
		} else if (mediaTarget === 'banner_grid' && selectedNode.type === 'banner_grid') {
			const items = Array.isArray(selectedNode.settings.items)
				? (selectedNode.settings.items as Array<Record<string, unknown>>)
				: [];
			if (sliderMediaIndex !== null && items[sliderMediaIndex]) {
				patchSelectedSetting(
					'items',
					items.map((item, i) => (i === sliderMediaIndex ? { ...item, imageUrl: media.url } : item))
				);
			}
		} else if (mediaTarget === 'bg') {
			patchSelectedStyle('backgroundImage', media.url);
		}
	}
</script>

<svelte:window onkeydown={handleBuilderKeydown} />

<svelte:head>
	<title>Visual Page Builder | Admin {data.settings.siteName}</title>
</svelte:head>

<MediaPicker bind:open={mediaPickerOpen} onselect={handleMediaSelect} />
<PresetLibraryModal
	bind:open={presetLibraryOpen}
	docId={data.docId}
	hasExistingContent={tree.length > 0}
/>

<div class="flex flex-col xl:h-[calc(100dvh-3.5rem)] xl:overflow-hidden">
	<!-- TOP STUDIO TOOLBAR -->
	<div
		class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5"
	>
		<div class="flex flex-wrap items-center gap-2.5">
			<h1 class="text-sm font-semibold tracking-tight text-foreground">Visual Page Builder</h1>
			<div class="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5 text-[11px]">
				<a
					href="/admin/builder"
					class="rounded-sm px-2 py-0.5 font-medium transition-colors {data.docId === 'homepage'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Homepage
				</a>
				<a
					href="/admin/builder?doc=global:header"
					class="rounded-sm px-2 py-0.5 font-medium transition-colors {data.docId === 'global:header'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Header
				</a>
				<a
					href="/admin/builder?doc=global:footer"
					class="rounded-sm px-2 py-0.5 font-medium transition-colors {data.docId === 'global:footer'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Footer
				</a>
			</div>
			{#if data.pageSlug}
				<Badge variant="outline" class="text-[11px]">
					/{data.pageSlug}
				</Badge>
				<a
					href="/admin/content"
					class="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
				>
					Kembali ke Content
				</a>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<div class="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5">
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					disabled={!canUndo(history)}
					onclick={handleUndo}
					title="Undo (Ctrl+Z)"
					aria-label="Undo"
				>
					<Undo2 class="size-3.5" aria-hidden="true" />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					disabled={!canRedo(history)}
					onclick={handleRedo}
					title="Redo (Ctrl+Y)"
					aria-label="Redo"
				>
					<Redo2 class="size-3.5" aria-hidden="true" />
				</Button>
			</div>

			<div
				role="group"
				aria-label="Pratinjau Responsif"
				class="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5"
			>
				<Button
					type="button"
					variant={previewDevice === 'desktop' ? 'secondary' : 'ghost'}
					size="icon-xs"
					onclick={() => (previewDevice = 'desktop')}
					title="Desktop"
					aria-label="Pratinjau Desktop"
				>
					<Monitor class="size-3.5" aria-hidden="true" />
				</Button>
				<Button
					type="button"
					variant={previewDevice === 'tablet' ? 'secondary' : 'ghost'}
					size="icon-xs"
					onclick={() => (previewDevice = 'tablet')}
					title="Tablet (768px)"
					aria-label="Pratinjau Tablet"
				>
					<Tablet class="size-3.5" aria-hidden="true" />
				</Button>
				<Button
					type="button"
					variant={previewDevice === 'mobile' ? 'secondary' : 'ghost'}
					size="icon-xs"
					onclick={() => (previewDevice = 'mobile')}
					title="Mobile (375px)"
					aria-label="Pratinjau Mobile"
				>
					<Smartphone class="size-3.5" aria-hidden="true" />
				</Button>
			</div>

			{#if tree.length > 0}
				<div
					role="group"
					aria-label="Lebar Semua Section"
					class="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5 text-[11px]"
				>
					<button
						type="button"
						onclick={() => applyWidthModeToAllSections('full')}
						title="Atur semua section jadi Full Width"
						class="rounded px-2 py-1 font-medium transition-colors {tree.every(
							(n) => !(n.styles.maxWidth && n.styles.maxWidth !== '100%') && !isBoxedBgFull(n.styles)
						)
							? 'bg-background text-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'}"
					>
						Semua Full
					</button>
					<button
						type="button"
						onclick={() => applyWidthModeToAllSections('boxed')}
						title="Atur semua section jadi Boxed (72rem) dengan background tetap full layar"
						class="rounded px-2 py-1 font-medium transition-colors {tree.every(
							(n) =>
								Boolean(n.styles.maxWidth && n.styles.maxWidth !== '100%') ||
								isBoxedBgFull(n.styles)
						)
							? 'bg-background text-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'}"
					>
						Semua Boxed
					</button>
				</div>
			{/if}

			{#if data.docId === 'global:header'}
				<select
					aria-label="Terapkan template header"
					value=""
					onchange={(e) => {
						const val = e.currentTarget.value as HeaderPresetId | '';
						if (!val) return;
						const next = createHeaderPresetTree(val);
						commitTree(next);
						selectedId = next[0]?.id ?? null;
						e.currentTarget.value = '';
					}}
					class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
				>
					<option value="">Template Header...</option>
					{#each HEADER_PRESETS as preset (preset.id)}
						<option value={preset.id}>{preset.name}</option>
					{/each}
				</select>
			{:else if data.docId === 'global:footer'}
				<select
					aria-label="Terapkan template footer"
					value=""
					onchange={(e) => {
						const val = e.currentTarget.value as FooterPresetId | '';
						if (!val) return;
						const next = createFooterPresetTree(val);
						commitTree(next);
						selectedId = next[0]?.id ?? null;
						e.currentTarget.value = '';
					}}
					class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
				>
					<option value="">Template Footer...</option>
					{#each FOOTER_PRESETS as preset (preset.id)}
						<option value={preset.id}>{preset.name}</option>
					{/each}
				</select>
			{:else}
				<Button type="button" variant="outline" size="sm" onclick={() => (presetLibraryOpen = true)}>
					Preset Situs
				</Button>
			{/if}

			{#if hasDefaultTemplate}
				{#if confirmingRestoreDefault}
					<form
						method="POST"
						action={data.docId === 'homepage'
							? '?/restoreDefault'
							: `?/restoreDefault&doc=${encodeURIComponent(data.docId)}`}
						use:enhance={() => {
							restoringDefault = true;
							return async ({ update }) => {
								await update({ reset: false });
								restoringDefault = false;
								confirmingRestoreDefault = false;
							};
						}}
						class="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs"
					>
						<input type="hidden" name="docId" value={data.docId} />
						<span class="text-muted-foreground">Pulihkan default?</span>
						<Button type="submit" size="xs" disabled={restoringDefault}>
							{restoringDefault ? 'Memulihkan...' : 'Ya'}
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="xs"
							onclick={() => (confirmingRestoreDefault = false)}
						>
							Batal
						</Button>
					</form>
				{:else}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={() => (confirmingRestoreDefault = true)}
						title="Kembalikan ke tampilan default profesional (versi lama otomatis dibackup ke tab Template)"
					>
						<RotateCcw class="size-3.5" aria-hidden="true" />
						Pulihkan Default
					</Button>
				{/if}
			{/if}

			{#if confirmingClearCanvas}
				<div class="flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1">
					<span class="text-[11px] font-medium text-destructive">Kosongkan?</span>
					<Button
						type="button"
						variant="destructive"
						size="xs"
						onclick={() => {
							commitTree([]);
							selectedId = null;
							targetParentId = null;
							confirmingClearCanvas = false;
						}}
					>
						Ya
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="xs"
						onclick={() => (confirmingClearCanvas = false)}
					>
						Batal
					</Button>
				</div>
			{:else}
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={() => (confirmingClearCanvas = true)}
				>
					<FilePlus2 class="size-3.5" aria-hidden="true" />
					Kanvas Kosong
				</Button>
			{/if}

			<Button
				variant="outline"
				size="sm"
				href={data.previewHref}
				target="_blank"
				rel="noopener noreferrer"
			>
				Lihat Halaman
				<ExternalLink class="size-3.5" aria-hidden="true" />
			</Button>

			<form
				method="POST"
				action={data.docId === 'homepage'
					? '?/saveDocument'
					: `?/saveDocument&doc=${encodeURIComponent(data.docId)}`}
				use:enhance={() => {
					savingDoc = true;
					return async ({ update }) => {
						await update({ reset: false });
						savingDoc = false;
					};
				}}
			>
				<input type="hidden" name="docId" value={data.docId} />
				<input type="hidden" name="treePayload" value={JSON.stringify(tree)} />
				<Button type="submit" size="sm" disabled={savingDoc}>
					{savingDoc ? 'Menyimpan...' : 'Simpan'}
				</Button>
			</form>
		</div>
	</div>

	{#if form?.error}
		<div
			role="alert"
			class="shrink-0 border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive"
		>
			{form.error}
		</div>
	{:else if form?.success && form?.message}
		<div
			role="status"
			class="shrink-0 border-b border-border bg-muted/60 px-4 py-2 text-xs text-foreground"
		>
			{form.message}
		</div>
	{/if}

	<!-- 3-PANEL STUDIO WORKSPACE -->
	<div class="grid min-h-0 flex-1 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
		<!-- LEFT PANEL: Elements + Structure Navigator + Templates -->
		<aside
			class="flex min-h-0 flex-col gap-3 border-b border-border bg-card p-3 xl:h-full xl:border-r xl:border-b-0"
		>
			<div class="grid shrink-0 grid-cols-3 gap-1 rounded-md bg-muted p-1">
				<button
					type="button"
					onclick={() => (leftTab = 'elements')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {leftTab === 'elements'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Elements
				</button>
				<button
					type="button"
					onclick={() => (leftTab = 'structure')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {leftTab === 'structure'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Struktur ({flatStructure.length})
				</button>
				<button
					type="button"
					onclick={() => (leftTab = 'templates')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {leftTab === 'templates'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Template ({data.templates?.length ?? 0})
				</button>
			</div>

			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
				{#if leftTab === 'elements'}
				<div class="relative">
					<Search
						class="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						aria-label="Cari widget"
						placeholder="Cari elemen..."
						bind:value={widgetSearch}
						class="h-8 pl-8 text-xs"
					/>
				</div>

				{#if targetParentId}
					<div
						class="flex items-center justify-between rounded-md border border-primary/40 bg-primary/5 px-2.5 py-1.5 text-[11px]"
					>
						<span class="truncate text-foreground">Menambah ke Container terpilih</span>
						<button
							type="button"
							onclick={() => (targetParentId = null)}
							class="shrink-0 font-medium text-primary underline"
						>
							Root
						</button>
					</div>
				{/if}

				{#each ['layout', 'basic', 'content', 'conversion', 'interactive', 'theme'] as cat (cat)}
					{@const items = filteredWidgets.filter((w) => w.category === cat)}
					{@const isCollapsed = widgetSearch.trim() === '' && Boolean(collapsedCategories[cat])}
					{#if items.length > 0}
						<div class="space-y-1.5">
							<button
								type="button"
								aria-expanded={!isCollapsed}
								onclick={() => toggleCategory(cat)}
								class="flex w-full items-center justify-between rounded py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground"
							>
								<span>
									{cat === 'layout'
										? 'Layout'
										: cat === 'basic'
											? 'Basic Widgets'
											: cat === 'content'
												? 'Content Widgets'
												: cat === 'conversion'
													? 'Konversi & Bisnis'
													: cat === 'interactive'
														? 'Layout & Interaksi'
														: 'Theme & Navigasi'} ({items.length})
								</span>
								<ChevronDown
									class="size-3.5 transition-transform {isCollapsed ? '-rotate-90' : ''}"
									aria-hidden="true"
								/>
							</button>
							{#if !isCollapsed}
								<div class="grid grid-cols-2 gap-1.5">
								{#each items as widget (widget.type)}
									<button
										type="button"
										draggable="true"
										ondragstart={(e) => {
											e.dataTransfer?.setData('application/x-kb-widget', widget.type);
											if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy';
										}}
										onclick={() => handleAddWidget(widget.type)}
										class="flex cursor-grab flex-col items-start rounded-md border border-border bg-background p-2 text-left transition-colors hover:border-foreground hover:bg-muted/40 active:cursor-grabbing"
									>
										<span class="text-xs font-medium text-foreground">{widget.name}</span>
										<span class="line-clamp-1 text-[10px] text-muted-foreground">
											{widget.acceptsChildren ? 'Nested container' : 'Widget'}
										</span>
									</button>
								{/each}
							</div>
							{#if cat === 'layout'}
								<div class="rounded-md border border-border bg-background p-2 space-y-2">
									<p class="text-[11px] font-medium text-foreground">Section Multi-Kolom</p>
									<div class="grid grid-cols-4 gap-1">
										{#each [1, 2, 3, 4] as colCount (colCount)}
											<button
												type="button"
												onclick={() => handleAddColumnSection(colCount)}
												class="rounded-sm border border-border py-1 text-[11px] font-medium text-foreground transition-colors hover:border-foreground hover:bg-muted/50"
											>
												{colCount} Kol
											</button>
										{/each}
									</div>
									<div class="flex items-center gap-1.5">
										<Input
											type="number"
											min={1}
											max={6}
											aria-label="Jumlah kolom kustom"
											bind:value={customColCount}
											class="h-7 text-xs"
										/>
										<Button
											type="button"
											variant="outline"
											size="xs"
											onclick={() => handleAddColumnSection(customColCount)}
										>
											Buat
										</Button>
									</div>
								</div>
							{/if}
							{/if}
						</div>
					{/if}
				{/each}
			{:else if leftTab === 'structure'}
				<div class="space-y-1">
					{#if flatStructure.length === 0}
						<p class="py-6 text-center text-xs text-muted-foreground">Belum ada elemen.</p>
					{:else}
						{#each flatStructure as item (item.node.id)}
							<button
								type="button"
								draggable="true"
								ondragstart={(e) => {
									e.dataTransfer?.setData('application/x-kb-node-id', item.node.id);
									if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
								}}
								ondragover={(e) => {
									e.preventDefault();
									navigatorDragOverId = item.node.id;
								}}
								ondragleave={() => {
									if (navigatorDragOverId === item.node.id) navigatorDragOverId = null;
								}}
								ondrop={(e) => {
									e.preventDefault();
									navigatorDragOverId = null;
									const sourceId = e.dataTransfer?.getData('application/x-kb-node-id');
									const widgetType = e.dataTransfer?.getData('application/x-kb-widget');
									const accepts = getWidgetDefinition(item.node.type)?.acceptsChildren;
									const targetParent = accepts ? item.node.id : null;
									if (widgetType) {
										handleDropNode({ kind: 'widget', widgetType, targetParentId: targetParent });
									} else if (sourceId && sourceId !== item.node.id) {
										handleDropNode({ kind: 'move', sourceId, targetParentId: targetParent });
									}
								}}
								onclick={() => (selectedId = item.node.id)}
								style:padding-left={`${item.depth * 14 + 8}px`}
								class="flex w-full items-center justify-between rounded-md py-1.5 pr-2 text-left text-xs transition-colors {navigatorDragOverId ===
								item.node.id
									? 'ring-1 ring-blue-500 bg-primary/5'
									: selectedId === item.node.id
										? 'bg-primary/10 font-medium text-primary'
										: 'text-foreground hover:bg-muted/50'}"
							>
								<span class="flex items-center gap-1.5 truncate">
									<Layers class="size-3 shrink-0 opacity-60" aria-hidden="true" />
									<span class="truncate">{item.node.label || item.node.type}</span>
								</span>
								{#if item.node.hidden}
									<EyeOff class="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
								{/if}
							</button>
						{/each}
					{/if}
				</div>
			{:else}
				<div class="space-y-2.5">
					<p class="text-[11px] text-muted-foreground">
						Simpan section terpilih lewat toolbar atas canvas, lalu sisipkan ulang di halaman mana
						saja.
					</p>
					{#if !data.templates || data.templates.length === 0}
						<div class="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
							Belum ada template tersimpan.
						</div>
					{:else}
						<div class="space-y-2">
							{#each data.templates as tpl (tpl.id)}
								<div class="rounded-md border border-border bg-background p-2.5 space-y-2">
									<div class="flex items-start justify-between gap-2">
										<div class="min-w-0">
											<p class="truncate text-xs font-medium text-foreground">{tpl.title}</p>
											<p class="text-[10px] text-muted-foreground">
												{tpl.tree.length} blok root
											</p>
										</div>
										<form method="POST" action="?/deleteTemplate" use:enhance>
											<input type="hidden" name="id" value={tpl.id} />
											<button
												type="submit"
												title="Hapus template"
												class="rounded p-1 text-muted-foreground hover:text-destructive"
											>
												<Trash2 class="size-3" aria-hidden="true" />
											</button>
										</form>
									</div>
									<Button
										type="button"
										variant="outline"
										size="xs"
										class="w-full"
										onclick={() => handleInsertTemplate(tpl)}
									>
										<Plus class="size-3" aria-hidden="true" />
										Sisipkan ke Kanvas
									</Button>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
			</div>
		</aside>

		<!-- CENTER PANEL: LIVE RECURSIVE VISUAL CANVAS -->
		<section class="flex min-h-0 min-w-0 flex-col bg-muted/25 xl:h-full">
			<!-- Selected Element Quick Bar -->
			{#if selectedNode}
				<div
					class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-xs"
				>
					<div class="flex items-center gap-2">
						<Badge variant="outline">{selectedWidgetDef?.name ?? selectedNode.type}</Badge>
						{#if selectedWidgetDef?.acceptsChildren}
							<Button
								type="button"
								variant="outline"
								size="xs"
								onclick={() => {
									targetParentId = selectedNode.id;
									leftTab = 'elements';
								}}
							>
								<Plus class="size-3" aria-hidden="true" />
								Tambah Child
							</Button>
						{/if}
					</div>

					<div class="flex items-center gap-1">
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Naikkan elemen"
							onclick={() => handleMoveSelected(-1)}
						>
							<ArrowUp class="size-3.5" aria-hidden="true" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Turunkan elemen"
							onclick={() => handleMoveSelected(1)}
						>
							<ArrowDown class="size-3.5" aria-hidden="true" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Duplikat elemen"
							onclick={handleDuplicateSelected}
						>
							<Copy class="size-3.5" aria-hidden="true" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={selectedNode.hidden ? 'Tampilkan elemen' : 'Sembunyikan elemen'}
							onclick={() => patchSelectedNode({ hidden: !selectedNode.hidden })}
						>
							{#if selectedNode.hidden}
								<EyeOff class="size-3.5" aria-hidden="true" />
							{:else}
								<Eye class="size-3.5" aria-hidden="true" />
							{/if}
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Simpan sebagai template"
							title="Simpan sebagai template"
							onclick={() => {
								templateTitle = selectedNode.label || `${selectedWidgetDef?.name ?? selectedNode.type} Section`;
								showSaveTemplate = !showSaveTemplate;
							}}
						>
							<BookmarkPlus class="size-3.5" aria-hidden="true" />
						</Button>
						{#if confirmingDeleteId === selectedNode.id}
							<div class="flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-0.5">
								<span class="text-[11px] font-medium text-destructive">Hapus elemen?</span>
								<Button
									type="button"
									variant="destructive"
									size="xs"
									onclick={handleDeleteSelected}
								>
									Ya, Hapus
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="xs"
									onclick={() => (confirmingDeleteId = null)}
								>
									Batal
								</Button>
							</div>
						{:else}
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label="Hapus elemen"
								onclick={() => (confirmingDeleteId = selectedNode.id)}
							>
								<Trash2 class="size-3.5 text-destructive" aria-hidden="true" />
							</Button>
						{/if}
					</div>
				</div>

				{#if showSaveTemplate}
					<form
						method="POST"
						action="?/saveTemplate"
						use:enhance={() => {
							savingTemplate = true;
							return async ({ update, result }) => {
								savingTemplate = false;
								await update();
								if (result.type === 'success') {
									showSaveTemplate = false;
									leftTab = 'templates';
								}
							};
						}}
						class="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-card px-4 py-2"
					>
						<input type="hidden" name="treePayload" value={JSON.stringify([selectedNode])} />
						<Input
							name="title"
							required
							placeholder="Nama template section..."
							bind:value={templateTitle}
							class="h-8 flex-1 text-xs"
						/>
						<Button type="submit" size="xs" disabled={savingTemplate}>
							{savingTemplate ? 'Menyimpan...' : 'Simpan Template'}
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="xs"
							onclick={() => (showSaveTemplate = false)}
						>
							Batal
						</Button>
					</form>
				{/if}
			{/if}

			<!-- Visual Canvas Scroll Viewport -->
			<div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
				<div
					class="min-h-112 rounded-lg border border-border bg-background p-4 shadow-xs transition-all sm:p-6 {previewDevice ===
					'tablet'
						? 'mx-auto max-w-3xl ring-1 ring-border'
						: previewDevice === 'mobile'
							? 'mx-auto max-w-93.75 ring-1 ring-border'
							: 'w-full'}"
				>
				{#if tree.length === 0}
					<div
						class="flex min-h-88 flex-col items-center justify-center rounded-lg border border-dashed border-border p-6 text-center"
					>
						<p class="text-sm font-medium text-foreground">
							{data.docId === 'global:header'
								? 'Kanvas Header (Navbar) kosong'
								: data.docId === 'global:footer'
									? 'Kanvas Footer kosong'
									: 'Kanvas masih kosong'}
						</p>
						<p class="mt-1 max-w-sm text-xs text-muted-foreground">
							{#if data.docId === 'global:header' || data.docId === 'global:footer'}
								Saat kanvas kosong, situs publik memakai {data.docId === 'global:header' ? 'navbar' : 'footer'} bawaan. Muat template awal atau tambahkan Container &amp; widget dari panel kiri.
							{:else}
								Tambahkan <strong>Container</strong> untuk menyusun layout Flex/Grid bersarang, atau langsung
								pilih widget dari panel kiri.
							{/if}
						</p>
						{#if data.docId === 'global:header' || data.docId === 'global:footer'}
							<div class="mt-4 grid w-full max-w-2xl gap-2.5 text-left sm:grid-cols-3">
								{#if data.docId === 'global:header'}
									{#each HEADER_PRESETS as preset (preset.id)}
										<button
											type="button"
											onclick={() => {
												const next = createHeaderPresetTree(preset.id);
												commitTree(next);
												selectedId = next[0]?.id ?? null;
											}}
											class="flex flex-col items-start rounded-lg border border-border bg-card p-3 transition-colors hover:border-foreground hover:bg-muted/40"
										>
											<span class="text-xs font-semibold text-foreground">{preset.name}</span>
											<span class="mt-1 text-[11px] leading-relaxed text-muted-foreground">
												{preset.description}
											</span>
										</button>
									{/each}
								{:else}
									{#each FOOTER_PRESETS as preset (preset.id)}
										<button
											type="button"
											onclick={() => {
												const next = createFooterPresetTree(preset.id);
												commitTree(next);
												selectedId = next[0]?.id ?? null;
											}}
											class="flex flex-col items-start rounded-lg border border-border bg-card p-3 transition-colors hover:border-foreground hover:bg-muted/40"
										>
											<span class="text-xs font-semibold text-foreground">{preset.name}</span>
											<span class="mt-1 text-[11px] leading-relaxed text-muted-foreground">
												{preset.description}
											</span>
										</button>
									{/each}
								{/if}
							</div>
						{/if}
						<div class="mt-4 flex flex-wrap justify-center gap-2">
							<Button type="button" variant={data.docId.startsWith('global:') ? 'outline' : 'default'} size="sm" onclick={() => handleAddWidget('container')}>
								<Plus class="size-3.5" aria-hidden="true" />
								Container
							</Button>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onclick={() => handleAddWidget('heading')}
							>
								<Plus class="size-3.5" aria-hidden="true" />
								Heading
							</Button>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onclick={() => handleAddWidget('text_editor')}
							>
								<Plus class="size-3.5" aria-hidden="true" />
								Text Editor
							</Button>
						</div>
					</div>
				{:else}
					<div class="space-y-3">
						{#each tree as node, idx (node.id)}
							<BuilderNodeRenderer
								{node}
								editable={true}
								{selectedId}
								{previewDevice}
								parentId={null}
								index={idx}
								onselect={(id) => {
									selectedId = id;
									focusedBannerItemIndex = null;
								}}
								onselectsubitem={handleSelectBannerItem}
								onaddchild={handleAddChildPrompt}
								ondropnode={handleDropNode}
								onupdatesetting={handleUpdateSettingById}
							/>
						{/each}
					</div>
					<div
						class="mt-5 flex flex-wrap justify-center gap-2 border-t border-dashed border-border pt-4"
					>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => handleAddWidget('container', true)}
						>
							<Plus class="size-3.5" aria-hidden="true" />
							Tambah Container Baru (Root)
						</Button>
					</div>
				{/if}
				</div>
			</div>
		</section>

		<!-- RIGHT PANEL: Content / Style / Advanced + Page Settings -->
		<aside
			class="flex min-h-0 flex-col gap-3 border-t border-border bg-card p-3 xl:h-full xl:border-t-0 xl:border-l"
		>
			{#if selectedNode && rightTab !== 'page'}
				<div class="flex shrink-0 items-center justify-between border-b border-border pb-2">
					<span class="truncate text-xs font-semibold text-foreground">
						{selectedNode.label || selectedWidgetDef?.name || selectedNode.type}
					</span>
					<Badge variant="outline" class="text-[10px]">{selectedNode.type}</Badge>
				</div>
			{/if}
			<div
				class="grid shrink-0 gap-1 rounded-md bg-muted p-1 {data.docId === 'homepage'
					? 'grid-cols-4'
					: 'grid-cols-3'}"
			>
				<button
					type="button"
					onclick={() => (rightTab = 'content')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {rightTab === 'content'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Content
				</button>
				<button
					type="button"
					onclick={() => (rightTab = 'style')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {rightTab === 'style'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Style
				</button>
				<button
					type="button"
					onclick={() => (rightTab = 'advanced')}
					class="rounded-sm py-1.5 text-xs font-medium transition-colors {rightTab === 'advanced'
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Advanced
				</button>
				{#if data.docId === 'homepage'}
					<button
						type="button"
						onclick={() => (rightTab = 'page')}
						class="rounded-sm py-1.5 text-xs font-medium transition-colors {rightTab === 'page'
							? 'bg-background text-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'}"
					>
						Halaman
					</button>
				{/if}
			</div>

			<div class="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
				{#if rightTab === 'page' && data.docId === 'homepage'}
					<form
						method="POST"
						action="?/saveReading"
						class="space-y-3"
						use:enhance={() => {
							savingReading = true;
							return async ({ update }) => {
								await update({ reset: false });
								savingReading = false;
							};
						}}
					>
						<h2 class="text-sm font-semibold text-foreground">Mode Halaman Depan</h2>
						<div class="space-y-1.5 text-xs">
							<label class="flex items-center gap-2 text-foreground">
								<input type="radio" name="homepageMode" value="sections" bind:group={homepageMode} />
								Visual Builder (Dokumen Ini)
							</label>
							<label class="flex items-center gap-2 text-foreground">
								<input
									type="radio"
									name="homepageMode"
									value="static_page"
									bind:group={homepageMode}
								/>
								Halaman Statis
							</label>
							<label class="flex items-center gap-2 text-foreground">
								<input type="radio" name="homepageMode" value="blog_feed" bind:group={homepageMode} />
								Feed Artikel Blog
							</label>
						</div>

						{#if homepageMode === 'static_page'}
							<select
								name="homepagePageSlug"
								bind:value={homepagePageSlug}
								class="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
							>
								<option value="">-- Pilih halaman --</option>
								{#each data.publishedPages as pageItem (pageItem.id)}
									<option value={pageItem.slug}>{pageItem.title} (/{pageItem.slug})</option>
								{/each}
							</select>
						{:else}
							<input type="hidden" name="homepagePageSlug" value={homepagePageSlug} />
						{/if}

						<label class="flex items-start gap-2 text-xs text-foreground">
							<input
								type="checkbox"
								name="showAdminLinkInHeader"
								bind:checked={showAdminLinkInHeader}
								class="mt-0.5"
							/>
							<span>Tampilkan tombol Dashboard &amp; Masuk di navbar publik</span>
						</label>

						<Button type="submit" variant="outline" size="sm" class="w-full" disabled={savingReading}>
							{savingReading ? 'Menyimpan...' : 'Simpan Pengaturan'}
						</Button>
					</form>
				{:else if selectedNode}
					{#if rightTab === 'content'}
						{#if selectedNode.type === 'container'}
							<div class="space-y-3">
								<p class="text-xs text-muted-foreground">
									Container menampung widget atau container lain. Atur Flex/Grid, arah, dan gap di
									tab <strong>Style</strong>.
								</p>
								<Button
									type="button"
									variant="outline"
									size="sm"
									class="w-full"
									onclick={() => {
										targetParentId = selectedNode.id;
										leftTab = 'elements';
									}}
								>
									<Plus class="size-3.5" aria-hidden="true" />
									Tambah Elemen ke Container Ini
								</Button>
							</div>
						{:else if selectedNode.type === 'heading'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-head-text">Teks Judul</Label>
									<Input
										id="w-head-text"
										value={String(selectedNode.settings.text ?? '')}
										oninput={(e) => patchSelectedSetting('text', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-head-tag">Tag HTML</Label>
									<select
										id="w-head-tag"
										value={String(selectedNode.settings.tag ?? 'h2')}
										onchange={(e) => patchSelectedSetting('tag', e.currentTarget.value)}
										class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
									>
										<option value="h1">H1</option>
										<option value="h2">H2</option>
										<option value="h3">H3</option>
										<option value="h4">H4</option>
									</select>
								</div>
							</div>
						{:else if selectedNode.type === 'text_editor'}
							<div class="space-y-2">
								<Label>Konten Teks & Tautan</Label>
								{#key selectedNode.id}
									<RichTextEditor
										bind:value={
											() => String(selectedNode.settings.html ?? ''),
											(v) => patchSelectedSetting('html', v)
										}
									/>
								{/key}
								<p class="text-[11px] text-muted-foreground">
									Atau sunting HTML langsung di bawah:
								</p>
								<textarea
									rows={4}
									aria-label="HTML Text Editor"
									value={String(selectedNode.settings.html ?? '')}
									oninput={(e) => patchSelectedSetting('html', e.currentTarget.value)}
									class="w-full rounded-md border border-input bg-background p-2 font-mono text-xs text-foreground"
								></textarea>
							</div>
						{:else if selectedNode.type === 'image'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-img-url">URL Gambar</Label>
									<div class="flex gap-2">
										<Input
											id="w-img-url"
											value={String(selectedNode.settings.url ?? '')}
											oninput={(e) => patchSelectedSetting('url', e.currentTarget.value)}
										/>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onclick={() => openMediaFor('image')}
										>
											Media
										</Button>
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-img-alt">Alt Text</Label>
									<Input
										id="w-img-alt"
										value={String(selectedNode.settings.alt ?? '')}
										oninput={(e) => patchSelectedSetting('alt', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-img-cap">Caption</Label>
									<Input
										id="w-img-cap"
										value={String(selectedNode.settings.caption ?? '')}
										oninput={(e) => patchSelectedSetting('caption', e.currentTarget.value)}
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1.5">
										<Label for="w-img-fit">Object Fit</Label>
										<select
											id="w-img-fit"
											value={String(selectedNode.settings.objectFit ?? 'cover')}
											onchange={(e) => patchSelectedSetting('objectFit', e.currentTarget.value)}
											class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
										>
											<option value="cover">Cover</option>
											<option value="contain">Contain</option>
											<option value="fill">Fill</option>
										</select>
									</div>
									<div class="space-y-1.5">
										<Label for="w-img-pos">Posisi Gambar</Label>
										<select
											id="w-img-pos"
											value={String(selectedNode.settings.objectPosition ?? 'center')}
											onchange={(e) => patchSelectedSetting('objectPosition', e.currentTarget.value)}
											class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
										>
											<option value="center">Tengah</option>
											<option value="top">Atas</option>
											<option value="bottom">Bawah</option>
											<option value="left">Kiri</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'button'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-btn-label">Teks Tombol</Label>
									<Input
										id="w-btn-label"
										value={String(selectedNode.settings.label ?? '')}
										oninput={(e) => patchSelectedSetting('label', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-btn-href">Tautan (URL / Slug)</Label>
									<Input
										id="w-btn-href"
										value={String(selectedNode.settings.href ?? '')}
										oninput={(e) => patchSelectedSetting('href', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-btn-var">Variasi</Label>
									<select
										id="w-btn-var"
										value={String(selectedNode.settings.variant ?? 'default')}
										onchange={(e) => patchSelectedSetting('variant', e.currentTarget.value)}
										class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
									>
										<option value="default">Utama (Solid)</option>
										<option value="outline">Outline</option>
										<option value="secondary">Sekunder</option>
										<option value="ghost">Ghost</option>
									</select>
								</div>
								<label class="flex items-center gap-2 text-xs text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.newTab)}
										onchange={(e) => patchSelectedSetting('newTab', e.currentTarget.checked)}
									/>
									Buka di tab baru
								</label>
							</div>
						{:else if selectedNode.type === 'icon'}
							{@const currentIcon = String(selectedNode.settings.name ?? 'layers')}
							{@const filteredIcons = BUILDER_ICON_META.filter(
								(ic) =>
									!iconSearch.trim() ||
									ic.label.toLowerCase().includes(iconSearch.toLowerCase()) ||
									ic.id.toLowerCase().includes(iconSearch.toLowerCase())
							)}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<div class="flex items-center justify-between">
										<Label>Pilih Ikon ({BUILDER_ICON_META.length})</Label>
										<span class="font-mono text-[10px] text-muted-foreground">{currentIcon}</span>
									</div>
									<Input
										type="search"
										placeholder="Cari ikon..."
										bind:value={iconSearch}
										class="h-8 text-xs"
									/>
									<div class="grid max-h-44 grid-cols-6 gap-1 overflow-y-auto rounded-md border border-border bg-background p-1.5">
										{#each filteredIcons as ic (ic.id)}
											{@const IconComp = getBuilderIconComponent(ic.id)}
											<button
												type="button"
												title={ic.label}
												onclick={() => patchSelectedSetting('name', ic.id)}
												class="flex aspect-square items-center justify-center rounded border transition-colors {currentIcon ===
												ic.id
													? 'border-primary bg-primary/10 text-primary'
													: 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground'}"
											>
												<IconComp class="size-4" aria-hidden="true" />
											</button>
										{/each}
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-icon-size">Ukuran (px)</Label>
									<Input
										id="w-icon-size"
										type="number"
										min={12}
										max={96}
										value={Number(selectedNode.settings.size ?? 24)}
										oninput={(e) =>
											patchSelectedSetting('size', Number(e.currentTarget.value) || 24)}
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'divider'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-div-style">Gaya Garis</Label>
									<select
										id="w-div-style"
										value={String(selectedNode.settings.lineStyle ?? 'solid')}
										onchange={(e) => patchSelectedSetting('lineStyle', e.currentTarget.value)}
										class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
									>
										<option value="solid">Solid</option>
										<option value="dashed">Dashed</option>
										<option value="dotted">Dotted</option>
									</select>
								</div>
								<div class="space-y-1.5">
									<Label for="w-div-thick">Ketebalan</Label>
									<Input
										id="w-div-thick"
										value={String(selectedNode.settings.thickness ?? '1px')}
										oninput={(e) => patchSelectedSetting('thickness', e.currentTarget.value)}
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'spacer'}
							<div class="space-y-1.5">
								<Label for="w-spacer-h">Tinggi Ruang Kosong</Label>
								<Input
									id="w-spacer-h"
									placeholder="2rem atau 48px"
									value={String(selectedNode.settings.height ?? '2rem')}
									oninput={(e) => patchSelectedSetting('height', e.currentTarget.value)}
								/>
							</div>
						{:else if selectedNode.type === 'video'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-vid-url">URL Video (YouTube, Vimeo, atau MP4)</Label>
									<Input
										id="w-vid-url"
										value={String(selectedNode.settings.url ?? '')}
										oninput={(e) => patchSelectedSetting('url', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-vid-ratio">Rasio Aspek</Label>
									<select
										id="w-vid-ratio"
										value={String(selectedNode.settings.aspectRatio ?? '16/9')}
										onchange={(e) => patchSelectedSetting('aspectRatio', e.currentTarget.value)}
										class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
									>
										<option value="16/9">16:9</option>
										<option value="4/3">4:3</option>
										<option value="1/1">1:1</option>
									</select>
								</div>
							</div>
						{:else if selectedNode.type === 'html'}
							<div class="space-y-1.5">
								<Label for="w-html-code">Kode HTML</Label>
								<textarea
									id="w-html-code"
									rows={6}
									value={String(selectedNode.settings.code ?? '')}
									oninput={(e) => patchSelectedSetting('code', e.currentTarget.value)}
									class="w-full rounded-md border border-input bg-background p-2.5 font-mono text-xs text-foreground"
								></textarea>
							</div>
						{:else if selectedNode.type === 'icon_box'}
							{@const currentIcon = String(selectedNode.settings.icon ?? 'sparkles')}
							{@const filteredIcons = BUILDER_ICON_META.filter(
								(ic) =>
									!iconSearch.trim() ||
									ic.label.toLowerCase().includes(iconSearch.toLowerCase()) ||
									ic.id.toLowerCase().includes(iconSearch.toLowerCase())
							)}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<div class="flex items-center justify-between">
										<Label>Ikon</Label>
										<span class="font-mono text-[10px] text-muted-foreground">{currentIcon}</span>
									</div>
									<Input
										type="search"
										placeholder="Cari ikon..."
										bind:value={iconSearch}
										class="h-8 text-xs"
									/>
									<div class="grid max-h-36 grid-cols-6 gap-1 overflow-y-auto rounded-md border border-border bg-background p-1.5">
										{#each filteredIcons as ic (ic.id)}
											{@const IconComp = getBuilderIconComponent(ic.id)}
											<button
												type="button"
												title={ic.label}
												onclick={() => patchSelectedSetting('icon', ic.id)}
												class="flex aspect-square items-center justify-center rounded border transition-colors {currentIcon ===
												ic.id
													? 'border-primary bg-primary/10 text-primary'
													: 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground'}"
											>
												<IconComp class="size-4" aria-hidden="true" />
											</button>
										{/each}
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-ibox-title">Judul</Label>
									<Input
										id="w-ibox-title"
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-ibox-desc">Deskripsi</Label>
									<textarea
										id="w-ibox-desc"
										rows={3}
										value={String(selectedNode.settings.description ?? '')}
										oninput={(e) => patchSelectedSetting('description', e.currentTarget.value)}
										class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
									></textarea>
								</div>
								<div class="space-y-1.5">
									<Label for="w-ibox-href">Tautan (Opsional)</Label>
									<Input
										id="w-ibox-href"
										placeholder="/layanan"
										value={String(selectedNode.settings.href ?? '')}
										oninput={(e) => patchSelectedSetting('href', e.currentTarget.value)}
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'image_box'}
							<div class="space-y-3 text-xs">
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Gaya Kartu</Label>
										<select
											value={String(selectedNode.settings.stylePreset ?? 'simple')}
											onchange={(e) => patchSelectedSetting('stylePreset', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="simple">Simple (Standar)</option>
											<option value="badge">Badge Strip</option>
											<option value="overlay">Overlay Penuh</option>
											<option value="shade">Shade Gradient</option>
											<option value="label">Label Mengambang</option>
											<option value="push">Push Naik</option>
											<option value="vertical">Horizontal / Boxed</option>
											<option value="circle">Lingkaran (Circle)</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Efek Hover</Label>
										<select
											value={String(selectedNode.settings.hoverEffect ?? 'zoom')}
											onchange={(e) => patchSelectedSetting('hoverEffect', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="zoom">Zoom Halus</option>
											<option value="bounce">Bounce Naik</option>
											<option value="blur">Blur In</option>
											<option value="none">Tanpa Efek</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Rasio Gambar</Label>
										<select
											value={String(selectedNode.settings.aspectRatio ?? '4/3')}
											onchange={(e) => patchSelectedSetting('aspectRatio', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="16/9">16:9</option>
											<option value="4/3">4:3</option>
											<option value="1/1">1:1 (Persegi)</option>
											<option value="4/5">4:5 (Potret)</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Perataan Teks</Label>
										<select
											value={String(selectedNode.settings.textAlign ?? 'center')}
											onchange={(e) => patchSelectedSetting('textAlign', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-imgbox-url">URL Gambar</Label>
									<div class="flex gap-1.5">
										<Input
											id="w-imgbox-url"
											value={String(selectedNode.settings.imageUrl ?? '')}
											oninput={(e) => patchSelectedSetting('imageUrl', e.currentTarget.value)}
										/>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onclick={() => openMediaFor('image_box')}
										>
											Pilih
										</Button>
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-imgbox-title">Judul</Label>
									<Input
										id="w-imgbox-title"
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-imgbox-desc">Deskripsi</Label>
									<textarea
										id="w-imgbox-desc"
										rows={3}
										value={String(selectedNode.settings.description ?? '')}
										oninput={(e) => patchSelectedSetting('description', e.currentTarget.value)}
										class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
									></textarea>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1.5">
										<Label for="w-imgbox-cta">Label Tombol (Opsional)</Label>
										<Input
											id="w-imgbox-cta"
											placeholder="Lihat Detail"
											value={String(selectedNode.settings.ctaLabel ?? '')}
											oninput={(e) => patchSelectedSetting('ctaLabel', e.currentTarget.value)}
										/>
									</div>
									<div class="space-y-1.5">
										<Label for="w-imgbox-href">Tautan (Opsional)</Label>
										<Input
											id="w-imgbox-href"
											placeholder="/shop"
											value={String(selectedNode.settings.href ?? '')}
											oninput={(e) => patchSelectedSetting('href', e.currentTarget.value)}
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'testimonial'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-testi-quote">Kutipan</Label>
									<textarea
										id="w-testi-quote"
										rows={3}
										value={String(selectedNode.settings.quote ?? '')}
										oninput={(e) => patchSelectedSetting('quote', e.currentTarget.value)}
										class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
									></textarea>
								</div>
								<div class="space-y-1.5">
									<Label for="w-testi-name">Nama</Label>
									<Input
										id="w-testi-name"
										value={String(selectedNode.settings.authorName ?? '')}
										oninput={(e) => patchSelectedSetting('authorName', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-testi-role">Jabatan / Peran</Label>
									<Input
										id="w-testi-role"
										value={String(selectedNode.settings.authorRole ?? '')}
										oninput={(e) => patchSelectedSetting('authorRole', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-testi-rating">Rating (1-5)</Label>
									<Input
										id="w-testi-rating"
										type="number"
										min={1}
										max={5}
										value={Number(selectedNode.settings.rating ?? 5)}
										oninput={(e) =>
											patchSelectedSetting('rating', Math.max(1, Math.min(5, Number(e.currentTarget.value) || 5)))}
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'counter'}
							<div class="space-y-2 rounded-md border border-border bg-muted/20 p-2.5">
								<p class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
									Visibilitas Perangkat
								</p>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnDesktop)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnDesktop: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Desktop
								</label>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnTablet)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnTablet: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Tablet
								</label>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnMobile)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnMobile: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Mobile
								</label>
							</div>
							<div class="grid grid-cols-3 gap-2">
								<div class="space-y-1.5">
									<Label for="w-cnt-pre">Awalan</Label>
									<Input
										id="w-cnt-pre"
										value={String(selectedNode.settings.prefix ?? '')}
										oninput={(e) => patchSelectedSetting('prefix', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-cnt-num">Angka</Label>
									<Input
										id="w-cnt-num"
										value={String(selectedNode.settings.number ?? '')}
										oninput={(e) => patchSelectedSetting('number', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-cnt-suf">Akhiran</Label>
									<Input
										id="w-cnt-suf"
										value={String(selectedNode.settings.suffix ?? '')}
										oninput={(e) => patchSelectedSetting('suffix', e.currentTarget.value)}
									/>
								</div>
							</div>
							<div class="mt-2 space-y-1.5">
								<Label for="w-cnt-lbl">Label</Label>
								<Input
									id="w-cnt-lbl"
									value={String(selectedNode.settings.label ?? '')}
									oninput={(e) => patchSelectedSetting('label', e.currentTarget.value)}
								/>
							</div>
						{:else if selectedNode.type === 'progress_bar'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-pb-title">Judul</Label>
									<Input
										id="w-pb-title"
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-pb-pct">Persentase (0-100)</Label>
									<Input
										id="w-pb-pct"
										type="number"
										min={0}
										max={100}
										value={Number(selectedNode.settings.percentage ?? 80)}
										oninput={(e) =>
											patchSelectedSetting(
												'percentage',
												Math.max(0, Math.min(100, Number(e.currentTarget.value) || 0))
											)}
									/>
								</div>
								<label class="flex items-center gap-2 text-xs text-muted-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showPercentage ?? true)}
										onchange={(e) => patchSelectedSetting('showPercentage', e.currentTarget.checked)}
									/>
									<span>Tampilkan angka persentase</span>
								</label>
							</div>
						{:else if selectedNode.type === 'accordion'}
							{@const accItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{ title: string; content: string }>)
								: []}
							<div class="space-y-2.5">
								{#each accItems as item, idx (idx)}
									<div class="space-y-1.5 rounded-md border border-border bg-background p-2">
										<div class="flex items-center justify-between gap-2">
											<span class="text-[11px] font-medium text-muted-foreground">Item {idx + 1}</span>
											<button
												type="button"
												onclick={() =>
													patchSelectedSetting(
														'items',
														accItems.filter((_, i) => i !== idx)
													)}
												class="text-[11px] text-destructive hover:underline"
											>
												Hapus
											</button>
										</div>
										<Input
											placeholder="Pertanyaan / judul"
											value={item.title}
											oninput={(e) => {
												const next = accItems.map((it, i) =>
													i === idx ? { ...it, title: e.currentTarget.value } : it
												);
												patchSelectedSetting('items', next);
											}}
											class="h-8 text-xs"
										/>
										<textarea
											rows={2}
											placeholder="Jawaban / isi"
											value={item.content}
											oninput={(e) => {
												const next = accItems.map((it, i) =>
													i === idx ? { ...it, content: e.currentTarget.value } : it
												);
												patchSelectedSetting('items', next);
											}}
											class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
										></textarea>
									</div>
								{/each}
								<Button
									type="button"
									variant="outline"
									size="xs"
									class="w-full"
									onclick={() =>
										patchSelectedSetting('items', [
											...accItems,
											{ title: 'Pertanyaan Baru', content: 'Isi jawaban di sini.' }
										])}
								>
									<Plus class="size-3" /> Tambah Item Accordion
								</Button>
							</div>
						{:else if selectedNode.type === 'tabs'}
							{@const tabItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{ label: string; content: string }>)
								: []}
							<div class="space-y-2.5">
								{#each tabItems as item, idx (idx)}
									<div class="space-y-1.5 rounded-md border border-border bg-background p-2">
										<div class="flex items-center justify-between gap-2">
											<span class="text-[11px] font-medium text-muted-foreground">Tab {idx + 1}</span>
											<button
												type="button"
												onclick={() =>
													patchSelectedSetting(
														'items',
														tabItems.filter((_, i) => i !== idx)
													)}
												class="text-[11px] text-destructive hover:underline"
											>
												Hapus
											</button>
										</div>
										<Input
											placeholder="Label tab"
											value={item.label}
											oninput={(e) => {
												const next = tabItems.map((it, i) =>
													i === idx ? { ...it, label: e.currentTarget.value } : it
												);
												patchSelectedSetting('items', next);
											}}
											class="h-8 text-xs"
										/>
										<textarea
											rows={2}
											placeholder="Konten tab"
											value={item.content}
											oninput={(e) => {
												const next = tabItems.map((it, i) =>
													i === idx ? { ...it, content: e.currentTarget.value } : it
												);
												patchSelectedSetting('items', next);
											}}
											class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
										></textarea>
									</div>
								{/each}
								<Button
									type="button"
									variant="outline"
									size="xs"
									class="w-full"
									onclick={() =>
										patchSelectedSetting('items', [
											...tabItems,
											{ label: `Tab ${tabItems.length + 1}`, content: 'Isi konten tab.' }
										])}
								>
									<Plus class="size-3" /> Tambah Tab
								</Button>
							</div>
						{:else if selectedNode.type === 'gallery'}
							{@const galImages = Array.isArray(selectedNode.settings.images)
								? (selectedNode.settings.images as Array<{ url: string; alt: string }>)
								: []}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-gal-cols">Jumlah Kolom (1-6)</Label>
									<Input
										id="w-gal-cols"
										type="number"
										min={1}
										max={6}
										value={Number(selectedNode.settings.columns ?? 3)}
										oninput={(e) =>
											patchSelectedSetting(
												'columns',
												Math.max(1, Math.min(6, Number(e.currentTarget.value) || 3))
											)}
									/>
								</div>
								<div class="space-y-2">
									{#each galImages as img, idx (idx)}
										<div class="flex items-center gap-2 rounded-md border border-border bg-background p-1.5">
											<img src={img.url} alt={img.alt} class="size-9 shrink-0 rounded object-cover" />
											<span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
												{img.alt || img.url}
											</span>
											<button
												type="button"
												onclick={() =>
													patchSelectedSetting(
														'images',
														galImages.filter((_, i) => i !== idx)
													)}
												class="px-1 text-[11px] text-destructive hover:underline"
											>
												Hapus
											</button>
										</div>
									{/each}
									<Button
										type="button"
										variant="outline"
										size="xs"
										class="w-full"
										onclick={() => openMediaFor('gallery')}
									>
										<Plus class="size-3" /> Tambah Gambar dari Media
									</Button>
								</div>
							</div>
						{:else if selectedNode.type === 'hero'}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-hero-eyebrow">Label Atas (Eyebrow)</Label>
									<Input
										id="w-hero-eyebrow"
										value={String(selectedNode.settings.eyebrow ?? '')}
										oninput={(e) => patchSelectedSetting('eyebrow', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-hero-title">Judul Utama</Label>
									<Input
										id="w-hero-title"
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="w-hero-sub">Subjudul / Deskripsi</Label>
									<textarea
										id="w-hero-sub"
										rows={3}
										value={String(selectedNode.settings.subtitle ?? '')}
										oninput={(e) => patchSelectedSetting('subtitle', e.currentTarget.value)}
										class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground"
									></textarea>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1.5">
										<Label for="w-hero-p-lbl">Tombol Utama</Label>
										<Input
											id="w-hero-p-lbl"
											value={String(selectedNode.settings.primaryLabel ?? '')}
											oninput={(e) => patchSelectedSetting('primaryLabel', e.currentTarget.value)}
										/>
									</div>
									<div class="space-y-1.5">
										<Label for="w-hero-p-href">URL Utama</Label>
										<Input
											id="w-hero-p-href"
											value={String(selectedNode.settings.primaryHref ?? '/')}
											oninput={(e) => patchSelectedSetting('primaryHref', e.currentTarget.value)}
										/>
									</div>
									<div class="space-y-1.5">
										<Label for="w-hero-s-lbl">Tombol Kedua</Label>
										<Input
											id="w-hero-s-lbl"
											placeholder="Opsional"
											value={String(selectedNode.settings.secondaryLabel ?? '')}
											oninput={(e) => patchSelectedSetting('secondaryLabel', e.currentTarget.value)}
										/>
									</div>
									<div class="space-y-1.5">
										<Label for="w-hero-s-href">URL Kedua</Label>
										<Input
											id="w-hero-s-href"
											value={String(selectedNode.settings.secondaryHref ?? '')}
											oninput={(e) => patchSelectedSetting('secondaryHref', e.currentTarget.value)}
										/>
									</div>
								</div>
								<div class="space-y-1.5">
									<Label for="w-hero-bg">Gambar Latar</Label>
									<div class="flex gap-1.5">
										<Input
											id="w-hero-bg"
											placeholder="URL gambar..."
											value={String(selectedNode.settings.backgroundImage ?? '')}
											oninput={(e) => patchSelectedSetting('backgroundImage', e.currentTarget.value)}
										/>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onclick={() => openMediaFor('hero')}
										>
											Pilih
										</Button>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1.5">
										<Label for="w-hero-align">Perataan</Label>
										<select
											id="w-hero-align"
											value={String(selectedNode.settings.align ?? 'center')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
										>
											<option value="center">Tengah</option>
											<option value="left">Kiri</option>
										</select>
									</div>
									<div class="space-y-1.5">
										<Label for="w-hero-h">Tinggi Min</Label>
										<Input
											id="w-hero-h"
											placeholder="380px"
											value={String(selectedNode.settings.minHeight ?? '380px')}
											oninput={(e) => patchSelectedSetting('minHeight', e.currentTarget.value)}
										/>
									</div>
									<div class="col-span-2 space-y-1.5">
										<Label for="w-hero-bgpos">Posisi Gambar Latar</Label>
										<select
											id="w-hero-bgpos"
											value={String(selectedNode.settings.backgroundPosition ?? 'center')}
											onchange={(e) => patchSelectedSetting('backgroundPosition', e.currentTarget.value)}
											class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
										>
											<option value="center">Tengah</option>
											<option value="top">Atas</option>
											<option value="bottom">Bawah</option>
											<option value="left">Kiri</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'slider'}
							{@const slides = Array.isArray(selectedNode.settings.slides)
								? (selectedNode.settings.slides as Array<{ imageUrl: string; title: string; caption: string }>)
								: []}
							<div class="space-y-3">
								<div class="space-y-1.5">
									<Label for="w-sl-ratio">Rasio Aspek</Label>
									<select
										id="w-sl-ratio"
										value={String(selectedNode.settings.aspectRatio ?? '16/9')}
										onchange={(e) => patchSelectedSetting('aspectRatio', e.currentTarget.value)}
										class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
									>
										<option value="16/9">16:9 (Standar)</option>
										<option value="21/9">21:9 (Lebar)</option>
										<option value="4/3">4:3</option>
									</select>
								</div>
								<div class="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/20 p-2.5 text-xs">
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.autoplay ?? true)}
											onchange={(e) => patchSelectedSetting('autoplay', e.currentTarget.checked)}
										/>
										Slide Otomatis
									</label>
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.pauseOnHover ?? true)}
											onchange={(e) => patchSelectedSetting('pauseOnHover', e.currentTarget.checked)}
										/>
										Jeda saat Hover
									</label>
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.showArrows ?? true)}
											onchange={(e) => patchSelectedSetting('showArrows', e.currentTarget.checked)}
										/>
										Tombol Panah
									</label>
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.showDots ?? true)}
											onchange={(e) => patchSelectedSetting('showDots', e.currentTarget.checked)}
										/>
										Titik Indikator
									</label>
									{#if Boolean(selectedNode.settings.autoplay ?? true)}
										<div class="col-span-2 pt-1">
											<Label for="w-sl-interval" class="text-[11px]">Interval Timer (milidetik)</Label>
											<Input
												id="w-sl-interval"
												type="number"
												min={1000}
												max={30000}
												step={500}
												value={String(selectedNode.settings.intervalMs ?? 4500)}
												oninput={(e) =>
													patchSelectedSetting(
														'intervalMs',
														Math.max(1000, Number(e.currentTarget.value || 4500))
													)}
												class="mt-1 h-8 text-xs"
											/>
										</div>
									{/if}
								</div>
								<div class="space-y-2">
									{#each slides as slide, idx (idx)}
										<div class="space-y-1.5 rounded-md border border-border bg-background p-2">
											<div class="flex items-center justify-between gap-2">
												<span class="text-[11px] font-medium text-muted-foreground">
													Slide {idx + 1}
												</span>
												<button
													type="button"
													onclick={() =>
														patchSelectedSetting(
															'slides',
															slides.filter((_, i) => i !== idx)
														)}
													class="text-[11px] text-destructive hover:underline"
												>
													Hapus
												</button>
											</div>
											<div class="flex gap-1.5">
												<Input
													placeholder="URL gambar..."
													value={slide.imageUrl}
													oninput={(e) => {
														const next = slides.map((s, i) =>
															i === idx ? { ...s, imageUrl: e.currentTarget.value } : s
														);
														patchSelectedSetting('slides', next);
													}}
													class="h-8 text-xs"
												/>
												<Button
													type="button"
													variant="outline"
													size="xs"
													onclick={() => openMediaFor('slider', idx)}
												>
													Pilih
												</Button>
											</div>
											<Input
												placeholder="Judul slide"
												value={slide.title}
												oninput={(e) => {
													const next = slides.map((s, i) =>
														i === idx ? { ...s, title: e.currentTarget.value } : s
													);
													patchSelectedSetting('slides', next);
												}}
												class="h-8 text-xs"
											/>
											<Input
												placeholder="Keterangan singkat"
												value={slide.caption}
												oninput={(e) => {
													const next = slides.map((s, i) =>
														i === idx ? { ...s, caption: e.currentTarget.value } : s
													);
													patchSelectedSetting('slides', next);
												}}
												class="h-8 text-xs"
											/>
										</div>
									{/each}
									<Button
										type="button"
										variant="outline"
										size="xs"
										class="w-full"
										onclick={() =>
											patchSelectedSetting('slides', [
												...slides,
												{ imageUrl: '', title: `Slide ${slides.length + 1}`, caption: '' }
											])}
									>
										<Plus class="size-3" /> Tambah Slide
									</Button>
								</div>
							</div>
						{:else if selectedNode.type === 'site_brand'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Nama Brand (opsional)</Label>
									<Input
										placeholder={data.settings.siteName}
										value={String(selectedNode.settings.brandText ?? '')}
										oninput={(e) => patchSelectedSetting('brandText', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
									<p class="mt-1 text-[10px] text-muted-foreground">
										Kosongkan untuk memakai nama situs dari Settings ({data.settings.siteName}).
									</p>
								</div>
								<div>
									<Label class="text-xs">Tagline (opsional)</Label>
									<Input
										placeholder="Contoh: Solusi Digital Terpadu"
										value={String(selectedNode.settings.tagline ?? '')}
										oninput={(e) => patchSelectedSetting('tagline', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">Logo URL (opsional)</Label>
									<div class="mt-1 flex gap-1.5">
										<Input
											placeholder="https://... atau /uploads/..."
											value={String(selectedNode.settings.logoUrl ?? '')}
											oninput={(e) => patchSelectedSetting('logoUrl', e.currentTarget.value)}
											class="h-8 text-xs"
										/>
										<Button
											type="button"
											variant="outline"
											size="xs"
											onclick={() => openMediaFor('site_brand')}
										>
											Pilih
										</Button>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Ukuran Teks Brand</Label>
										<Input
											placeholder="16px / 1.25rem"
											value={String(selectedNode.settings.fontSize ?? '')}
											oninput={(e) => patchSelectedSetting('fontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Tinggi Logo</Label>
										<Input
											placeholder="28px"
											value={String(selectedNode.settings.logoHeight ?? '28px')}
											oninput={(e) => patchSelectedSetting('logoHeight', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<Label class="text-xs">Link Tujuan</Label>
									<Input
										placeholder="/"
										value={String(selectedNode.settings.href ?? '/')}
										oninput={(e) => patchSelectedSetting('href', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">Warna Teks (opsional)</Label>
									<div class="mt-1">
										<ColorPaletteField
											ariaLabel="Warna teks Site Brand"
											placeholder="#111827 atau var(--foreground)"
											value={String(selectedNode.settings.textColor ?? '')}
											onchange={(val) => patchSelectedSetting('textColor', val)}
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'nav_menu'}
							{@const navSource = String(selectedNode.settings.source ?? 'header')}
							{@const navItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{ label: string; href: string }>)
								: []}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Sumber Menu</Label>
									<select
										value={navSource}
										onchange={(e) => patchSelectedSetting('source', e.currentTarget.value)}
										class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									>
										<option value="header">Menu Header CMS (/admin/content)</option>
										<option value="footer">Menu Footer CMS (/admin/content)</option>
										<option value="custom">Tautan Kustom (Manual)</option>
									</select>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Tata Letak</Label>
										<select
											value={String(selectedNode.settings.layout ?? 'horizontal')}
											onchange={(e) => patchSelectedSetting('layout', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="horizontal">Horizontal</option>
											<option value="vertical">Vertikal</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Perataan</Label>
										<select
											value={String(selectedNode.settings.align ?? 'left')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Jarak Item (Gap)</Label>
										<Input
											placeholder="1.25rem"
											value={String(selectedNode.settings.gap ?? '1.25rem')}
											oninput={(e) => patchSelectedSetting('gap', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Warna Tautan</Label>
										<Input
											placeholder="opsional"
											value={String(selectedNode.settings.linkColor ?? '')}
											oninput={(e) => patchSelectedSetting('linkColor', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<div class="flex items-center justify-between gap-2">
										<Label class="text-xs">Ukuran Teks</Label>
										<div class="flex items-center gap-1">
											{#each ['12px', '14px', '16px', '18px'] as fsOpt (fsOpt)}
												<button
													type="button"
													onclick={() => patchSelectedSetting('fontSize', fsOpt)}
													class="rounded border px-1.5 py-0.5 text-[10px] transition-colors {String(selectedNode.settings.fontSize ?? '') ===
													fsOpt
														? 'border-primary bg-primary/10 font-medium text-primary'
														: 'border-border text-muted-foreground hover:text-foreground'}"
												>
													{fsOpt}
												</button>
											{/each}
										</div>
									</div>
									<Input
										placeholder="14px atau 0.875rem"
										value={String(selectedNode.settings.fontSize ?? '')}
										oninput={(e) => patchSelectedSetting('fontSize', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showThemeToggle ?? false)}
										onchange={(e) =>
											patchSelectedSetting('showThemeToggle', e.currentTarget.checked)}
									/>
									Tampilkan tombol Dark/Light Mode
								</label>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showMobileDrawer ?? true)}
										onchange={(e) =>
											patchSelectedSetting('showMobileDrawer', e.currentTarget.checked)}
									/>
									Gunakan drawer hamburger di mobile
								</label>
								{#if Boolean(selectedNode.settings.showMobileDrawer ?? true)}
									<div>
										<Label class="text-xs">Posisi Drawer Mobile</Label>
										<select
											value={String(selectedNode.settings.drawerPosition ?? 'right')}
											onchange={(e) => patchSelectedSetting('drawerPosition', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="right">Slide dari Kanan</option>
											<option value="left">Slide dari Kiri</option>
										</select>
									</div>
								{/if}

								{#if navSource === 'custom'}
									<div class="space-y-2 border-t border-border pt-2">
										<p class="text-[11px] font-semibold text-muted-foreground uppercase">
											Daftar Tautan ({navItems.length})
										</p>
										{#each navItems as item, idx (idx)}
											<div class="space-y-1.5 rounded-md border border-border bg-muted/20 p-2">
												<div class="flex items-center justify-between">
													<span class="text-[11px] font-medium">Item {idx + 1}</span>
													<button
														type="button"
														onclick={() =>
															patchSelectedSetting(
																'items',
																navItems.filter((_, i) => i !== idx)
															)}
														class="text-[11px] text-destructive hover:underline"
													>
														Hapus
													</button>
												</div>
												<Input
													placeholder="Label menu"
													value={item.label}
													oninput={(e) => {
														const next = navItems.map((m, i) =>
															i === idx ? { ...m, label: e.currentTarget.value } : m
														);
														patchSelectedSetting('items', next);
													}}
													class="h-8 text-xs"
												/>
												<Input
													placeholder="/halaman atau https://..."
													value={item.href}
													oninput={(e) => {
														const next = navItems.map((m, i) =>
															i === idx ? { ...m, href: e.currentTarget.value } : m
														);
														patchSelectedSetting('items', next);
													}}
													class="h-8 text-xs"
												/>
											</div>
										{/each}
										<Button
											type="button"
											variant="outline"
											size="xs"
											class="w-full"
											onclick={() =>
												patchSelectedSetting('items', [
													...navItems,
													{ label: 'Menu Baru', href: '/' }
												])}
										>
											<Plus class="size-3" /> Tambah Tautan
										</Button>
									</div>
								{/if}
							</div>
						{:else if selectedNode.type === 'theme_toggle'}
							<div class="space-y-3 text-xs">
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showLabel ?? false)}
										onchange={(e) => patchSelectedSetting('showLabel', e.currentTarget.checked)}
									/>
									Tampilkan label teks di samping ikon
								</label>
								{#if Boolean(selectedNode.settings.showLabel ?? false)}
									<div>
										<Label class="text-xs">Teks Label</Label>
										<Input
											placeholder="Tema"
											value={String(selectedNode.settings.labelText ?? 'Tema')}
											oninput={(e) => patchSelectedSetting('labelText', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								{/if}
							</div>
						{:else if selectedNode.type === 'account_menu'}
							<div class="space-y-3 text-xs">
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label Belum Login</Label>
										<Input
											placeholder="Masuk"
											value={String(selectedNode.settings.loginLabel ?? 'Masuk')}
											oninput={(e) => patchSelectedSetting('loginLabel', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Link Belum Login</Label>
										<Input
											placeholder="/login"
											value={String(selectedNode.settings.loginHref ?? '/login')}
											oninput={(e) => patchSelectedSetting('loginHref', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label Sudah Login</Label>
										<Input
											placeholder="Dashboard"
											value={String(selectedNode.settings.dashboardLabel ?? 'Dashboard')}
											oninput={(e) => patchSelectedSetting('dashboardLabel', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Link Sudah Login</Label>
										<Input
											placeholder="/admin"
											value={String(selectedNode.settings.dashboardHref ?? '/admin')}
											oninput={(e) => patchSelectedSetting('dashboardHref', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<Label class="text-xs">Gaya Tombol</Label>
									<select
										value={String(selectedNode.settings.variant ?? 'outline')}
										onchange={(e) => patchSelectedSetting('variant', e.currentTarget.value)}
										class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									>
										<option value="default">Solid (Utama)</option>
										<option value="outline">Outline</option>
										<option value="ghost">Minimal (Ghost)</option>
									</select>
								</div>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showIcon ?? true)}
										onchange={(e) => patchSelectedSetting('showIcon', e.currentTarget.checked)}
									/>
									Tampilkan ikon akun
								</label>
							</div>
						{:else if selectedNode.type === 'search_box'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Placeholder</Label>
									<Input
										placeholder="Cari artikel..."
										value={String(selectedNode.settings.placeholder ?? 'Cari artikel...')}
										oninput={(e) => patchSelectedSetting('placeholder', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Target Route</Label>
										<Input
											placeholder="/blog"
											value={String(selectedNode.settings.actionPath ?? '/blog')}
											oninput={(e) => patchSelectedSetting('actionPath', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Lebar Kotak</Label>
										<Input
											placeholder="180px"
											value={String(selectedNode.settings.width ?? '180px')}
											oninput={(e) => patchSelectedSetting('width', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'announcement_ticker'}
							{@const tickerItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{ text: string; href: string }>)
								: []}
							<div class="space-y-3 text-xs">
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Animasi Muncul</Label>
										<select
											value={String(selectedNode.settings.animation ?? 'slide-up')}
											onchange={(e) => patchSelectedSetting('animation', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="slide-up">Slide Vertikal</option>
											<option value="slide-left">Slide Horizontal</option>
											<option value="fade">Fade Halus</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Interval (ms)</Label>
										<Input
											type="number"
											min={1000}
											max={20000}
											step={500}
											value={String(selectedNode.settings.intervalMs ?? 3500)}
											oninput={(e) =>
												patchSelectedSetting('intervalMs', Number(e.currentTarget.value) || 3500)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="grid grid-cols-3 gap-2">
									<div>
										<Label class="text-xs">Ukuran Font</Label>
										<Input
											placeholder="12px"
											value={String(selectedNode.settings.fontSize ?? '12px')}
											oninput={(e) => patchSelectedSetting('fontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Warna Teks</Label>
										<div class="mt-1">
											<ColorPaletteField
												ariaLabel="Warna teks Rotating Text"
												placeholder="#f9fafb"
												value={String(selectedNode.settings.textColor ?? '')}
												onchange={(val) => patchSelectedSetting('textColor', val)}
											/>
										</div>
									</div>
									<div>
										<Label class="text-xs">Perataan</Label>
										<select
											value={String(selectedNode.settings.align ?? 'left')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>

								<div class="space-y-2 border-t border-border pt-2">
									<p class="text-[11px] font-semibold text-muted-foreground uppercase">
										Daftar Pesan ({tickerItems.length})
									</p>
									{#each tickerItems as item, idx (idx)}
										<div class="space-y-1.5 rounded-md border border-border bg-muted/20 p-2">
											<div class="flex items-center justify-between">
												<span class="text-[11px] font-medium">Pesan {idx + 1}</span>
												<button
													type="button"
													onclick={() =>
														patchSelectedSetting(
															'items',
															tickerItems.filter((_, i) => i !== idx)
														)}
													class="text-[11px] text-destructive hover:underline"
												>
													Hapus
												</button>
											</div>
											<Input
												placeholder="Teks pengumuman..."
												value={item.text}
												oninput={(e) => {
													const next = tickerItems.map((m, i) =>
														i === idx ? { ...m, text: e.currentTarget.value } : m
													);
													patchSelectedSetting('items', next);
												}}
												class="h-8 text-xs"
											/>
											<Input
												placeholder="Link opsional (/promo atau https://...)"
												value={item.href}
												oninput={(e) => {
													const next = tickerItems.map((m, i) =>
														i === idx ? { ...m, href: e.currentTarget.value } : m
													);
													patchSelectedSetting('items', next);
												}}
												class="h-8 text-xs"
											/>
										</div>
									{/each}
									<Button
										type="button"
										variant="outline"
										size="xs"
										class="w-full"
										onclick={() =>
											patchSelectedSetting('items', [
												...tickerItems,
												{ text: `Pesan promo ${tickerItems.length + 1}`, href: '' }
											])}
									>
										<Plus class="size-3" /> Tambah Pesan
									</Button>
								</div>
							</div>
						{:else if selectedNode.type === 'cart_button'}
							<div class="space-y-3 text-xs">
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showLabel ?? false)}
										onchange={(e) => patchSelectedSetting('showLabel', e.currentTarget.checked)}
									/>
									Tampilkan label teks
								</label>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label</Label>
										<Input
											placeholder="Keranjang"
											value={String(selectedNode.settings.label ?? 'Keranjang')}
											oninput={(e) => patchSelectedSetting('label', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Link Tujuan</Label>
										<Input
											placeholder="/cart"
											value={String(selectedNode.settings.href ?? '/cart')}
											oninput={(e) => patchSelectedSetting('href', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<Label class="text-xs">Gaya Tombol</Label>
									<select
										value={String(selectedNode.settings.variant ?? 'outline')}
										onchange={(e) => patchSelectedSetting('variant', e.currentTarget.value)}
										class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									>
										<option value="default">Solid</option>
										<option value="outline">Outline</option>
										<option value="ghost">Minimal (Ghost)</option>
									</select>
								</div>
							</div>
						{:else if selectedNode.type === 'price_table'}
							{@const features = Array.isArray(selectedNode.settings.features)
								? (selectedNode.settings.features as string[])
								: []}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Nama Paket</Label>
									<Input
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">Subjudul</Label>
									<Input
										value={String(selectedNode.settings.subtitle ?? '')}
										oninput={(e) => patchSelectedSetting('subtitle', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Harga</Label>
										<Input
											value={String(selectedNode.settings.price ?? '')}
											oninput={(e) => patchSelectedSetting('price', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Periode</Label>
										<Input
											placeholder="/bulan"
											value={String(selectedNode.settings.period ?? '')}
											oninput={(e) => patchSelectedSetting('period', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Badge</Label>
										<Input
											placeholder="Populer"
											value={String(selectedNode.settings.badge ?? '')}
											oninput={(e) => patchSelectedSetting('badge', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<label class="flex items-center gap-2 pt-6 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.featured ?? false)}
											onchange={(e) => patchSelectedSetting('featured', e.currentTarget.checked)}
										/>
										Sorot Paket
									</label>
								</div>
								<div>
									<Label class="text-xs">Daftar Fitur (1 per baris)</Label>
									<textarea
										rows={4}
										value={features.join('\n')}
										oninput={(e) =>
											patchSelectedSetting(
												'features',
												e.currentTarget.value
													.split('\n')
													.map((s) => s.trim())
													.filter(Boolean)
											)}
										class="mt-1 w-full rounded-md border border-input bg-background px-2.5 py-2 text-xs text-foreground"
									></textarea>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label Tombol</Label>
										<Input
											value={String(selectedNode.settings.ctaLabel ?? '')}
											oninput={(e) => patchSelectedSetting('ctaLabel', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">URL Tujuan</Label>
										<Input
											value={String(selectedNode.settings.ctaHref ?? '')}
											oninput={(e) => patchSelectedSetting('ctaHref', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'countdown'}
							<div class="space-y-3 text-xs">
								<div>
									<div class="flex items-center justify-between">
										<Label class="text-xs">Judul Hitung Mundur (opsional)</Label>
										{#if String(selectedNode.settings.title ?? '')}
											<button
												type="button"
												onclick={() => patchSelectedSetting('title', '')}
												class="text-[11px] text-muted-foreground hover:text-destructive"
											>
												Kosongkan
											</button>
										{/if}
									</div>
									<Input
										placeholder="Kosongkan jika pakai Heading terpisah"
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-[11px]">Warna Judul</Label>
										<ColorPaletteField
											ariaLabel="Warna judul countdown"
											placeholder="Ikuti tema"
											value={String(selectedNode.settings.titleColor ?? '')}
											onchange={(val) => patchSelectedSetting('titleColor', val)}
										/>
									</div>
									<div>
										<Label class="text-[11px]">Ketebalan Judul</Label>
										<select
											value={String(selectedNode.settings.titleWeight ?? '600')}
											onchange={(e) => patchSelectedSetting('titleWeight', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="400">Normal (400)</option>
											<option value="600">Semi Bold (600)</option>
											<option value="700">Bold (700)</option>
											<option value="800">Extra Bold (800)</option>
										</select>
									</div>
								</div>
								<div>
									<Label class="text-xs">Tanggal & Waktu Target</Label>
									<input
										type="datetime-local"
										value={String(selectedNode.settings.targetDate ?? '2027-01-01T00:00').slice(0, 16)}
										onchange={(e) => patchSelectedSetting('targetDate', e.currentTarget.value)}
										class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									/>
								</div>
								<div>
									<Label class="text-xs">Teks Setelah Berakhir</Label>
									<Input
										value={String(selectedNode.settings.expiredText ?? '')}
										oninput={(e) => patchSelectedSetting('expiredText', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-3 gap-2">
									<div>
										<Label class="text-xs">Tampilan</Label>
										<select
											value={String(selectedNode.settings.styleVariant ?? 'clock')}
											onchange={(e) => patchSelectedSetting('styleVariant', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="clock">Clock Box</option>
											<option value="text">Teks Ringkas</option>
											<option value="inline">Inline Jam</option>
											<option value="cards">Kartu Standar</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Warna</Label>
										<select
											value={String(selectedNode.settings.colorScheme ?? 'dark')}
											onchange={(e) => patchSelectedSetting('colorScheme', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="primary">Primary</option>
											<option value="dark">Dark</option>
											<option value="light">Light</option>
											<option value="transparent">Transparan</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Ukuran</Label>
										<select
											value={String(selectedNode.settings.size ?? 'md')}
											onchange={(e) => patchSelectedSetting('size', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="sm">Kecil</option>
											<option value="md">Sedang</option>
											<option value="lg">Besar</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Posisi Jam & Judul</Label>
										<select
											value={String(selectedNode.settings.align ?? 'center')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Font Angka</Label>
										<select
											value={String(selectedNode.settings.fontFamily ?? 'mono')}
											onchange={(e) => patchSelectedSetting('fontFamily', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="mono">Monospace</option>
											<option value="sans">Sans-serif</option>
											<option value="serif">Serif</option>
											<option value="inherit">Ikuti Tema</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-3 gap-2">
									<div>
										<Label class="text-[11px]">Ukuran Angka</Label>
										<Input
											placeholder="36px / 2rem"
											value={String(selectedNode.settings.numberFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('numberFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-[11px]">Ukuran Label</Label>
										<Input
											placeholder="10px"
											value={String(selectedNode.settings.labelFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('labelFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-[11px]">Ukuran Judul</Label>
										<Input
											placeholder="14px"
											value={String(selectedNode.settings.titleFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('titleFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.showDays ?? true)}
											onchange={(e) => patchSelectedSetting('showDays', e.currentTarget.checked)}
										/>
										Tampilkan Hari
									</label>
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.showSeconds ?? true)}
											onchange={(e) => patchSelectedSetting('showSeconds', e.currentTarget.checked)}
										/>
										Tampilkan Detik
									</label>
								</div>
							</div>
						{:else if selectedNode.type === 'contact_form'}
							{@const actionMode = String(selectedNode.settings.actionMode ?? 'database')}
							{@const fields =
								Array.isArray(selectedNode.settings.fields) && selectedNode.settings.fields.length > 0
									? (selectedNode.settings.fields as FormFieldConfig[])
									: DEFAULT_FORM_FIELDS}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Judul Form</Label>
									<Input
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">Deskripsi</Label>
									<textarea
										rows={2}
										value={String(selectedNode.settings.description ?? '')}
										oninput={(e) => patchSelectedSetting('description', e.currentTarget.value)}
										class="mt-1 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
									></textarea>
								</div>

								<!-- Daftar Field Dinamis -->
								<div class="space-y-2 border-t border-border pt-3">
									<div class="flex items-center justify-between">
										<p class="font-semibold text-foreground">Daftar Field ({fields.length})</p>
										<Button
											type="button"
											size="xs"
											variant="outline"
											onclick={() => {
												const next = [
													...fields,
													{
														id: `field_${Date.now().toString(36)}`,
														label: `Pertanyaan ${fields.length + 1}`,
														type: 'text' as const,
														placeholder: '',
														required: false,
														width: 'full' as const,
														options: ''
													}
												];
												patchSelectedSetting('fields', next);
											}}
										>
											<Plus class="size-3" aria-hidden="true" />
											Tambah Field
										</Button>
									</div>

									<div class="space-y-2">
										{#each fields as f, fIdx (f.id)}
											<div class="space-y-2 rounded-lg border border-border bg-muted/20 p-2.5">
												<div class="flex items-center justify-between gap-1">
													<span class="font-medium text-foreground">#{fIdx + 1} · {f.label}</span>
													<div class="flex items-center gap-0.5">
														<button
															type="button"
															disabled={fIdx === 0}
															onclick={() => {
																const copy = [...fields];
																const [item] = copy.splice(fIdx, 1);
																copy.splice(fIdx - 1, 0, item);
																patchSelectedSetting('fields', copy);
															}}
															class="rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted disabled:opacity-30"
															title="Naik"
														>
															↑
														</button>
														<button
															type="button"
															disabled={fIdx === fields.length - 1}
															onclick={() => {
																const copy = [...fields];
																const [item] = copy.splice(fIdx, 1);
																copy.splice(fIdx + 1, 0, item);
																patchSelectedSetting('fields', copy);
															}}
															class="rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted disabled:opacity-30"
															title="Turun"
														>
															↓
														</button>
														<button
															type="button"
															disabled={fields.length <= 1}
															onclick={() => {
																patchSelectedSetting(
																	'fields',
																	fields.filter((_, idx) => idx !== fIdx)
																);
															}}
															class="rounded px-1.5 py-0.5 text-[10px] text-destructive hover:bg-destructive/10 disabled:opacity-30"
															title="Hapus field"
														>
															✕
														</button>
													</div>
												</div>

												<div class="grid grid-cols-2 gap-1.5">
													<Input
														aria-label="Label field"
														placeholder="Label"
														value={f.label}
														oninput={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx ? { ...it, label: e.currentTarget.value } : it
															);
															patchSelectedSetting('fields', next);
														}}
														class="h-7 text-[11px]"
													/>
													<select
														aria-label="Tipe field"
														value={f.type}
														onchange={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx
																	? { ...it, type: e.currentTarget.value as FormFieldConfig['type'] }
																	: it
															);
															patchSelectedSetting('fields', next);
														}}
														class="h-7 rounded-md border border-input bg-background px-1.5 text-[11px] text-foreground"
													>
														{#each FORM_FIELD_TYPES as tOpt (tOpt)}
															<option value={tOpt}>{FORM_FIELD_TYPE_LABELS[tOpt]}</option>
														{/each}
													</select>
												</div>

												<div class="grid grid-cols-2 gap-1.5">
													<Input
														aria-label="Placeholder"
														placeholder="Placeholder"
														value={f.placeholder ?? ''}
														oninput={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx ? { ...it, placeholder: e.currentTarget.value } : it
															);
															patchSelectedSetting('fields', next);
														}}
														class="h-7 text-[11px]"
													/>
													<select
														aria-label="Lebar kolom"
														value={f.width ?? 'full'}
														onchange={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx
																	? { ...it, width: e.currentTarget.value as 'full' | 'half' }
																	: it
															);
															patchSelectedSetting('fields', next);
														}}
														class="h-7 rounded-md border border-input bg-background px-1.5 text-[11px] text-foreground"
													>
														<option value="full">Lebar Penuh (100%)</option>
														<option value="half">Setengah (50%)</option>
													</select>
												</div>

												{#if f.type === 'select'}
													<Input
														aria-label="Opsi dropdown"
														placeholder="Opsi dipisah koma (mis: Konsultasi, Order, Lainnya)"
														value={f.options ?? ''}
														oninput={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx ? { ...it, options: e.currentTarget.value } : it
															);
															patchSelectedSetting('fields', next);
														}}
														class="h-7 text-[11px]"
													/>
												{/if}

												<label class="flex items-center gap-1.5 text-[11px] text-foreground">
													<input
														type="checkbox"
														checked={Boolean(f.required)}
														onchange={(e) => {
															const next = fields.map((it, idx) =>
																idx === fIdx ? { ...it, required: e.currentTarget.checked } : it
															);
															patchSelectedSetting('fields', next);
														}}
													/>
													Wajib diisi
												</label>
											</div>
										{/each}
									</div>
								</div>

								<div class="space-y-2 border-t border-border pt-3">
									<Label class="text-xs">Tujuan Pengiriman</Label>
									<select
										value={actionMode}
										onchange={(e) => patchSelectedSetting('actionMode', e.currentTarget.value)}
										class="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									>
										<option value="database">Simpan ke Database (/admin/forms)</option>
										<option value="whatsapp">Kirim ke WhatsApp</option>
										<option value="mailto">Buka Email (mailto)</option>
										<option value="custom">Webhook / Endpoint POST JSON</option>
									</select>

									{#if actionMode === 'whatsapp'}
										<div>
											<Label class="text-xs">Nomor WhatsApp (62...)</Label>
											<Input
												value={String(selectedNode.settings.whatsappNumber ?? '')}
												oninput={(e) => patchSelectedSetting('whatsappNumber', e.currentTarget.value)}
												class="mt-1 h-8 text-xs"
											/>
										</div>
									{:else if actionMode === 'mailto'}
										<div>
											<Label class="text-xs">Email Tujuan</Label>
											<Input
												value={String(selectedNode.settings.emailTarget ?? '')}
												oninput={(e) => patchSelectedSetting('emailTarget', e.currentTarget.value)}
												class="mt-1 h-8 text-xs"
											/>
										</div>
									{:else if actionMode === 'custom'}
										<div>
											<Label class="text-xs">URL Endpoint POST</Label>
											<Input
												placeholder="https://..."
												value={String(selectedNode.settings.customEndpoint ?? '')}
												oninput={(e) => patchSelectedSetting('customEndpoint', e.currentTarget.value)}
												class="mt-1 h-8 text-xs"
											/>
										</div>
									{/if}

									{#if actionMode !== 'database'}
										<label class="flex items-center gap-2 text-foreground">
											<input
												type="checkbox"
												checked={Boolean(selectedNode.settings.saveToDatabase ?? true)}
												onchange={(e) => patchSelectedSetting('saveToDatabase', e.currentTarget.checked)}
											/>
											Simpan salinan ke Database
										</label>
									{/if}

									<div class="grid grid-cols-2 gap-2">
										<label class="flex items-center gap-2 text-foreground">
											<input
												type="checkbox"
												checked={Boolean(selectedNode.settings.notifyEmail ?? true)}
												onchange={(e) => patchSelectedSetting('notifyEmail', e.currentTarget.checked)}
											/>
											Notif Email
										</label>
										<label class="flex items-center gap-2 text-foreground">
											<input
												type="checkbox"
												checked={Boolean(selectedNode.settings.notifyTelegram ?? true)}
												onchange={(e) => patchSelectedSetting('notifyTelegram', e.currentTarget.checked)}
											/>
											Notif Telegram
										</label>
									</div>
								</div>

								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label Tombol</Label>
										<Input
											value={String(selectedNode.settings.submitLabel ?? 'Kirim Pesan')}
											oninput={(e) => patchSelectedSetting('submitLabel', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Pesan Sukses</Label>
										<Input
											value={String(selectedNode.settings.successMessage ?? '')}
											oninput={(e) => patchSelectedSetting('successMessage', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'team_member'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Foto Anggota</Label>
									<div class="mt-1 flex gap-1.5">
										<Input
											placeholder="URL foto"
											value={String(selectedNode.settings.imageUrl ?? '')}
											oninput={(e) => patchSelectedSetting('imageUrl', e.currentTarget.value)}
											class="h-8 flex-1 text-xs"
										/>
										<Button size="sm" variant="outline" onclick={() => openMediaFor('team_member')}>
											Pilih
										</Button>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Nama</Label>
										<Input
											value={String(selectedNode.settings.name ?? '')}
											oninput={(e) => patchSelectedSetting('name', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Jabatan / Role</Label>
										<Input
											value={String(selectedNode.settings.role ?? '')}
											oninput={(e) => patchSelectedSetting('role', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<Label class="text-xs">Bio Singkat</Label>
									<textarea
										rows={3}
										value={String(selectedNode.settings.bio ?? '')}
										oninput={(e) => patchSelectedSetting('bio', e.currentTarget.value)}
										class="mt-1 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
									></textarea>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Email</Label>
										<Input
											value={String(selectedNode.settings.email ?? '')}
											oninput={(e) => patchSelectedSetting('email', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Gaya Kartu</Label>
										<select
											value={String(selectedNode.settings.layout ?? 'card')}
											onchange={(e) => patchSelectedSetting('layout', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="card">Card Border</option>
											<option value="minimal">Minimal</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">LinkedIn URL</Label>
										<Input
											value={String(selectedNode.settings.linkedinUrl ?? '')}
											oninput={(e) => patchSelectedSetting('linkedinUrl', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Instagram URL</Label>
										<Input
											value={String(selectedNode.settings.instagramUrl ?? '')}
											oninput={(e) => patchSelectedSetting('instagramUrl', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'message_box'}
							<div class="space-y-3 text-xs">
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Gaya / Varian</Label>
										<select
											value={String(selectedNode.settings.variant ?? 'cta_dark')}
											onchange={(e) => patchSelectedSetting('variant', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="cta_dark">CTA Bar Gelap</option>
											<option value="cta_light">CTA Bar Terang</option>
											<option value="cta_image">CTA Gambar Latar</option>
											<option value="info">Alert Info</option>
											<option value="success">Alert Sukses</option>
											<option value="warning">Alert Peringatan</option>
											<option value="danger">Alert Bahaya</option>
										</select>
									</div>
									<label class="flex items-center gap-2 pt-6 text-foreground">
										<input
											type="checkbox"
											checked={Boolean(selectedNode.settings.dismissible ?? false)}
											onchange={(e) => patchSelectedSetting('dismissible', e.currentTarget.checked)}
										/>
										Bisa ditutup
									</label>
								</div>
								{#if String(selectedNode.settings.variant ?? 'cta_dark') === 'cta_image'}
									<div>
										<Label class="text-xs">Gambar Latar</Label>
										<div class="mt-1 flex gap-1.5">
											<Input
												placeholder="URL gambar latar"
												value={String(selectedNode.settings.backgroundImage ?? '')}
												oninput={(e) => patchSelectedSetting('backgroundImage', e.currentTarget.value)}
												class="h-8 flex-1 text-xs"
											/>
											<Button size="sm" variant="outline" onclick={() => openMediaFor('message_box')}>
												Pilih
											</Button>
										</div>
									</div>
								{/if}
								<div>
									<Label class="text-xs">Judul (opsional)</Label>
									<Input
										value={String(selectedNode.settings.title ?? '')}
										oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">Isi Pesan / CTA</Label>
									<textarea
										rows={3}
										value={String(selectedNode.settings.message ?? '')}
										oninput={(e) => patchSelectedSetting('message', e.currentTarget.value)}
										class="mt-1 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
									></textarea>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Label Tombol (opsional)</Label>
										<Input
											value={String(selectedNode.settings.ctaLabel ?? '')}
											oninput={(e) => patchSelectedSetting('ctaLabel', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">URL Tombol</Label>
										<Input
											value={String(selectedNode.settings.ctaHref ?? '')}
											oninput={(e) => patchSelectedSetting('ctaHref', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'social_icons'}
							{@const socialItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{ platform: string; url: string; label: string }>)
								: []}
							<div class="space-y-3 text-xs">
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Mode</Label>
										<select
											value={String(selectedNode.settings.mode ?? 'follow')}
											onchange={(e) => patchSelectedSetting('mode', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="follow">Follow Akun</option>
											<option value="share">Share Halaman</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Perataan</Label>
										<select
											value={String(selectedNode.settings.align ?? 'left')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Bentuk Ikon</Label>
										<select
											value={String(selectedNode.settings.styleVariant ?? 'circle')}
											onchange={(e) => patchSelectedSetting('styleVariant', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="circle">Bulat</option>
											<option value="rounded">Kotak Rounded</option>
											<option value="ghost">Minimal</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Ukuran</Label>
										<select
											value={String(selectedNode.settings.size ?? 'md')}
											onchange={(e) => patchSelectedSetting('size', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="sm">Kecil</option>
											<option value="md">Sedang</option>
											<option value="lg">Besar</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Posisi Jam & Judul</Label>
										<select
											value={String(selectedNode.settings.align ?? 'center')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Font Angka</Label>
										<select
											value={String(selectedNode.settings.fontFamily ?? 'mono')}
											onchange={(e) => patchSelectedSetting('fontFamily', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="mono">Monospace</option>
											<option value="sans">Sans-serif</option>
											<option value="serif">Serif</option>
											<option value="inherit">Ikuti Tema</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-3 gap-2">
									<div>
										<Label class="text-[11px]">Ukuran Angka</Label>
										<Input
											placeholder="36px / 2rem"
											value={String(selectedNode.settings.numberFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('numberFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-[11px]">Ukuran Label</Label>
										<Input
											placeholder="10px"
											value={String(selectedNode.settings.labelFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('labelFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-[11px]">Ukuran Judul</Label>
										<Input
											placeholder="14px"
											value={String(selectedNode.settings.titleFontSize ?? '')}
											oninput={(e) => patchSelectedSetting('titleFontSize', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="space-y-2">
									{#each socialItems as item, idx (idx)}
										<div class="space-y-1.5 rounded-md border border-border p-2">
											<div class="flex items-center gap-1.5">
												<select
													value={item.platform}
													onchange={(e) =>
														patchSelectedSetting(
															'items',
															socialItems.map((it, i) =>
																i === idx ? { ...it, platform: e.currentTarget.value } : it
															)
														)}
													class="h-7 flex-1 rounded border border-input bg-background px-1.5 text-xs text-foreground"
												>
													<option value="instagram">Instagram</option>
													<option value="facebook">Facebook</option>
													<option value="whatsapp">WhatsApp</option>
													<option value="youtube">YouTube</option>
													<option value="linkedin">LinkedIn</option>
													<option value="twitter">X / Twitter</option>
													<option value="website">Website</option>
												</select>
												<Button
													size="sm"
													variant="ghost"
													onclick={() =>
														patchSelectedSetting(
															'items',
															socialItems.filter((_, i) => i !== idx)
														)}
												>
													Hapus
												</Button>
											</div>
											{#if String(selectedNode.settings.mode ?? 'follow') === 'follow'}
												<Input
													placeholder="https://..."
													value={item.url}
													oninput={(e) =>
														patchSelectedSetting(
															'items',
															socialItems.map((it, i) =>
																i === idx ? { ...it, url: e.currentTarget.value } : it
															)
														)}
													class="h-7 text-xs"
												/>
											{/if}
										</div>
									{/each}
									<Button
										size="sm"
										variant="outline"
										class="w-full"
										onclick={() =>
											patchSelectedSetting('items', [
												...socialItems,
												{ platform: 'instagram', url: 'https://instagram.com', label: 'Instagram' }
											])}
									>
										<Plus class="size-3" /> Tambah Ikon
									</Button>
								</div>
							</div>
						{:else if selectedNode.type === 'map'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Alamat / Nama Tempat / Koordinat</Label>
									<Input
										placeholder="Monas, Jakarta atau -6.175392,106.827153"
										value={String(selectedNode.settings.query ?? '')}
										oninput={(e) => patchSelectedSetting('query', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Zoom (1-20)</Label>
										<Input
											type="number"
											min={1}
											max={20}
											value={String(selectedNode.settings.zoom ?? 14)}
											oninput={(e) => patchSelectedSetting('zoom', Number(e.currentTarget.value || 14))}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Tinggi Peta</Label>
										<Input
											placeholder="320px"
											value={String(selectedNode.settings.height ?? '320px')}
											oninput={(e) => patchSelectedSetting('height', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div>
									<Label class="text-xs">Keterangan Lokasi (opsional)</Label>
									<Input
										value={String(selectedNode.settings.caption ?? '')}
										oninput={(e) => patchSelectedSetting('caption', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'banner_grid'}
							{@const bannerItems = Array.isArray(selectedNode.settings.items)
								? (selectedNode.settings.items as Array<{
										title: string;
										subtitle: string;
										badge: string;
										imageUrl: string;
										ctaLabel: string;
										href: string;
										colSpan?: number;
										rowSpan?: number;
										textPosition?: string;
										overlay?: string;
									}>)
								: []}
							<div class="space-y-3 text-xs">
								<div class="space-y-1.5 rounded-md border border-border bg-muted/20 p-2">
									<span class="block text-[11px] font-semibold text-muted-foreground">Template Layout Cepat</span>
									<div class="grid grid-cols-2 gap-1.5">
										<button
											type="button"
											onclick={() => {
												patchSelectedSetting('columns', 3);
												patchSelectedSetting(
													'items',
													bannerItems.map((it, i) => ({
														...it,
														colSpan: 1,
														rowSpan: i < 2 ? 2 : 1
													}))
												);
											}}
											class="rounded border border-border bg-background px-2 py-1 text-left text-[11px] hover:border-primary"
										>
											Mosaic 3 Kolom
										</button>
										<button
											type="button"
											onclick={() => {
												patchSelectedSetting('columns', 3);
												patchSelectedSetting(
													'items',
													bannerItems.map((it, i) => ({
														...it,
														colSpan: i === 0 ? 2 : 1,
														rowSpan: i === 0 ? 2 : 1
													}))
												);
											}}
											class="rounded border border-border bg-background px-2 py-1 text-left text-[11px] hover:border-primary"
										>
											Bento Utama Kiri
										</button>
										<button
											type="button"
											onclick={() => {
												patchSelectedSetting('columns', 3);
												patchSelectedSetting(
													'items',
													bannerItems.map((it, i) => ({
														...it,
														colSpan: i === 0 || i === 3 ? 2 : 1,
														rowSpan: 1
													}))
												);
											}}
											class="rounded border border-border bg-background px-2 py-1 text-left text-[11px] hover:border-primary"
										>
											Portfolio Zigzag
										</button>
										<button
											type="button"
											onclick={() => {
												patchSelectedSetting('columns', 3);
												patchSelectedSetting(
													'items',
													bannerItems.map((it) => ({
														...it,
														colSpan: 1,
														rowSpan: 1
													}))
												);
											}}
											class="rounded border border-border bg-background px-2 py-1 text-left text-[11px] hover:border-primary"
										>
											Grid Sejajar
										</button>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Total Kolom</Label>
										<select
											value={String(selectedNode.settings.columns ?? 3)}
											onchange={(e) => patchSelectedSetting('columns', Number(e.currentTarget.value))}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="2">2 Kolom</option>
											<option value="3">3 Kolom</option>
											<option value="4">4 Kolom</option>
											<option value="6">6 Kolom</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Sudut Kartu</Label>
										<select
											value={String(selectedNode.settings.rounded ?? 'lg')}
											onchange={(e) => patchSelectedSetting('rounded', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="none">Tajam (0px)</option>
											<option value="sm">Sedang</option>
											<option value="lg">Bulat Besar</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Jarak Grid</Label>
										<Input
											placeholder="0px / 0.75rem"
											value={String(selectedNode.settings.gap ?? '0.75rem')}
											oninput={(e) => patchSelectedSetting('gap', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Tinggi 1 Baris</Label>
										<Input
											placeholder="210px"
											value={String(selectedNode.settings.cardHeight ?? '210px')}
											oninput={(e) => patchSelectedSetting('cardHeight', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
								</div>
								<div class="space-y-2">
									{#each bannerItems as item, idx (idx)}
										<div
											id="banner-item-{idx}"
											class="space-y-1.5 rounded-md border p-2 transition-colors {focusedBannerItemIndex === idx
												? 'border-primary bg-primary/5 ring-2 ring-primary/30'
												: 'border-border'}"
										>
											<div class="flex items-center justify-between">
												<button
													type="button"
													onclick={() => (focusedBannerItemIndex = idx)}
													class="font-semibold text-left hover:text-primary"
												>
													Banner {idx + 1}
												</button>
												<Button
													size="sm"
													variant="ghost"
													onclick={() =>
														patchSelectedSetting(
															'items',
															bannerItems.filter((_, i) => i !== idx)
														)}
												>
													Hapus
												</Button>
											</div>
											<div class="grid grid-cols-2 gap-1.5">
												<div>
													<Label class="text-[11px]">Lebar (Col Span)</Label>
													<select
														value={String(item.colSpan ?? 1)}
														onchange={(e) =>
															patchSelectedSetting(
																'items',
																bannerItems.map((it, i) =>
																	i === idx ? { ...it, colSpan: Number(e.currentTarget.value) } : it
																)
															)}
														class="h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground"
													>
														<option value="1">1 Kolom</option>
														<option value="2">2 Kolom</option>
														<option value="3">3 Kolom</option>
														<option value="4">4 Kolom</option>
													</select>
												</div>
												<div>
													<Label class="text-[11px]">Tinggi (Row Span)</Label>
													<select
														value={String(item.rowSpan ?? 1)}
														onchange={(e) =>
															patchSelectedSetting(
																'items',
																bannerItems.map((it, i) =>
																	i === idx ? { ...it, rowSpan: Number(e.currentTarget.value) } : it
																)
															)}
														class="h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground"
													>
														<option value="1">1 Baris</option>
														<option value="2">2 Baris</option>
														<option value="3">3 Baris</option>
													</select>
												</div>
											</div>
											<div class="grid grid-cols-2 gap-1.5">
												<div>
													<Label class="text-[11px]">Posisi Teks</Label>
													<select
														value={String(item.textPosition ?? 'bottom-left')}
														onchange={(e) =>
															patchSelectedSetting(
																'items',
																bannerItems.map((it, i) =>
																	i === idx ? { ...it, textPosition: e.currentTarget.value } : it
																)
															)}
														class="h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground"
													>
														<option value="top-left">Kiri Atas</option>
														<option value="top-center">Tengah Atas</option>
														<option value="center">Tengah</option>
														<option value="bottom-left">Kiri Bawah</option>
														<option value="bottom-center">Tengah Bawah</option>
														<option value="bottom-right">Kanan Bawah</option>
													</select>
												</div>
												<div>
													<Label class="text-[11px]">Overlay Latar</Label>
													<select
														value={String(item.overlay ?? 'dark')}
														onchange={(e) =>
															patchSelectedSetting(
																'items',
																bannerItems.map((it, i) =>
																	i === idx ? { ...it, overlay: e.currentTarget.value } : it
																)
															)}
														class="h-7 w-full rounded border border-input bg-background px-1.5 text-xs text-foreground"
													>
														<option value="dark">Gelap (Teks Putih)</option>
														<option value="light">Terang (Teks Gelap)</option>
														<option value="none">Tanpa Overlay</option>
													</select>
												</div>
											</div>
											<div class="flex gap-1.5">
												<Input
													placeholder="URL gambar"
													value={item.imageUrl}
													oninput={(e) =>
														patchSelectedSetting(
															'items',
															bannerItems.map((it, i) =>
																i === idx ? { ...it, imageUrl: e.currentTarget.value } : it
															)
														)}
													class="h-7 flex-1 text-xs"
												/>
												<Button size="sm" variant="outline" onclick={() => openMediaFor('banner_grid', idx)}>
													Pilih
												</Button>
											</div>
											<Input
												placeholder="Judul banner"
												value={item.title}
												oninput={(e) =>
													patchSelectedSetting(
														'items',
														bannerItems.map((it, i) =>
															i === idx ? { ...it, title: e.currentTarget.value } : it
														)
													)}
												class="h-7 text-xs"
											/>
											<Input
												placeholder="Subjudul"
												value={item.subtitle}
												oninput={(e) =>
													patchSelectedSetting(
														'items',
														bannerItems.map((it, i) =>
															i === idx ? { ...it, subtitle: e.currentTarget.value } : it
														)
													)}
												class="h-7 text-xs"
											/>
											<div class="grid grid-cols-3 gap-1">
												<Input
													placeholder="Badge"
													value={item.badge}
													oninput={(e) =>
														patchSelectedSetting(
															'items',
															bannerItems.map((it, i) =>
																i === idx ? { ...it, badge: e.currentTarget.value } : it
															)
														)}
													class="h-7 text-xs"
												/>
												<Input
													placeholder="Tombol"
													value={item.ctaLabel}
													oninput={(e) =>
														patchSelectedSetting(
															'items',
															bannerItems.map((it, i) =>
																i === idx ? { ...it, ctaLabel: e.currentTarget.value } : it
															)
														)}
													class="h-7 text-xs"
												/>
												<Input
													placeholder="URL"
													value={item.href}
													oninput={(e) =>
														patchSelectedSetting(
															'items',
															bannerItems.map((it, i) =>
																i === idx ? { ...it, href: e.currentTarget.value } : it
															)
														)}
													class="h-7 text-xs"
												/>
											</div>
										</div>
									{/each}
									<Button
										size="sm"
										variant="outline"
										class="w-full"
										onclick={() =>
											patchSelectedSetting('items', [
												...bannerItems,
												{
													title: `Banner ${bannerItems.length + 1}`,
													subtitle: 'Deskripsi singkat banner',
													badge: 'Promo',
													imageUrl: '',
													ctaLabel: 'Lihat',
													href: '#',
													colSpan: 1,
													rowSpan: 1,
													textPosition: 'bottom-left',
													overlay: 'dark'
												}
											])}
									>
										<Plus class="size-3" /> Tambah Banner
									</Button>
								</div>
							</div>
						{:else if selectedNode.type === 'lightbox'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Gambar Thumbnail</Label>
									<div class="mt-1 flex gap-1.5">
										<Input
											placeholder="URL gambar"
											value={String(selectedNode.settings.thumbnailUrl ?? '')}
											oninput={(e) => patchSelectedSetting('thumbnailUrl', e.currentTarget.value)}
											class="h-8 flex-1 text-xs"
										/>
										<Button size="sm" variant="outline" onclick={() => openMediaFor('lightbox')}>
											Pilih
										</Button>
									</div>
								</div>
								<div>
									<Label class="text-xs">URL Gambar Penuh (opsional)</Label>
									<Input
										placeholder="Kosongkan jika sama dengan thumbnail"
										value={String(selectedNode.settings.fullImageUrl ?? '')}
										oninput={(e) => patchSelectedSetting('fullImageUrl', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Judul Overlay</Label>
										<Input
											value={String(selectedNode.settings.title ?? '')}
											oninput={(e) => patchSelectedSetting('title', e.currentTarget.value)}
											class="mt-1 h-8 text-xs"
										/>
									</div>
									<div>
										<Label class="text-xs">Rasio Aspek</Label>
										<select
											value={String(selectedNode.settings.aspectRatio ?? '16/9')}
											onchange={(e) => patchSelectedSetting('aspectRatio', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="16/9">16:9</option>
											<option value="4/3">4:3</option>
											<option value="1/1">1:1</option>
											<option value="auto">Otomatis</option>
										</select>
									</div>
								</div>
								<div>
									<Label class="text-xs">Caption Popup</Label>
									<Input
										value={String(selectedNode.settings.caption ?? '')}
										oninput={(e) => patchSelectedSetting('caption', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
							</div>
						{:else if selectedNode.type === 'video_button'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Label Tombol</Label>
									<Input
										value={String(selectedNode.settings.label ?? 'Tonton Video')}
										oninput={(e) => patchSelectedSetting('label', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">URL Video (YouTube / Vimeo / MP4)</Label>
									<Input
										placeholder="https://www.youtube.com/watch?v=..."
										value={String(selectedNode.settings.videoUrl ?? '')}
										oninput={(e) => patchSelectedSetting('videoUrl', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-3 gap-2">
									<div>
										<Label class="text-xs">Gaya</Label>
										<select
											value={String(selectedNode.settings.buttonStyle ?? 'solid')}
											onchange={(e) => patchSelectedSetting('buttonStyle', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="solid">Solid</option>
											<option value="outline">Outline</option>
											<option value="pulse">Pulse</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Ukuran</Label>
										<select
											value={String(selectedNode.settings.size ?? 'md')}
											onchange={(e) => patchSelectedSetting('size', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="sm">Kecil</option>
											<option value="md">Sedang</option>
											<option value="lg">Besar</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Perataan</Label>
										<select
											value={String(selectedNode.settings.align ?? 'center')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
							</div>
						{:else if selectedNode.type === 'scroll_to'}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Label Tombol</Label>
									<Input
										value={String(selectedNode.settings.label ?? 'Gulir ke Bawah')}
										oninput={(e) => patchSelectedSetting('label', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div>
									<Label class="text-xs">ID Section Tujuan (tanpa #)</Label>
									<Input
										placeholder="layanan"
										value={String(selectedNode.settings.targetId ?? 'layanan')}
										oninput={(e) => patchSelectedSetting('targetId', e.currentTarget.value)}
										class="mt-1 h-8 text-xs"
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div>
										<Label class="text-xs">Gaya</Label>
										<select
											value={String(selectedNode.settings.variant ?? 'pill')}
											onchange={(e) => patchSelectedSetting('variant', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="pill">Pill</option>
											<option value="outline">Outline</option>
											<option value="ghost">Minimal</option>
										</select>
									</div>
									<div>
										<Label class="text-xs">Perataan</Label>
										<select
											value={String(selectedNode.settings.align ?? 'center')}
											onchange={(e) => patchSelectedSetting('align', e.currentTarget.value)}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
										>
											<option value="left">Kiri</option>
											<option value="center">Tengah</option>
											<option value="right">Kanan</option>
										</select>
									</div>
								</div>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.settings.showArrow ?? true)}
										onchange={(e) => patchSelectedSetting('showArrow', e.currentTarget.checked)}
									/>
									Tampilkan ikon panah bawah
								</label>
							</div>
						{:else if selectedNode.type === 'hotspot'}
							{@const spots = Array.isArray(selectedNode.settings.spots)
								? (selectedNode.settings.spots as Array<{
										x: number;
										y: number;
										title: string;
										description: string;
										price?: string;
										href?: string;
										ctaLabel?: string;
									}>)
								: []}
							<div class="space-y-3 text-xs">
								<div>
									<Label class="text-xs">Gambar Latar Hotspot</Label>
									<div class="mt-1 flex gap-1.5">
										<Input
											placeholder="URL gambar"
											value={String(selectedNode.settings.imageUrl ?? '')}
											oninput={(e) => patchSelectedSetting('imageUrl', e.currentTarget.value)}
											class="h-8 flex-1 text-xs"
										/>
										<Button size="sm" variant="outline" onclick={() => openMediaFor('hotspot')}>
											Pilih
										</Button>
									</div>
								</div>
								<div>
									<Label class="text-xs">Rasio Aspek</Label>
									<select
										value={String(selectedNode.settings.aspectRatio ?? '16/9')}
										onchange={(e) => patchSelectedSetting('aspectRatio', e.currentTarget.value)}
										class="mt-1 flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
									>
										<option value="16/9">16:9</option>
										<option value="4/3">4:3</option>
										<option value="1/1">1:1</option>
										<option value="auto">Otomatis</option>
									</select>
								</div>
								<div class="space-y-2">
									{#each spots as spot, idx (idx)}
										<div class="space-y-1.5 rounded-md border border-border p-2">
											<div class="flex items-center justify-between">
												<span class="font-semibold">Titik #{idx + 1}</span>
												<Button
													size="sm"
													variant="ghost"
													onclick={() =>
														patchSelectedSetting(
															'spots',
															spots.filter((_, i) => i !== idx)
														)}
												>
													Hapus
												</Button>
											</div>
											<div class="grid grid-cols-2 gap-1.5">
												<div>
													<Label class="text-[11px]">Posisi X (%)</Label>
													<Input
														type="number"
														min={0}
														max={100}
														value={String(spot.x ?? 50)}
														oninput={(e) =>
															patchSelectedSetting(
																'spots',
																spots.map((sp, i) =>
																	i === idx ? { ...sp, x: Number(e.currentTarget.value || 50) } : sp
																)
															)}
														class="h-7 text-xs"
													/>
												</div>
												<div>
													<Label class="text-[11px]">Posisi Y (%)</Label>
													<Input
														type="number"
														min={0}
														max={100}
														value={String(spot.y ?? 50)}
														oninput={(e) =>
															patchSelectedSetting(
																'spots',
																spots.map((sp, i) =>
																	i === idx ? { ...sp, y: Number(e.currentTarget.value || 50) } : sp
																)
															)}
														class="h-7 text-xs"
													/>
												</div>
											</div>
											<Input
												placeholder="Judul titik"
												value={spot.title}
												oninput={(e) =>
													patchSelectedSetting(
														'spots',
														spots.map((sp, i) =>
															i === idx ? { ...sp, title: e.currentTarget.value } : sp
														)
													)}
												class="h-7 text-xs"
											/>
											<Input
												placeholder="Deskripsi singkat"
												value={spot.description}
												oninput={(e) =>
													patchSelectedSetting(
														'spots',
														spots.map((sp, i) =>
															i === idx ? { ...sp, description: e.currentTarget.value } : sp
														)
													)}
												class="h-7 text-xs"
											/>
											<div class="grid grid-cols-2 gap-1">
												<Input
													placeholder="Harga (opsional)"
													value={spot.price ?? ''}
													oninput={(e) =>
														patchSelectedSetting(
															'spots',
															spots.map((sp, i) =>
																i === idx ? { ...sp, price: e.currentTarget.value } : sp
															)
														)}
													class="h-7 text-xs"
												/>
												<Input
													placeholder="URL Link"
													value={spot.href ?? ''}
													oninput={(e) =>
														patchSelectedSetting(
															'spots',
															spots.map((sp, i) =>
																i === idx ? { ...sp, href: e.currentTarget.value } : sp
															)
														)}
													class="h-7 text-xs"
												/>
											</div>
										</div>
									{/each}
									<Button
										size="sm"
										variant="outline"
										class="w-full"
										onclick={() =>
											patchSelectedSetting('spots', [
												...spots,
												{
													x: 50,
													y: 50,
													title: `Titik ${spots.length + 1}`,
													description: 'Deskripsi sorotan.',
													price: '',
													href: '',
													ctaLabel: 'Selengkapnya'
												}
											])}
									>
										<Plus class="size-3" /> Tambah Titik Hotspot
									</Button>
								</div>
							</div>
						{/if}

						<!-- STYLE TAB -->
					{:else if rightTab === 'style'}
						<div class="space-y-4 text-xs">
							{#if previewDevice !== 'desktop'}
								<div
									class="flex items-center justify-between rounded-md border border-primary/40 bg-primary/5 px-2.5 py-1.5 text-[11px]"
								>
									<span class="font-medium text-foreground">
										Override mode: <span class="uppercase">{previewDevice}</span>
									</span>
									<button
										type="button"
										onclick={resetSelectedDeviceOverrides}
										class="text-primary underline"
									>
										Reset {previewDevice}
									</button>
								</div>
							{/if}
							{#if selectedNode.type === 'container'}
								<div class="space-y-2 border-b border-border pb-3">
									<p class="font-semibold text-foreground">Tata Letak Container</p>
									<div class="grid grid-cols-2 gap-2">
										<div class="space-y-1">
											<Label>Display</Label>
											<select
												value={selectedNode.styles.display ?? 'flex'}
												onchange={(e) => patchSelectedStyle('display', e.currentTarget.value)}
												class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
											>
												<option value="flex">Flexbox</option>
												<option value="grid">CSS Grid</option>
												<option value="block">Block</option>
											</select>
										</div>
										<div class="space-y-1">
											<Label>Gap</Label>
											<Input
												class="h-8 text-xs"
												placeholder="1rem"
												value={selectedNode.styles.gap ?? ''}
												oninput={(e) => patchSelectedStyle('gap', e.currentTarget.value)}
											/>
										</div>
										{#if (selectedNode.styles.display ?? 'flex') === 'flex'}
											<div class="space-y-1">
												<Label>Direction</Label>
												<select
													value={selectedNode.styles.flexDirection ?? 'column'}
													onchange={(e) =>
														patchSelectedStyle('flexDirection', e.currentTarget.value)}
													class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
												>
													<option value="column">Column</option>
													<option value="row">Row</option>
													<option value="column-reverse">Column Reverse</option>
													<option value="row-reverse">Row Reverse</option>
												</select>
											</div>
											<div class="space-y-1">
												<Label>Wrap</Label>
												<select
													value={selectedNode.styles.flexWrap ?? 'nowrap'}
													onchange={(e) => patchSelectedStyle('flexWrap', e.currentTarget.value)}
													class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
												>
													<option value="nowrap">No Wrap</option>
													<option value="wrap">Wrap</option>
												</select>
											</div>
										{:else if selectedNode.styles.display === 'grid'}
											<div class="col-span-2 space-y-1.5">
												<Label>Preset Kolom Cepat</Label>
												<div class="flex flex-wrap gap-1">
													<button
														type="button"
														onclick={() => patchSelectedStyle('gridColumns', 'repeat(auto-fit, minmax(260px, 1fr))')}
														class="rounded-sm border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
													>
														2 Kolom
													</button>
													<button
														type="button"
														onclick={() => patchSelectedStyle('gridColumns', 'repeat(auto-fit, minmax(210px, 1fr))')}
														class="rounded-sm border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
													>
														3 Kolom
													</button>
													<button
														type="button"
														onclick={() => patchSelectedStyle('gridColumns', 'repeat(auto-fit, minmax(150px, 1fr))')}
														class="rounded-sm border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
													>
														4 Kolom
													</button>
													<button
														type="button"
														onclick={() => patchSelectedStyle('gridColumns', '2fr 1fr')}
														class="rounded-sm border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
													>
														2/3 + 1/3
													</button>
													<button
														type="button"
														onclick={() => patchSelectedStyle('gridColumns', '1fr 2fr')}
														class="rounded-sm border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
													>
														1/3 + 2/3
													</button>
												</div>
												<Label>Grid Columns</Label>
												<Input
													class="h-8 text-xs"
													placeholder="repeat(3, minmax(0, 1fr))"
													value={selectedNode.styles.gridColumns ?? ''}
													oninput={(e) => patchSelectedStyle('gridColumns', e.currentTarget.value)}
												/>
											</div>
										{/if}
										<div class="space-y-1">
											<Label>Align Items</Label>
											<select
												value={selectedNode.styles.alignItems ?? ''}
												onchange={(e) => patchSelectedStyle('alignItems', e.currentTarget.value)}
												class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
											>
												<option value="">Default</option>
												<option value="stretch">Stretch</option>
												<option value="flex-start">Start</option>
												<option value="center">Center</option>
												<option value="flex-end">End</option>
											</select>
										</div>
										<div class="space-y-1">
											<Label>Justify Content</Label>
											<select
												value={selectedNode.styles.justifyContent ?? ''}
												onchange={(e) =>
													patchSelectedStyle('justifyContent', e.currentTarget.value)}
												class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
											>
												<option value="">Default</option>
												<option value="flex-start">Start</option>
												<option value="center">Center</option>
												<option value="flex-end">End</option>
												<option value="space-between">Space Between</option>
											</select>
										</div>
									</div>
								</div>
							{/if}

							<!-- Dimensions -->
							<div class="space-y-2 border-b border-border pb-3">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<p class="font-semibold text-foreground">Dimensi</p>
									<div class="flex flex-wrap items-center gap-1">
										<button
											type="button"
											onclick={() =>
												patchSelectedStyles({
													width: '100%',
													maxWidth: undefined,
													marginLeft: undefined,
													marginRight: undefined,
													...(isBoxedBgFull(selectedNode.styles)
														? { paddingLeft: '1.5rem', paddingRight: '1.5rem' }
														: {})
												})}
											class="rounded border px-2 py-0.5 text-[10px] font-medium transition-colors {!(
												selectedNode.styles.maxWidth && selectedNode.styles.maxWidth !== '100%'
											) && !isBoxedBgFull(selectedNode.styles)
												? 'border-primary bg-primary/10 text-primary'
												: 'border-border text-muted-foreground hover:border-primary hover:text-foreground'}"
										>
											Full Width
										</button>
										<button
											type="button"
											title="Background tetap full kanan-kiri layar, isi konten dibatasi 72rem di tengah"
											onclick={() =>
												patchSelectedStyles({
													width: '100%',
													maxWidth: undefined,
													marginLeft: undefined,
													marginRight: undefined,
													paddingLeft: 'max(1.5rem, calc((100% - 72rem) / 2))',
													paddingRight: 'max(1.5rem, calc((100% - 72rem) / 2))'
												})}
											class="rounded border px-2 py-0.5 text-[10px] font-medium transition-colors {isBoxedBgFull(
												selectedNode.styles
											)
												? 'border-primary bg-primary/10 text-primary'
												: 'border-border text-muted-foreground hover:border-primary hover:text-foreground'}"
										>
											Boxed (BG Full)
										</button>
										<button
											type="button"
											title="Kotak elemen dan background dibatasi 72rem di tengah"
											onclick={() =>
												patchSelectedStyles({
													width: '100%',
													maxWidth: '72rem',
													marginLeft: 'auto',
													marginRight: 'auto',
													...(isBoxedBgFull(selectedNode.styles)
														? { paddingLeft: '1.5rem', paddingRight: '1.5rem' }
														: {})
												})}
											class="rounded border px-2 py-0.5 text-[10px] font-medium transition-colors {selectedNode.styles.maxWidth &&
											selectedNode.styles.maxWidth !== '100%'
												? 'border-primary bg-primary/10 text-primary'
												: 'border-border text-muted-foreground hover:border-primary hover:text-foreground'}"
										>
											Boxed (Kotak)
										</button>
									</div>
								</div>
								{#if tree.length > 1}
									<div class="flex items-center justify-between gap-2 rounded bg-muted/30 px-2 py-1 text-[10px] text-muted-foreground">
										<span>Semua section:</span>
										<div class="flex items-center gap-1.5">
											<button
												type="button"
												onclick={() => applyWidthModeToAllSections('full')}
												class="font-medium text-foreground hover:text-primary hover:underline"
											>
												Full
											</button>
											<span>/</span>
											<button
												type="button"
												onclick={() => applyWidthModeToAllSections('boxed')}
												class="font-medium text-foreground hover:text-primary hover:underline"
											>
												Boxed
											</button>
										</div>
									</div>
								{/if}
								{#if selectedNode.type === 'container'}
									<div class="flex flex-wrap items-center justify-between gap-2">
										<span class="text-[11px] text-muted-foreground">Tinggi</span>
										<div class="flex flex-wrap gap-1">
											<button
												type="button"
												onclick={() =>
													patchSelectedStyles({
														minHeight: undefined,
														height: undefined
													})}
												class="rounded border px-2 py-0.5 text-[10px] font-medium transition-colors {!selectedNode.styles.minHeight &&
												!selectedNode.styles.height
													? 'border-primary bg-primary/10 text-primary'
													: 'border-border text-muted-foreground hover:border-primary hover:text-foreground'}"
											>
												Auto
											</button>
											{#each [
												{ label: '75dvh', value: '75dvh' },
												{ label: '90dvh', value: '90dvh' },
												{ label: 'Full (100dvh)', value: '100dvh' }
											] as hPreset (hPreset.value)}
												<button
													type="button"
													onclick={() =>
														patchSelectedStyles({
															minHeight: hPreset.value,
															height: undefined,
															justifyContent: selectedNode.styles.justifyContent || 'center'
														})}
													class="rounded border px-2 py-0.5 text-[10px] font-medium transition-colors {selectedNode.styles.minHeight ===
													hPreset.value
														? 'border-primary bg-primary/10 text-primary'
														: 'border-border text-muted-foreground hover:border-primary hover:text-foreground'}"
												>
													{hPreset.label}
												</button>
											{/each}
										</div>
									</div>
								{/if}
								<div class="grid grid-cols-2 gap-2">
									<Input
										class="h-8 text-xs"
										aria-label="Width"
										placeholder="Width (100%, 320px)"
										value={selectedNode.styles.width ?? ''}
										oninput={(e) => patchSelectedStyle('width', e.currentTarget.value)}
									/>
									<Input
										class="h-8 text-xs"
										aria-label="Height"
										placeholder="Height (auto)"
										value={selectedNode.styles.height ?? ''}
										oninput={(e) => patchSelectedStyle('height', e.currentTarget.value)}
									/>
									<Input
										class="h-8 text-xs"
										aria-label="Max Width"
										placeholder="Max Width"
										value={selectedNode.styles.maxWidth ?? ''}
										oninput={(e) => patchSelectedStyle('maxWidth', e.currentTarget.value)}
									/>
									<Input
										class="h-8 text-xs"
										aria-label="Min Height"
										placeholder="Min Height"
										value={selectedNode.styles.minHeight ?? ''}
										oninput={(e) => patchSelectedStyle('minHeight', e.currentTarget.value)}
									/>
								</div>
							</div>

							<!-- Padding & Margin -->
							<div class="space-y-2 border-b border-border pb-3">
								<p class="font-semibold text-foreground">Padding (Top / Right / Bottom / Left)</p>
								<div class="grid grid-cols-4 gap-1.5">
									<Input
										class="h-8 px-2 text-xs"
										placeholder="T"
										value={selectedNode.styles.paddingTop ?? ''}
										oninput={(e) => patchSelectedStyle('paddingTop', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="R"
										value={selectedNode.styles.paddingRight ?? ''}
										oninput={(e) => patchSelectedStyle('paddingRight', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="B"
										value={selectedNode.styles.paddingBottom ?? ''}
										oninput={(e) => patchSelectedStyle('paddingBottom', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="L"
										value={selectedNode.styles.paddingLeft ?? ''}
										oninput={(e) => patchSelectedStyle('paddingLeft', e.currentTarget.value)}
									/>
								</div>
								<div class="flex items-center justify-between pt-1">
									<p class="font-semibold text-foreground">
										Margin (T / R / B / L)
									</p>
									<button
										type="button"
										onclick={() =>
											patchSelectedStyles({ marginLeft: 'auto', marginRight: 'auto' })}
										class="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
									>
										Rata Tengah (Auto)
									</button>
								</div>
								<div class="grid grid-cols-4 gap-1.5">
									<Input
										class="h-8 px-2 text-xs"
										placeholder="T"
										value={selectedNode.styles.marginTop ?? ''}
										oninput={(e) => patchSelectedStyle('marginTop', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="R"
										value={selectedNode.styles.marginRight ?? ''}
										oninput={(e) => patchSelectedStyle('marginRight', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="B"
										value={selectedNode.styles.marginBottom ?? ''}
										oninput={(e) => patchSelectedStyle('marginBottom', e.currentTarget.value)}
									/>
									<Input
										class="h-8 px-2 text-xs"
										placeholder="L"
										value={selectedNode.styles.marginLeft ?? ''}
										oninput={(e) => patchSelectedStyle('marginLeft', e.currentTarget.value)}
									/>
								</div>
							</div>

							<!-- Background & Border -->
							<div class="space-y-2.5 border-b border-border pb-3">
								<p class="font-semibold text-foreground">Latar & Border</p>
								<div class="space-y-1">
									<Label class="text-[11px]">Warna Latar</Label>
									<ColorPaletteField
										ariaLabel="Warna latar elemen"
										placeholder="Bg Color (#fff, var(--card))"
										value={selectedNode.styles.backgroundColor ?? ''}
										onchange={(val) => patchSelectedStyle('backgroundColor', val)}
									/>
								</div>
								<Input
									class="h-8 text-xs"
									placeholder="Gradient CSS"
									value={selectedNode.styles.backgroundGradient ?? ''}
									oninput={(e) => patchSelectedStyle('backgroundGradient', e.currentTarget.value)}
								/>
								<div class="flex gap-2">
									<Input
										class="h-8 text-xs"
										placeholder="Background Image URL"
										value={selectedNode.styles.backgroundImage ?? ''}
										oninput={(e) => patchSelectedStyle('backgroundImage', e.currentTarget.value)}
									/>
									<Button
										type="button"
										variant="outline"
										size="xs"
										onclick={() => openMediaFor('bg')}
									>
										Media
									</Button>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1">
										<Label>Posisi Gambar</Label>
										<select
											value={selectedNode.styles.backgroundPosition ?? 'center'}
											onchange={(e) => patchSelectedStyle('backgroundPosition', e.currentTarget.value)}
											class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
										>
											<option value="center">Tengah</option>
											<option value="top">Atas</option>
											<option value="bottom">Bawah</option>
											<option value="left">Kiri</option>
											<option value="right">Kanan</option>
										</select>
									</div>
									<div class="space-y-1">
										<Label>Ukuran Gambar</Label>
										<select
											value={selectedNode.styles.backgroundSize ?? 'cover'}
											onchange={(e) => patchSelectedStyle('backgroundSize', e.currentTarget.value)}
											class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
										>
											<option value="cover">Cover (Penuh)</option>
											<option value="contain">Contain (Utuh)</option>
											<option value="auto">Asli</option>
										</select>
									</div>
								</div>
								<div class="grid grid-cols-2 gap-1.5">
									<Input
										class="h-8 text-xs"
										placeholder="Border 1px"
										value={selectedNode.styles.borderWidth ?? ''}
										oninput={(e) => patchSelectedStyle('borderWidth', e.currentTarget.value)}
									/>
									<select
										value={selectedNode.styles.borderStyle ?? 'none'}
										onchange={(e) => patchSelectedStyle('borderStyle', e.currentTarget.value)}
										class="h-8 rounded-md border border-input bg-background px-1.5 text-xs"
									>
										<option value="none">None</option>
										<option value="solid">Solid</option>
										<option value="dashed">Dashed</option>
										<option value="dotted">Dotted</option>
									</select>
								</div>
								<div class="space-y-1">
									<Label class="text-[11px]">Warna Border</Label>
									<ColorPaletteField
										ariaLabel="Warna border elemen"
										placeholder="Border Color (var(--border))"
										value={selectedNode.styles.borderColor ?? ''}
										onchange={(val) => patchSelectedStyle('borderColor', val)}
									/>
								</div>
								<div class="space-y-2">
									<div class="flex items-center justify-between gap-2">
										<Label class="text-[11px]">Border Radius</Label>
										<div class="flex items-center gap-1">
											<div class="inline-flex rounded border border-border bg-muted/40 p-0.5 text-[10px]">
												<button
													type="button"
													onclick={() => {
														radiusUnit = 'px';
														const state = parseRadiusState(selectedNode.styles.borderRadius);
														if (selectedNode.styles.borderRadius) {
															applyRadiusCorners(state.corners, 'px');
														}
													}}
													class="rounded-xs px-1.5 py-0.5 font-medium {parseRadiusState(selectedNode.styles.borderRadius).unit === 'px'
														? 'bg-background text-foreground shadow-xs'
														: 'text-muted-foreground'}"
												>
													px
												</button>
												<button
													type="button"
													onclick={() => {
														radiusUnit = '%';
														const state = parseRadiusState(selectedNode.styles.borderRadius);
														if (selectedNode.styles.borderRadius) {
															applyRadiusCorners(state.corners, '%');
														}
													}}
													class="rounded-xs px-1.5 py-0.5 font-medium {parseRadiusState(selectedNode.styles.borderRadius).unit === '%'
														? 'bg-background text-foreground shadow-xs'
														: 'text-muted-foreground'}"
												>
													%
												</button>
											</div>
											<button
												type="button"
												onclick={() => (radiusLinked = !radiusLinked)}
												title={radiusLinked ? 'Atur per sudut secara terpisah' : 'Sinkronkan keempat sudut'}
												aria-label={radiusLinked ? 'Pisahkan sudut border radius' : 'Sinkronkan sudut border radius'}
												class="inline-flex size-6 items-center justify-center rounded border border-border text-muted-foreground hover:bg-muted hover:text-foreground {!radiusLinked
													? 'bg-muted text-foreground'
													: ''}"
											>
												{#if radiusLinked}
													<Link2 class="size-3" aria-hidden="true" />
												{:else}
													<Unlink2 class="size-3" aria-hidden="true" />
												{/if}
											</button>
										</div>
									</div>

									{#if radiusLinked}
										<div class="flex items-center gap-2">
											<input
												type="range"
												min="0"
												max={parseRadiusState(selectedNode.styles.borderRadius).unit === '%' ? 50 : 120}
												step="1"
												aria-label="Slider border radius"
												value={Math.min(
													parseRadiusState(selectedNode.styles.borderRadius).unit === '%' ? 50 : 120,
													parseRadiusState(selectedNode.styles.borderRadius).corners[0]
												)}
												oninput={(e) => {
													const v = Number(e.currentTarget.value) || 0;
													const u = parseRadiusState(selectedNode.styles.borderRadius).unit;
													applyRadiusCorners([v, v, v, v], u);
												}}
												class="h-1.5 flex-1 cursor-pointer accent-primary"
											/>
											<div class="relative w-18 shrink-0">
												<Input
													type="number"
													min={0}
													max={999}
													aria-label="Nilai border radius"
													value={parseRadiusState(selectedNode.styles.borderRadius).corners[0]}
													oninput={(e) => {
														const v = Math.max(0, Number(e.currentTarget.value) || 0);
														const u = parseRadiusState(selectedNode.styles.borderRadius).unit;
														applyRadiusCorners([v, v, v, v], u);
													}}
													class="h-8 pr-6 text-xs tabular-nums"
												/>
												<span class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[10px] text-muted-foreground">
													{parseRadiusState(selectedNode.styles.borderRadius).unit}
												</span>
											</div>
										</div>
									{:else}
										<div class="grid grid-cols-4 gap-1.5">
											{#each ['TL', 'TR', 'BR', 'BL'] as cornerLabel, cIdx (cornerLabel)}
												<div class="space-y-0.5">
													<span class="block text-center text-[10px] text-muted-foreground">
														{cornerLabel}
													</span>
													<Input
														type="number"
														min={0}
														max={999}
														aria-label="Border radius {cornerLabel}"
														value={parseRadiusState(selectedNode.styles.borderRadius).corners[cIdx]}
														oninput={(e) => {
															const state = parseRadiusState(selectedNode.styles.borderRadius);
															const next = [...state.corners] as [number, number, number, number];
															next[cIdx] = Math.max(0, Number(e.currentTarget.value) || 0);
															applyRadiusCorners(next, state.unit);
														}}
														class="h-8 px-1.5 text-center text-xs tabular-nums"
													/>
												</div>
											{/each}
										</div>
									{/if}
								</div>
								<Input
									class="h-8 text-xs"
									placeholder="Box Shadow"
									value={selectedNode.styles.boxShadow ?? ''}
									oninput={(e) => patchSelectedStyle('boxShadow', e.currentTarget.value)}
								/>
							</div>

							<!-- Typography -->
							<div class="space-y-2.5">
								<p class="font-semibold text-foreground">Tipografi</p>
								<div class="space-y-1">
									<Label class="text-[11px]">Warna Teks</Label>
									<ColorPaletteField
										ariaLabel="Warna teks elemen"
										placeholder="Warna Teks (var(--foreground))"
										value={selectedNode.styles.color ?? ''}
										onchange={(val) => patchSelectedStyle('color', val)}
									/>
								</div>
								<div class="grid grid-cols-2 gap-2">
									<Input
										class="h-8 text-xs"
										placeholder="Font Size (1rem)"
										value={selectedNode.styles.fontSize ?? ''}
										oninput={(e) => patchSelectedStyle('fontSize', e.currentTarget.value)}
									/>
									<Input
										class="h-8 text-xs"
										placeholder="Weight (600)"
										value={selectedNode.styles.fontWeight ?? ''}
										oninput={(e) => patchSelectedStyle('fontWeight', e.currentTarget.value)}
									/>
									<select
										value={selectedNode.styles.textAlign ?? ''}
										onchange={(e) => patchSelectedStyle('textAlign', e.currentTarget.value)}
										class="h-8 rounded-md border border-input bg-background px-2 text-xs"
									>
										<option value="">Align Default</option>
										<option value="left">Left</option>
										<option value="center">Center</option>
										<option value="right">Right</option>
										<option value="justify">Justify</option>
									</select>
									<select
										value={selectedNode.styles.fontFamily ?? ''}
										onchange={(e) => patchSelectedStyle('fontFamily', e.currentTarget.value)}
										class="h-8 rounded-md border border-input bg-background px-2 text-xs"
									>
										<option value="">Font Default Tema</option>
										<option value="ui-sans-serif, system-ui, sans-serif">Sans-serif</option>
										<option value="ui-serif, Georgia, serif">Serif</option>
										<option value="ui-monospace, monospace">Monospace</option>
									</select>
								</div>
							</div>
						</div>

						<!-- ADVANCED TAB -->
					{:else}
						<div class="space-y-3 text-xs">
							<div class="space-y-1">
								<Label for="adv-label">Label Navigator</Label>
								<Input
									id="adv-label"
									class="h-8 text-xs"
									value={selectedNode.label ?? ''}
									oninput={(e) => patchSelectedNode({ label: e.currentTarget.value })}
								/>
							</div>
							<div class="space-y-1">
								<Label for="adv-classes">CSS Classes (pisahkan spasi)</Label>
								<Input
									id="adv-classes"
									class="h-8 text-xs"
									value={selectedNode.classes.join(' ')}
									oninput={(e) =>
										patchSelectedNode({
											classes: e.currentTarget.value
												.split(/\s+/)
												.map((c) => c.trim())
												.filter(Boolean)
										})}
								/>
							</div>
							<div class="space-y-2 rounded-md border border-border bg-muted/20 p-2.5">
								<p class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
									Visibilitas Perangkat
								</p>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnDesktop)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnDesktop: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Desktop
								</label>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnTablet)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnTablet: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Tablet
								</label>
								<label class="flex items-center gap-2 text-foreground">
									<input
										type="checkbox"
										checked={Boolean(selectedNode.responsive?.hideOnMobile)}
										onchange={(e) =>
											patchSelectedNode({
												responsive: {
													...selectedNode.responsive,
													hideOnMobile: e.currentTarget.checked
												}
											})}
									/>
									Sembunyikan di Mobile
								</label>
							</div>
							<div class="space-y-2 rounded-md border border-border bg-muted/20 p-2.5">
								<div class="flex items-center justify-between gap-2">
									<p class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
										Animasi & Transisi
									</p>
									{#if (selectedNode.animation?.entrance ?? 'none') !== 'none'}
										<button
											type="button"
											onclick={() =>
												window.dispatchEvent(
													new CustomEvent('karsa:preview-animation', {
														detail: { nodeId: selectedNode.id }
													})
												)}
											class="rounded border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-foreground hover:border-primary"
										>
											Putar Ulang
										</button>
									{/if}
								</div>
								<div class="grid grid-cols-2 gap-2">
									<div class="space-y-1">
										<Label class="text-[11px]">Animasi Masuk</Label>
										<select
											value={selectedNode.animation?.entrance ?? 'none'}
											onchange={(e) =>
												patchSelectedNode({
													animation: {
														...selectedNode.animation,
														entrance: e.currentTarget.value as
															| 'none'
															| 'fade'
															| 'slide-up'
															| 'slide-down'
															| 'slide-left'
															| 'slide-right'
															| 'zoom-in'
													}
												})}
											class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
										>
											<option value="none">Tidak ada</option>
											<option value="fade">Fade In</option>
											<option value="slide-up">Slide Up</option>
											<option value="slide-down">Slide Down</option>
											<option value="slide-left">Slide Left</option>
											<option value="slide-right">Slide Right</option>
											<option value="zoom-in">Zoom In</option>
										</select>
									</div>
									<div class="space-y-1">
										<Label class="text-[11px]">Efek Hover</Label>
										<select
											value={selectedNode.animation?.hoverEffect ?? 'none'}
											onchange={(e) =>
												patchSelectedNode({
													animation: {
														...selectedNode.animation,
														hoverEffect: e.currentTarget.value as
															| 'none'
															| 'lift'
															| 'scale'
															| 'glow'
													}
												})}
											class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
										>
											<option value="none">Tidak ada</option>
											<option value="lift">Naik Halus (Lift)</option>
											<option value="scale">Zoom Ringan</option>
											<option value="glow">Bayangan Glow</option>
										</select>
									</div>
								</div>
								{#if (selectedNode.animation?.entrance ?? 'none') !== 'none'}
									<div class="grid grid-cols-2 gap-2">
										<div class="space-y-1">
											<Label class="text-[11px]">Durasi (ms)</Label>
											<Input
												type="number"
												min={100}
												max={3000}
												step={50}
												class="h-8 text-xs"
												value={String(selectedNode.animation?.durationMs ?? 500)}
												oninput={(e) =>
													patchSelectedNode({
														animation: {
															...selectedNode.animation,
															durationMs: Math.min(3000, Math.max(100, Number(e.currentTarget.value || 500)))
														}
													})}
											/>
										</div>
										<div class="space-y-1">
											<Label class="text-[11px]">Delay (ms)</Label>
											<Input
												type="number"
												min={0}
												max={3000}
												step={50}
												class="h-8 text-xs"
												value={String(selectedNode.animation?.delayMs ?? 0)}
												oninput={(e) =>
													patchSelectedNode({
														animation: {
															...selectedNode.animation,
															delayMs: Math.min(3000, Math.max(0, Number(e.currentTarget.value || 0)))
														}
													})}
											/>
										</div>
									</div>
									<label class="flex items-center gap-2 text-foreground">
										<input
											type="checkbox"
											checked={selectedNode.animation?.once ?? true}
											onchange={(e) =>
												patchSelectedNode({
													animation: {
														...selectedNode.animation,
														once: e.currentTarget.checked
													}
												})}
										/>
										Putar sekali saat terlihat
									</label>
								{/if}
							</div>
							<div class="grid grid-cols-3 gap-2">
								<div class="space-y-1">
									<Label>Overflow</Label>
									<select
										value={selectedNode.styles.overflow ?? 'visible'}
										onchange={(e) => patchSelectedStyle('overflow', e.currentTarget.value)}
										class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
									>
										<option value="visible">Visible</option>
										<option value="hidden">Hidden</option>
										<option value="auto">Auto</option>
									</select>
								</div>
								<div class="space-y-1">
									<Label>Position</Label>
									<select
										value={selectedNode.styles.position ?? 'static'}
										onchange={(e) => patchSelectedStyle('position', e.currentTarget.value)}
										class="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
									>
										<option value="static">Static</option>
										<option value="relative">Relative</option>
										<option value="absolute">Absolute</option>
										<option value="sticky">Sticky</option>
									</select>
								</div>
								<div class="space-y-1">
									<Label>Z-Index</Label>
									<Input
										class="h-8 text-xs"
										value={selectedNode.styles.zIndex ?? ''}
										oninput={(e) => patchSelectedStyle('zIndex', e.currentTarget.value)}
									/>
								</div>
							</div>
						</div>
					{/if}
				{:else}
					<p class="py-4 text-center text-xs text-muted-foreground">
						Pilih elemen di kanvas atau tab Struktur untuk mengedit Content, Style, dan Advanced.
					</p>
				{/if}
			</div>
		</aside>
	</div>
</div>
