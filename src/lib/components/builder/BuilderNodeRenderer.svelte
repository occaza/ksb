<script lang="ts">
	import {
		AlertCircle,
		AlertTriangle,
		ArrowDown,
		Check,
		CheckCircle2,
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		ExternalLink,
		Globe,
		Info,
		Mail,
		MapPin,
		Maximize2,
		Menu,
		MessageCircle,
		Play,
		Plus,
		Search,
		Share2,
		ShoppingCart,
		Star,
		User,
		X
	} from 'lucide-svelte';
	import { onMount } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { page } from '$app/state';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { getBuilderIconComponent } from '#lib/builder/icons.js';
	import {
		buildNodeInlineStyle,
		resolveNodeStylesForDevice,
		type PreviewDevice
	} from '#lib/builder/styles.js';
	import type { BuilderNode } from '#lib/builder/types.js';
	import ThemeToggle from '#lib/components/shared/theme-toggle.svelte';
	import Turnstile from '#lib/components/shared/Turnstile.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';
	import BuilderNodeRenderer from './BuilderNodeRenderer.svelte';

	export interface BuilderDropPayload {
		kind: 'move' | 'widget';
		sourceId?: string;
		widgetType?: string;
		targetParentId: string | null;
		targetIndex?: number;
	}

	let {
		node,
		editable = false,
		selectedId = null,
		previewDevice = 'desktop',
		parentId = null,
		index = 0,
		onselect,
		onselectsubitem,
		onaddchild,
		ondropnode,
		onupdatesetting
	}: {
		node: BuilderNode;
		editable?: boolean;
		selectedId?: string | null;
		previewDevice?: PreviewDevice;
		parentId?: string | null;
		index?: number;
		onselect?: (id: string) => void;
		onselectsubitem?: (id: string, itemIndex: number) => void;
		onaddchild?: (parentId: string) => void;
		ondropnode?: (payload: BuilderDropPayload) => void;
		onupdatesetting?: (id: string, key: string, value: unknown) => void;
	} = $props();

	let resolvedStyles = $derived(
		editable ? resolveNodeStylesForDevice(node, previewDevice) : node.styles
	);
	let inlineStyle = $derived(buildNodeInlineStyle(resolvedStyles));
	let isSelected = $derived(editable && selectedId === node.id);
	let classAttr = $derived(node.classes.join(' '));
	let isDragTarget = $state(false);
	let inlineEditing = $state(false);
	let inlineDraft = $state('');
	let activeTabIndex = $state(0);
	let openAccordionIndex = $state<number | null>(0);
	let activeSlideIndex = $state(0);
	let sliderPaused = $state(false);
	let mobileNavOpen = $state(false);
	let tickerIndex = $state(0);
	let tickerPaused = $state(false);
	let nowMs = $state(Date.now());
	let messageDismissed = $state(false);
	let lightboxOpen = $state(false);
	let videoModalOpen = $state(false);
	let activeHotspotIndex = $state<number | null>(0);
	let hotspotContainerEl = $state<HTMLDivElement | null>(null);
	let draggingHotspotIndex = $state<number | null>(null);
	let draggingHotspotPos = $state<{ x: number; y: number } | null>(null);
	let hotspotDidMove = $state(false);
	let draggingBannerIdx = $state<number | null>(null);
	let dragOverBannerIdx = $state<number | null>(null);
	let formValues = $state<Record<string, string | boolean>>({});
	let formStatus = $state<'idle' | 'submitting' | 'success' | 'error'>('idle');
	let formFeedback = $state('');
	let formTurnstileReset = $state(0);
	let copiedShareUrl = $state(false);

	let rootNodeEl = $state<HTMLDivElement | null>(null);
	let animEntrance = $derived(node.animation?.entrance ?? 'none');
	let animDuration = $derived(
		Math.min(3000, Math.max(100, Number(node.animation?.durationMs ?? 500)))
	);
	let animDelay = $derived(Math.min(3000, Math.max(0, Number(node.animation?.delayMs ?? 0))));
	let animOnce = $derived(node.animation?.once ?? true);
	let animHover = $derived(node.animation?.hoverEffect ?? 'none');
	let isRevealed = $state(true);

	let animStyleVars = $derived(
		animEntrance !== 'none'
			? `--kb-anim-duration: ${animDuration}ms; --kb-anim-delay: ${animDelay}ms;`
			: ''
	);
	let combinedStyle = $derived(
		animStyleVars
			? `${inlineStyle}${inlineStyle && !inlineStyle.endsWith(';') ? ';' : ''}${animStyleVars}`
			: inlineStyle
	);
	let animClasses = $derived(
		[
			animEntrance !== 'none' ? 'kb-anim-node' : '',
			animEntrance !== 'none' && !isRevealed ? `kb-anim-hidden-${animEntrance}` : '',
			animEntrance !== 'none' && isRevealed ? 'kb-anim-visible' : '',
			animHover !== 'none' ? `kb-hover-${animHover}` : ''
		]
			.filter(Boolean)
			.join(' ')
	);

	onMount(() => {
		if (node.type === 'cart_button') cartStore.init();
	});

	$effect(() => {
		if (editable || animEntrance === 'none') {
			isRevealed = true;
			return;
		}
		if (!rootNodeEl || typeof IntersectionObserver === 'undefined') {
			isRevealed = true;
			return;
		}
		isRevealed = false;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						isRevealed = true;
						if (animOnce) observer.disconnect();
					} else if (!animOnce) {
						isRevealed = false;
					}
				}
			},
			{ threshold: 0.12 }
		);
		observer.observe(rootNodeEl);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (!editable || typeof window === 'undefined') return;
		const onPreview = (ev: Event) => {
			const customEv = ev as CustomEvent<{ nodeId?: string }>;
			if (customEv.detail?.nodeId !== node.id || animEntrance === 'none') return;
			isRevealed = false;
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					isRevealed = true;
				});
			});
		};
		window.addEventListener('karsa:preview-animation', onPreview);
		return () => window.removeEventListener('karsa:preview-animation', onPreview);
	});

	$effect(() => {
		if (node.type !== 'countdown') return;
		nowMs = Date.now();
		const timer = setInterval(() => {
			nowMs = Date.now();
		}, 1000);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (node.type !== 'slider') return;
		const slides = Array.isArray(node.settings.slides) ? node.settings.slides : [];
		const autoplay = Boolean(node.settings.autoplay ?? false);
		if (!autoplay || slides.length <= 1 || sliderPaused || editable) return;
		const rawInterval = Number(node.settings.intervalMs ?? 4500);
		const delay = Number.isFinite(rawInterval) && rawInterval >= 1000 ? rawInterval : 4500;
		const timer = setInterval(() => {
			activeSlideIndex = (activeSlideIndex + 1) % slides.length;
		}, delay);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (node.type !== 'announcement_ticker') return;
		const items = Array.isArray(node.settings.items) ? node.settings.items : [];
		if (items.length <= 1 || tickerPaused) return;
		const rawInterval = Number(node.settings.intervalMs ?? 3500);
		const delay = Number.isFinite(rawInterval) && rawInterval >= 1000 ? rawInterval : 3500;
		const timer = setInterval(() => {
			tickerIndex = (tickerIndex + 1) % items.length;
		}, delay);
		return () => clearInterval(timer);
	});
	let isHiddenOnDevice = $derived(
		editable &&
			((previewDevice === 'desktop' && Boolean(node.responsive?.hideOnDesktop)) ||
				(previewDevice === 'tablet' && Boolean(node.responsive?.hideOnTablet)) ||
				(previewDevice === 'mobile' && Boolean(node.responsive?.hideOnMobile)))
	);

	function toSafeVideoEmbed(rawUrl: string): { kind: 'iframe' | 'video' | 'none'; src: string } {
		const url = rawUrl.trim();
		if (!url) return { kind: 'none', src: '' };
		const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
		if (ytMatch) {
			return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}` };
		}
		const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
		if (vimeoMatch) {
			return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
		}
		if (url.startsWith('/') || /^https?:\/\//i.test(url)) {
			return { kind: 'video', src: url };
		}
		return { kind: 'none', src: '' };
	}

	function computeCountdown(targetRaw: string, currentMs: number) {
		const parsed = Date.parse(targetRaw);
		if (!Number.isFinite(parsed) || parsed <= currentMs) {
			return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
		}
		const diffSec = Math.floor((parsed - currentMs) / 1000);
		const days = Math.floor(diffSec / 86400);
		const hours = Math.floor((diffSec % 86400) / 3600);
		const minutes = Math.floor((diffSec % 3600) / 60);
		const seconds = diffSec % 60;
		return { expired: false, days, hours, minutes, seconds };
	}

	function padTwo(n: number): string {
		return String(n).padStart(2, '0');
	}

	function buildShareHref(platform: string, fallbackUrl: string): string {
		if (typeof window === 'undefined') return fallbackUrl || '#';
		const currentUrl = encodeURIComponent(window.location.href);
		const currentTitle = encodeURIComponent(document.title || '');
		switch (platform) {
			case 'whatsapp':
				return `https://wa.me/?text=${currentTitle}%20${currentUrl}`;
			case 'facebook':
				return `https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`;
			case 'twitter':
				return `https://twitter.com/intent/tweet?url=${currentUrl}&text=${currentTitle}`;
			case 'linkedin':
				return `https://www.linkedin.com/sharing/share-offsite/?url=${currentUrl}`;
			default:
				return fallbackUrl || '#';
		}
	}

	interface DynamicFormField {
		id: string;
		label: string;
		type: string;
		placeholder?: string;
		required?: boolean;
		width?: string;
		options?: string;
	}

	function resolveContactFormFields(): DynamicFormField[] {
		if (Array.isArray(node.settings.fields) && node.settings.fields.length > 0) {
			return (node.settings.fields as DynamicFormField[]).map((f, idx) => ({
				id: String(f.id || `field_${idx}`),
				label: String(f.label || `Field ${idx + 1}`),
				type: String(f.type || 'text'),
				placeholder: String(f.placeholder ?? ''),
				required: Boolean(f.required),
				width: f.width === 'half' ? 'half' : 'full',
				options: String(f.options ?? '')
			}));
		}
		const legacy: DynamicFormField[] = [
			{ id: 'nama', label: 'Nama Lengkap', type: 'text', placeholder: 'Nama Anda', required: true, width: 'half' },
			{ id: 'email', label: 'Email', type: 'email', placeholder: 'nama@email.com', required: false, width: 'half' }
		];
		if (Boolean(node.settings.showPhone ?? true)) {
			legacy.push({ id: 'telepon', label: 'Nomor Telepon / WhatsApp', type: 'tel', placeholder: '08123456789', required: false, width: 'half' });
		}
		if (Boolean(node.settings.showSubject ?? false)) {
			legacy.push({ id: 'subjek', label: 'Subjek', type: 'text', placeholder: 'Topik pesan', required: false, width: 'half' });
		}
		legacy.push({ id: 'pesan', label: 'Pesan', type: 'textarea', placeholder: 'Tuliskan kebutuhan atau pertanyaan Anda...', required: true, width: 'full' });
		return legacy;
	}

	async function handleContactFormSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (editable) {
			formStatus = 'success';
			formFeedback = 'Mode editor: formulir siap digunakan di halaman publik.';
			return;
		}
		const fields = resolveContactFormFields();
		const entries: Array<{ key: string; label: string; value: string }> = [];
		for (const field of fields) {
			const raw = formValues[field.id];
			const val =
				field.type === 'checkbox'
					? raw === true
						? 'Ya'
						: 'Tidak'
					: String(raw ?? '').trim();
			if (field.required && ((field.type === 'checkbox' && raw !== true) || (field.type !== 'checkbox' && !val))) {
				formStatus = 'error';
				formFeedback = `Mohon lengkapi "${field.label}" terlebih dahulu.`;
				return;
			}
			entries.push({ key: field.id, label: field.label, value: val });
		}

		const mode = String(node.settings.actionMode ?? 'database');
		const formTitle = String(node.settings.title ?? 'Formulir').trim() || 'Formulir';
		const saveToDb = mode === 'database' || Boolean(node.settings.saveToDatabase ?? false);
		const lines = entries.filter((it) => it.value).map((it) => `${it.label}: ${it.value}`);
		const formEl = e.currentTarget as HTMLFormElement | null;
		const turnstileToken = formEl
			? String(new FormData(formEl).get('cf-turnstile-response') ?? '').trim()
			: '';

		if (saveToDb) {
			formStatus = 'submitting';
			formFeedback = '';
			try {
				const res = await fetch('/api/forms/submit', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						formId: node.id,
						formTitle,
						pagePath: page.url.pathname,
						notifyEmail: Boolean(node.settings.notifyEmail ?? true),
						notifyTelegram: Boolean(node.settings.notifyTelegram ?? true),
						turnstileToken,
						entries
					})
				});
				const payload = (await res.json().catch(() => ({}))) as { error?: string };
				if (!res.ok) throw new Error(payload.error ?? 'Gagal menyimpan formulir.');
			} catch (err) {
				formTurnstileReset += 1;
				if (mode === 'database') {
					formStatus = 'error';
					formFeedback = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim formulir.';
					return;
				}
			}
		}

		if (mode === 'database') {
			formStatus = 'success';
			formFeedback = String(node.settings.successMessage ?? 'Terima kasih, formulir Anda telah terkirim.');
			formValues = {};
			formTurnstileReset += 1;
			return;
		}

		if (mode === 'whatsapp') {
			const waNumber = String(node.settings.whatsappNumber ?? '').replace(/\D/g, '');
			if (!waNumber) {
				formStatus = 'error';
				formFeedback = 'Nomor WhatsApp tujuan belum diatur.';
				return;
			}
			const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
			window.open(url, '_blank', 'noopener,noreferrer');
			formStatus = 'success';
			formFeedback = String(node.settings.successMessage ?? 'Membuka WhatsApp...');
			return;
		}

		if (mode === 'mailto') {
			const targetEmail = String(node.settings.emailTarget ?? '').trim();
			if (!targetEmail) {
				formStatus = 'error';
				formFeedback = 'Email tujuan belum diatur.';
				return;
			}
			window.location.href = `mailto:${targetEmail}?subject=${encodeURIComponent(formTitle)}&body=${encodeURIComponent(lines.join('\n'))}`;
			formStatus = 'success';
			formFeedback = String(node.settings.successMessage ?? 'Membuka aplikasi email...');
			return;
		}

		const endpoint = String(node.settings.customEndpoint ?? '').trim();
		if (!endpoint) {
			formStatus = 'error';
			formFeedback = 'Endpoint form belum dikonfigurasi.';
			return;
		}
		formStatus = 'submitting';
		formFeedback = '';
		try {
			const res = await fetch(endpoint, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					formId: node.id,
					formTitle,
					pagePath: page.url.pathname,
					entries,
					fields: Object.fromEntries(entries.map((it) => [it.key, it.value]))
				})
			});
			if (!res.ok) throw new Error('Gagal mengirim formulir.');
			formStatus = 'success';
			formFeedback = String(node.settings.successMessage ?? 'Terima kasih, pesan Anda telah terkirim.');
			formValues = {};
		} catch (err) {
			formStatus = 'error';
			formFeedback = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim pesan.';
		}
	}

	function handleScrollToTarget(targetIdRaw: string) {
		if (editable) return;
		const cleanId = targetIdRaw.replace(/^#/, '').trim();
		if (!cleanId) return;
		document.getElementById(cleanId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function startHotspotDrag(e: PointerEvent, idx: number) {
		if (!editable || !hotspotContainerEl) return;
		e.stopPropagation();
		e.preventDefault();
		onselect?.(node.id);
		draggingHotspotIndex = idx;
		hotspotDidMove = false;

		const rect = hotspotContainerEl.getBoundingClientRect();
		const computePos = (clientX: number, clientY: number) => {
			const x = Math.round(
				Math.min(98, Math.max(2, ((clientX - rect.left) / Math.max(1, rect.width)) * 100))
			);
			const y = Math.round(
				Math.min(98, Math.max(2, ((clientY - rect.top) / Math.max(1, rect.height)) * 100))
			);
			return { x, y };
		};

		const startX = e.clientX;
		const startY = e.clientY;
		draggingHotspotPos = computePos(e.clientX, e.clientY);

		const onMove = (moveEvent: PointerEvent) => {
			if (Math.abs(moveEvent.clientX - startX) > 3 || Math.abs(moveEvent.clientY - startY) > 3) {
				hotspotDidMove = true;
			}
			draggingHotspotPos = computePos(moveEvent.clientX, moveEvent.clientY);
		};

		const onUp = (upEvent: PointerEvent) => {
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			const finalPos = computePos(upEvent.clientX, upEvent.clientY);
			const spots = Array.isArray(node.settings.spots)
				? (node.settings.spots as Array<Record<string, unknown>>)
				: [];
			if (hotspotDidMove && spots[idx]) {
				const nextSpots = spots.map((sp, i) =>
					i === idx ? { ...sp, x: finalPos.x, y: finalPos.y } : sp
				);
				onupdatesetting?.(node.id, 'spots', nextSpots);
			}
			draggingHotspotIndex = null;
			draggingHotspotPos = null;
		};

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
	}

	function handleSelect(e: MouseEvent) {
		if (!editable) return;
		e.stopPropagation();
		onselect?.(node.id);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (!editable || inlineEditing) return;
		if (e.key === 'Enter' && e.target === e.currentTarget) {
			e.stopPropagation();
			onselect?.(node.id);
		}
	}

	function handleDragStart(e: DragEvent) {
		if (!editable || inlineEditing) return;
		e.stopPropagation();
		e.dataTransfer?.setData('application/x-kb-node-id', node.id);
		e.dataTransfer?.setData('text/plain', node.id);
		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = 'move';
		}
	}

	function handleDragOver(e: DragEvent) {
		if (!editable || !ondropnode) return;
		e.preventDefault();
		e.stopPropagation();
		isDragTarget = true;
		if (e.dataTransfer) {
			e.dataTransfer.dropEffect = e.dataTransfer.types.includes('application/x-kb-widget')
				? 'copy'
				: 'move';
		}
	}

	function handleDragLeave(e: DragEvent) {
		if (!editable) return;
		e.stopPropagation();
		isDragTarget = false;
	}

	function handleDrop(e: DragEvent) {
		if (!editable || !ondropnode) return;
		e.preventDefault();
		e.stopPropagation();
		isDragTarget = false;

		const widgetType = e.dataTransfer?.getData('application/x-kb-widget');
		const sourceId = e.dataTransfer?.getData('application/x-kb-node-id');

		const targetParentId = node.type === 'container' ? node.id : parentId;
		const targetIndex = node.type === 'container' ? undefined : index;

		if (widgetType) {
			ondropnode({ kind: 'widget', widgetType, targetParentId, targetIndex });
		} else if (sourceId && sourceId !== node.id) {
			ondropnode({ kind: 'move', sourceId, targetParentId, targetIndex });
		}
	}

	function startInlineEdit(initial: string) {
		if (!editable || !onupdatesetting) return;
		inlineDraft = initial;
		inlineEditing = true;
	}

	function commitInlineEdit(key: string) {
		if (!inlineEditing) return;
		inlineEditing = false;
		onupdatesetting?.(node.id, key, inlineDraft);
	}
</script>

{#if !node.hidden || editable}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={rootNodeEl}
		data-node-id={node.id}
		data-node-type={node.type}
		style={combinedStyle}
		draggable={editable && !inlineEditing}
		onclick={handleSelect}
		onkeydown={handleKeyDown}
		ondragstart={handleDragStart}
		ondragover={handleDragOver}
		ondragleave={handleDragLeave}
		ondrop={handleDrop}
		class={cn(
			classAttr,
			animClasses,
			node.type === 'nav_menu' &&
				String(node.settings.layout ?? 'horizontal') === 'horizontal' &&
				Boolean(node.settings.showMobileDrawer ?? true) &&
				(editable && previewDevice === 'mobile' ? 'order-last' : 'order-last sm:order-0'),
			editable && 'relative transition-shadow',
			editable &&
				!isSelected &&
				!isDragTarget &&
				'hover:outline hover:outline-primary/50 hover:outline-dashed',
			isSelected && 'ring-2 ring-primary ring-offset-1',
			isDragTarget && 'bg-primary/5 ring-2 ring-blue-500',
			editable && (node.hidden || isHiddenOnDevice) && 'opacity-40'
		)}
	>
		{#if editable && isHiddenOnDevice}
			<span
				class="pointer-events-none absolute top-1 right-1 z-20 rounded bg-muted/90 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
			>
				Disembunyikan ({previewDevice})
			</span>
		{/if}
		{#if node.type === 'container'}
			{#if node.children.length === 0 && editable}
				<div
					class="flex min-h-20 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border p-4 text-center"
				>
					<span class="text-xs text-muted-foreground">Container kosong (tarik elemen ke sini)</span>
					<Button
						type="button"
						variant="outline"
						size="xs"
						onclick={(e) => {
							e.stopPropagation();
							onaddchild?.(node.id);
						}}
					>
						<Plus class="size-3" aria-hidden="true" />
						Tambah ke Container
					</Button>
				</div>
			{:else}
				{#each node.children as child, childIdx (child.id)}
					<BuilderNodeRenderer
						node={child}
						{editable}
						{selectedId}
						{previewDevice}
						parentId={node.id}
						index={childIdx}
						{onselect}
						{onselectsubitem}
						{onaddchild}
						{ondropnode}
						{onupdatesetting}
					/>
				{/each}
			{/if}
		{:else if node.type === 'heading'}
			{@const tag = String(node.settings.tag ?? 'h2')}
			{@const text = String(node.settings.text ?? '')}
			{#if inlineEditing}
				<input
					type="text"
					bind:value={inlineDraft}
					onblur={() => commitInlineEdit('text')}
					onkeydown={(e) => {
						if (e.key === 'Enter') {
							e.preventDefault();
							commitInlineEdit('text');
						} else if (e.key === 'Escape') {
							inlineEditing = false;
						}
					}}
					onclick={(e) => e.stopPropagation()}
					class="font-inherit w-full rounded border border-primary bg-background/90 px-2 py-1 text-inherit outline-none"
				/>
			{:else}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					ondblclick={(e) => {
						if (!editable) return;
						e.stopPropagation();
						startInlineEdit(text);
					}}
					title={editable ? 'Klik 2x untuk edit langsung' : undefined}
				>
					{#if tag === 'h1'}
						<h1 class="tracking-tight text-balance">{text}</h1>
					{:else if tag === 'h3'}
						<h3 class="tracking-tight">{text}</h3>
					{:else if tag === 'h4'}
						<h4 class="tracking-tight">{text}</h4>
					{:else}
						<h2 class="tracking-tight text-balance">{text}</h2>
					{/if}
				</div>
			{/if}
		{:else if node.type === 'text_editor'}
			{@const htmlVal = String(node.settings.html ?? '')}
			{#if inlineEditing}
				<div class="space-y-1.5">
					<textarea
						rows={4}
						bind:value={inlineDraft}
						onclick={(e) => e.stopPropagation()}
						onkeydown={(e) => {
							if (e.key === 'Escape') inlineEditing = false;
						}}
						class="w-full rounded border border-primary bg-background p-2 text-xs text-foreground outline-none"
					></textarea>
					<div class="flex justify-end gap-1.5">
						<Button
							type="button"
							variant="ghost"
							size="xs"
							onclick={(e) => {
								e.stopPropagation();
								inlineEditing = false;
							}}
						>
							Batal
						</Button>
						<Button
							type="button"
							size="xs"
							onclick={(e) => {
								e.stopPropagation();
								commitInlineEdit('html');
							}}
						>
							Terapkan
						</Button>
					</div>
				</div>
			{:else}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="kb-prose text-foreground"
					ondblclick={(e) => {
						if (!editable) return;
						e.stopPropagation();
						startInlineEdit(htmlVal);
					}}
					title={editable ? 'Klik 2x untuk edit konten' : undefined}
				>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html htmlVal}
				</div>
			{/if}
		{:else if node.type === 'image'}
			{@const url = String(node.settings.url ?? '')}
			{@const alt = String(node.settings.alt ?? '')}
			{@const caption = String(node.settings.caption ?? '')}
			{@const fit = String(node.settings.objectFit ?? 'cover')}
			{@const pos = String(node.settings.objectPosition ?? 'center')}
			{#if url}
				<figure class="space-y-1.5">
					<img
						src={url}
						{alt}
						class="w-full rounded-md"
						style:object-fit={fit}
						style:object-position={pos}
					/>
					{#if caption}
						<figcaption class="text-center text-xs text-muted-foreground">{caption}</figcaption>
					{/if}
				</figure>
			{:else if editable}
				<div
					class="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
				>
					Image (pilih gambar di panel kanan)
				</div>
			{/if}
		{:else if node.type === 'button'}
			{@const label = String(node.settings.label ?? 'Tombol')}
			{@const href = String(node.settings.href ?? '/')}
			{@const variant =
				(node.settings.variant as 'default' | 'outline' | 'secondary' | 'ghost') ?? 'default'}
			{@const newTab = Boolean(node.settings.newTab)}
			<Button
				href={editable ? undefined : href}
				{variant}
				target={!editable && newTab ? '_blank' : undefined}
				rel={!editable && newTab ? 'noopener noreferrer' : undefined}
				class="min-h-10 px-4"
			>
				{label}
			</Button>
		{:else if node.type === 'icon'}
			{@const iconKey = String(node.settings.name ?? 'layers')}
			{@const IconComp = getBuilderIconComponent(iconKey)}
			{@const size = Number(node.settings.size ?? 24)}
			<span class="inline-flex items-center justify-center">
				<IconComp {size} aria-hidden="true" />
			</span>
		{:else if node.type === 'divider'}
			{@const lineStyle = String(node.settings.lineStyle ?? 'solid')}
			{@const thickness = String(node.settings.thickness ?? '1px')}
			<hr
				class="w-full border-border"
				style:border-top-style={lineStyle}
				style:border-top-width={thickness}
			/>
		{:else if node.type === 'spacer'}
			{@const height = String(node.settings.height ?? '2rem')}
			<div
				style:height
				class={editable ? 'w-full border border-dashed border-border/50' : 'w-full'}
				aria-hidden="true"
			></div>
		{:else if node.type === 'video'}
			{@const embed = toSafeVideoEmbed(String(node.settings.url ?? ''))}
			{@const ratio = String(node.settings.aspectRatio ?? '16/9')}
			{#if embed.kind === 'iframe'}
				<div
					class="w-full overflow-hidden rounded-lg border border-border"
					style:aspect-ratio={ratio}
				>
					<iframe
						src={embed.src}
						title={node.label ?? 'Video'}
						class="h-full w-full"
						allowfullscreen
						loading="lazy"
					></iframe>
				</div>
			{:else if embed.kind === 'video'}
				<video
					src={embed.src}
					controls
					class="w-full rounded-lg border border-border"
					style:aspect-ratio={ratio}
				>
					<track kind="captions" />
				</video>
			{:else if editable}
				<div
					class="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
				>
					Video (masukkan URL YouTube, Vimeo, atau MP4 di panel kanan)
				</div>
			{/if}
		{:else if node.type === 'html'}
			<div class="kb-prose text-foreground">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html String(node.settings.code ?? '')}
			</div>
		{:else if node.type === 'icon_box'}
			{@const IconComp = getBuilderIconComponent(String(node.settings.icon ?? 'sparkles'))}
			{@const iconSize = Number(node.settings.iconSize ?? 28)}
			{@const title = String(node.settings.title ?? '')}
			{@const description = String(node.settings.description ?? '')}
			{@const href = String(node.settings.href ?? '').trim()}
			<div class="space-y-2.5">
				<div class="inline-flex rounded-lg bg-primary/10 p-2.5 text-primary">
					<IconComp size={iconSize} aria-hidden="true" />
				</div>
				{#if title}
					<h3 class="text-base font-semibold tracking-tight text-foreground">
						{#if href && !editable}
							<a {href} class="hover:underline">{title}</a>
						{:else}
							{title}
						{/if}
					</h3>
				{/if}
				{#if description}
					<p class="text-sm leading-relaxed text-muted-foreground">{description}</p>
				{/if}
			</div>
		{:else if node.type === 'image_box'}
			{@const imageUrl = String(node.settings.imageUrl ?? '')}
			{@const title = String(node.settings.title ?? '')}
			{@const description = String(node.settings.description ?? '')}
			{@const href = String(node.settings.href ?? '').trim()}
			{@const ctaLabel = String(node.settings.ctaLabel ?? '').trim()}
			{@const stylePreset = String(node.settings.stylePreset ?? 'simple')}
			{@const hoverEffect = String(node.settings.hoverEffect ?? 'zoom')}
			{@const ratio = String(node.settings.aspectRatio ?? '4/3')}
			{@const textAlign = String(node.settings.textAlign ?? 'center')}
			{@const alignClass =
				textAlign === 'left' ? 'text-left' : textAlign === 'right' ? 'text-right' : 'text-center'}
			{@const imgHoverClass =
				hoverEffect === 'zoom'
					? 'transition-transform duration-300 group-hover:scale-105'
					: hoverEffect === 'blur'
						? 'transition-all duration-300 group-hover:scale-105 group-hover:blur-[2px]'
						: ''}
			{@const boxHoverClass =
				hoverEffect === 'bounce' ? 'transition-transform duration-300 hover:-translate-y-1.5' : ''}
			{#if stylePreset === 'vertical'}
				<div
					class={cn(
						'group grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-card shadow-xs sm:grid-cols-2',
						boxHoverClass
					)}
				>
					<div class="relative overflow-hidden bg-muted" style:aspect-ratio={ratio}>
						{#if imageUrl}
							<img
								src={imageUrl}
								alt={title}
								class={cn('h-full w-full object-cover', imgHoverClass)}
							/>
						{:else if editable}
							<div
								class="flex h-full w-full items-center justify-center text-xs text-muted-foreground"
							>
								Pilih gambar di panel kanan
							</div>
						{/if}
					</div>
					<div class={cn('flex flex-col justify-center space-y-2 p-5', alignClass)}>
						{#if title}
							<h3 class="text-base font-semibold tracking-tight text-foreground">{title}</h3>
						{/if}
						{#if description}
							<p class="text-sm leading-relaxed text-muted-foreground">{description}</p>
						{/if}
						{#if ctaLabel || (href && !editable)}
							<div class="pt-1">
								<a
									href={editable ? undefined : href || '#'}
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex items-center rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
								>
									{ctaLabel || 'Selengkapnya'}
								</a>
							</div>
						{/if}
					</div>
				</div>
			{:else if stylePreset === 'circle'}
				<div
					class={cn(
						'group relative mx-auto aspect-square max-w-xs overflow-hidden rounded-full bg-muted shadow-sm',
						boxHoverClass
					)}
				>
					{#if imageUrl}
						<img
							src={imageUrl}
							alt={title}
							class={cn('h-full w-full object-cover', imgHoverClass)}
						/>
					{:else if editable}
						<div
							class="flex h-full w-full items-center justify-center text-xs text-muted-foreground"
						>
							Pilih gambar
						</div>
					{/if}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-5 text-center text-white"
					>
						{#if title}
							<h3 class="text-base font-bold tracking-wide uppercase">{title}</h3>
						{/if}
						{#if description}
							<p class="mt-1 text-xs text-white/85">{description}</p>
						{/if}
						{#if ctaLabel}
							<a
								href={editable ? undefined : href || '#'}
								onclick={(e) => editable && e.preventDefault()}
								class="mt-2.5 inline-flex items-center rounded-full border border-white/80 px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-white hover:text-neutral-900"
							>
								{ctaLabel}
							</a>
						{/if}
					</div>
				</div>
			{:else if stylePreset === 'overlay' || stylePreset === 'shade'}
				<div
					class={cn(
						'group relative overflow-hidden rounded-xl border border-border bg-muted shadow-xs',
						boxHoverClass
					)}
					style:aspect-ratio={ratio}
				>
					{#if imageUrl}
						<img
							src={imageUrl}
							alt={title}
							class={cn('h-full w-full object-cover', imgHoverClass)}
						/>
					{:else if editable}
						<div
							class="flex h-full w-full items-center justify-center text-xs text-muted-foreground"
						>
							Pilih gambar di panel kanan
						</div>
					{/if}
					<div
						class={cn(
							'absolute inset-0 flex flex-col p-5 text-white',
							alignClass,
							stylePreset === 'overlay'
								? 'justify-center bg-black/50'
								: 'justify-end bg-linear-to-t from-black/80 via-black/30 to-transparent'
						)}
					>
						{#if title}
							<h3 class="text-base font-bold tracking-tight">{title}</h3>
						{/if}
						{#if description}
							<p class="mt-1 text-xs leading-relaxed text-white/85">{description}</p>
						{/if}
						{#if ctaLabel}
							<div class="mt-2.5">
								<a
									href={editable ? undefined : href || '#'}
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex items-center rounded border border-white/80 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white hover:text-neutral-900"
								>
									{ctaLabel}
								</a>
							</div>
						{/if}
					</div>
				</div>
			{:else if stylePreset === 'badge' || stylePreset === 'label' || stylePreset === 'push'}
				<div class={cn('group relative overflow-visible', boxHoverClass)}>
					<div
						class="overflow-hidden rounded-xl border border-border bg-muted"
						style:aspect-ratio={ratio}
					>
						{#if imageUrl}
							<img
								src={imageUrl}
								alt={title}
								class={cn('h-full w-full object-cover', imgHoverClass)}
							/>
						{:else if editable}
							<div
								class="flex h-full w-full items-center justify-center text-xs text-muted-foreground"
							>
								Pilih gambar di panel kanan
							</div>
						{/if}
					</div>
					<div
						class={cn(
							'relative z-10 space-y-1 bg-card text-card-foreground',
							alignClass,
							stylePreset === 'badge'
								? 'mx-0 -mt-10 border-y border-border/80 bg-card/95 px-4 py-3 backdrop-blur-xs'
								: stylePreset === 'label'
									? 'mx-auto -mt-14 w-4/5 rounded-lg border border-border px-4 py-3 shadow-md'
									: 'mx-4 -mt-8 rounded-lg border border-border px-4 py-3.5 shadow-md'
						)}
					>
						{#if title}
							<h3 class="text-sm font-semibold tracking-tight text-foreground">
								{#if href && !editable}
									<a {href} class="hover:underline">{title}</a>
								{:else}
									{title}
								{/if}
							</h3>
						{/if}
						{#if description}
							<p class="text-xs leading-relaxed text-muted-foreground">{description}</p>
						{/if}
						{#if ctaLabel}
							<a
								href={editable ? undefined : href || '#'}
								onclick={(e) => editable && e.preventDefault()}
								class="inline-block pt-1 text-xs font-semibold text-primary hover:underline"
							>
								{ctaLabel}
							</a>
						{/if}
					</div>
				</div>
			{:else}
				<div
					class={cn(
						'group overflow-hidden rounded-xl border border-border bg-card shadow-xs',
						boxHoverClass
					)}
				>
					<div class="overflow-hidden bg-muted" style:aspect-ratio={ratio}>
						{#if imageUrl}
							<img
								src={imageUrl}
								alt={title}
								class={cn('h-full w-full object-cover', imgHoverClass)}
							/>
						{:else if editable}
							<div
								class="flex h-full w-full items-center justify-center border-b border-dashed border-border text-xs text-muted-foreground"
							>
								Pilih gambar di panel kanan
							</div>
						{/if}
					</div>
					<div class={cn('space-y-1.5 p-4', alignClass)}>
						{#if title}
							<h3 class="text-base font-semibold tracking-tight text-foreground">
								{#if href && !editable}
									<a {href} class="hover:underline">{title}</a>
								{:else}
									{title}
								{/if}
							</h3>
						{/if}
						{#if description}
							<p class="text-sm leading-relaxed text-muted-foreground">{description}</p>
						{/if}
						{#if ctaLabel}
							<a
								href={editable ? undefined : href || '#'}
								onclick={(e) => editable && e.preventDefault()}
								class="inline-block pt-1 text-xs font-semibold text-primary hover:underline"
							>
								{ctaLabel}
							</a>
						{/if}
					</div>
				</div>
			{/if}
		{:else if node.type === 'testimonial'}
			{@const quote = String(node.settings.quote ?? '')}
			{@const authorName = String(node.settings.authorName ?? '')}
			{@const authorRole = String(node.settings.authorRole ?? '')}
			{@const rating = Math.max(1, Math.min(5, Number(node.settings.rating ?? 5)))}
			<blockquote class="space-y-3 bg-card">
				<div class="flex items-center gap-0.5 text-amber-500">
					{#each Array.from({ length: rating }, (_, i) => i) as idx (idx)}
						<Star class="size-4 fill-current" aria-hidden="true" />
					{/each}
				</div>
				{#if quote}
					<p class="text-sm leading-relaxed text-foreground">"{quote}"</p>
				{/if}
				{#if authorName || authorRole}
					<footer class="text-xs">
						{#if authorName}
							<p class="font-semibold text-foreground">{authorName}</p>
						{/if}
						{#if authorRole}
							<p class="text-muted-foreground">{authorRole}</p>
						{/if}
					</footer>
				{/if}
			</blockquote>
		{:else if node.type === 'counter'}
			{@const prefix = String(node.settings.prefix ?? '')}
			{@const numVal = String(node.settings.number ?? '0')}
			{@const suffix = String(node.settings.suffix ?? '')}
			{@const label = String(node.settings.label ?? '')}
			<div class="space-y-1">
				<p class="text-3xl font-bold tracking-tight text-foreground tabular-nums sm:text-4xl">
					{prefix}{numVal}{suffix}
				</p>
				{#if label}
					<p class="text-xs font-medium text-muted-foreground">{label}</p>
				{/if}
			</div>
		{:else if node.type === 'progress_bar'}
			{@const title = String(node.settings.title ?? '')}
			{@const pct = Math.max(0, Math.min(100, Number(node.settings.percentage ?? 0)))}
			{@const showPct = Boolean(node.settings.showPercentage ?? true)}
			<div class="space-y-1.5">
				<div class="flex items-center justify-between text-xs font-medium">
					<span>{title}</span>
					{#if showPct}
						<span class="text-muted-foreground tabular-nums">{pct}%</span>
					{/if}
				</div>
				<div class="h-2.5 w-full overflow-hidden rounded-full bg-muted">
					<div class="h-full rounded-full bg-primary transition-all" style:width={`${pct}%`}></div>
				</div>
			</div>
		{:else if node.type === 'accordion'}
			{@const items = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{ title?: string; content?: string }>)
				: []}
			<div class="divide-y divide-border rounded-lg border border-border bg-card">
				{#each items as item, idx (idx)}
					{@const isOpen = openAccordionIndex === idx}
					<div>
						<button
							type="button"
							onclick={(e) => {
								if (editable) e.stopPropagation();
								openAccordionIndex = isOpen ? null : idx;
							}}
							class="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium text-foreground hover:bg-muted/40"
						>
							<span>{item.title ?? ''}</span>
							<ChevronDown
								class={cn(
									'size-4 shrink-0 text-muted-foreground transition-transform',
									isOpen && 'rotate-180'
								)}
								aria-hidden="true"
							/>
						</button>
						{#if isOpen}
							<div
								class="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground"
							>
								{item.content ?? ''}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{:else if node.type === 'tabs'}
			{@const items = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{ label?: string; content?: string }>)
				: []}
			{@const currentTab = items[activeTabIndex] ?? items[0]}
			<div class="rounded-lg border border-border bg-card">
				<div class="flex flex-wrap border-b border-border bg-muted/30 px-2 pt-2">
					{#each items as item, idx (idx)}
						<button
							type="button"
							onclick={(e) => {
								if (editable) e.stopPropagation();
								activeTabIndex = idx;
							}}
							class={cn(
								'rounded-t-md px-3 py-2 text-xs font-medium transition-colors',
								activeTabIndex === idx
									? 'border border-b-0 border-border bg-card text-foreground'
									: 'text-muted-foreground hover:text-foreground'
							)}
						>
							{item.label ?? ''}
						</button>
					{/each}
				</div>
				{#if currentTab}
					<div class="p-4 text-sm leading-relaxed text-muted-foreground">
						{currentTab.content ?? ''}
					</div>
				{/if}
			</div>
		{:else if node.type === 'gallery'}
			{@const cols = Math.max(1, Math.min(6, Number(node.settings.columns ?? 3)))}
			{@const images = Array.isArray(node.settings.images)
				? (node.settings.images as Array<{ url?: string; alt?: string }>)
				: []}
			{#if images.length === 0 && editable}
				<div
					class="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
				>
					Gallery kosong (tambahkan gambar di panel kanan)
				</div>
			{:else}
				<div class="grid gap-3" style:grid-template-columns={`repeat(${cols}, minmax(0, 1fr))`}>
					{#each images as img, idx (idx)}
						<div class="aspect-square overflow-hidden rounded-md border border-border bg-muted">
							{#if img.url}
								<img src={img.url} alt={img.alt ?? ''} class="h-full w-full object-cover" />
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{:else if node.type === 'hero'}
			{@const eyebrow = String(node.settings.eyebrow ?? '')}
			{@const title = String(node.settings.title ?? '')}
			{@const subtitle = String(node.settings.subtitle ?? '')}
			{@const primaryLabel = String(node.settings.primaryLabel ?? '')}
			{@const primaryHref = String(node.settings.primaryHref ?? '/')}
			{@const secondaryLabel = String(node.settings.secondaryLabel ?? '')}
			{@const secondaryHref = String(node.settings.secondaryHref ?? '/')}
			{@const bgUrl = String(node.settings.backgroundImage ?? '').trim()}
			{@const bgPos = String(node.settings.backgroundPosition ?? 'center')}
			{@const align = String(node.settings.align ?? 'center')}
			{@const minHeight = String(node.settings.minHeight ?? '380px')}
			<section
				style:min-height={minHeight}
				style:background-image={bgUrl ? `url("${bgUrl.replace(/"/g, '')}")` : undefined}
				style:background-position={bgPos}
				class={cn(
					'relative flex w-full flex-col justify-center overflow-hidden bg-muted bg-cover px-6 py-12 sm:px-12',
					align === 'center' ? 'items-center text-center' : 'items-start text-left'
				)}
			>
				{#if bgUrl}
					<div class="absolute inset-0 bg-background/70 backdrop-blur-[1px]"></div>
				{/if}
				<div class="relative z-10 max-w-2xl space-y-4">
					{#if eyebrow}
						<p class="text-xs font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
					{/if}
					{#if title}
						<h1 class="text-3xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">
							{title}
						</h1>
					{/if}
					{#if subtitle}
						<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">{subtitle}</p>
					{/if}
					{#if primaryLabel || secondaryLabel}
						<div
							class={cn(
								'flex flex-wrap gap-3 pt-2',
								align === 'center' ? 'justify-center' : 'justify-start'
							)}
						>
							{#if primaryLabel}
								<Button href={editable ? undefined : primaryHref}>{primaryLabel}</Button>
							{/if}
							{#if secondaryLabel}
								<Button variant="outline" href={editable ? undefined : secondaryHref}>
									{secondaryLabel}
								</Button>
							{/if}
						</div>
					{/if}
				</div>
			</section>
		{:else if node.type === 'slider'}
			{@const slides = Array.isArray(node.settings.slides)
				? (node.settings.slides as Array<{ imageUrl?: string; title?: string; caption?: string }>)
				: []}
			{@const ratio = String(node.settings.aspectRatio ?? '16/9')}
			{@const showArrows = Boolean(node.settings.showArrows ?? true)}
			{@const showDots = Boolean(node.settings.showDots ?? true)}
			{@const pauseOnHover = Boolean(node.settings.pauseOnHover ?? true)}
			{@const safeIndex = slides.length > 0 ? activeSlideIndex % slides.length : 0}
			{@const currentSlide = slides[safeIndex]}
			{#if slides.length === 0 && editable}
				<div
					class="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground"
				>
					Image Slider kosong (tambahkan slide di panel kanan)
				</div>
			{:else if currentSlide}
				<div
					role="region"
					aria-label="Image slider"
					onmouseenter={() => {
						if (pauseOnHover) sliderPaused = true;
					}}
					onmouseleave={() => {
						sliderPaused = false;
					}}
					class="relative w-full overflow-hidden border border-border bg-muted"
					style:aspect-ratio={ratio}
				>
					{#if currentSlide.imageUrl}
						<img
							src={currentSlide.imageUrl}
							alt={currentSlide.title ?? `Slide ${safeIndex + 1}`}
							class="h-full w-full object-cover"
						/>
					{:else}
						<div
							class="flex h-full w-full items-center justify-center bg-muted/80 text-xs text-muted-foreground"
						>
							Slide {safeIndex + 1} (belum ada gambar)
						</div>
					{/if}

					{#if currentSlide.title || currentSlide.caption}
						<div
							class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/40 to-transparent p-5 text-white"
						>
							{#if currentSlide.title}
								<h3 class="text-base font-semibold sm:text-lg">{currentSlide.title}</h3>
							{/if}
							{#if currentSlide.caption}
								<p class="mt-0.5 text-xs text-white/85 sm:text-sm">{currentSlide.caption}</p>
							{/if}
						</div>
					{/if}

					{#if slides.length > 1 && showArrows}
						<button
							type="button"
							aria-label="Slide sebelumnya"
							onclick={(e) => {
								if (editable) e.stopPropagation();
								activeSlideIndex = (safeIndex - 1 + slides.length) % slides.length;
							}}
							class="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-background/80 p-1.5 text-foreground shadow-sm hover:bg-background"
						>
							<ChevronLeft class="size-4" aria-hidden="true" />
						</button>
						<button
							type="button"
							aria-label="Slide berikutnya"
							onclick={(e) => {
								if (editable) e.stopPropagation();
								activeSlideIndex = (safeIndex + 1) % slides.length;
							}}
							class="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-background/80 p-1.5 text-foreground shadow-sm hover:bg-background"
						>
							<ChevronRight class="size-4" aria-hidden="true" />
						</button>
					{/if}
					{#if slides.length > 1 && showDots}
						<div class="absolute right-3 bottom-3 flex items-center gap-1.5">
							{#each slides as _, idx (idx)}
								<button
									type="button"
									aria-label={`Pilih slide ${idx + 1}`}
									onclick={(e) => {
										if (editable) e.stopPropagation();
										activeSlideIndex = idx;
									}}
									class={cn(
										'size-2 rounded-full transition-all',
										idx === safeIndex ? 'w-4 bg-white' : 'bg-white/50 hover:bg-white/80'
									)}
								></button>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		{:else if node.type === 'site_brand'}
			{@const brandText =
				String(node.settings.brandText ?? '').trim() ||
				page.data.settings?.siteName ||
				'KarsaBuilder'}
			{@const logoUrl = String(node.settings.logoUrl ?? '').trim()}
			{@const tagline = String(node.settings.tagline ?? '').trim()}
			{@const href = String(node.settings.href ?? '/').trim() || '/'}
			{@const logoHeight = String(node.settings.logoHeight ?? '28px').trim() || '28px'}
			{@const brandFontSize = String(node.settings.fontSize ?? node.styles?.fontSize ?? '').trim()}
			{@const textColor = String(node.settings.textColor ?? node.styles?.color ?? '').trim()}
			<a
				href={editable ? undefined : href}
				onclick={(e) => {
					if (editable) e.preventDefault();
				}}
				class="inline-flex items-center gap-2.5 text-foreground no-underline transition-opacity hover:opacity-85"
				style:color={textColor || undefined}
			>
				{#if logoUrl}
					<img
						src={logoUrl}
						alt={brandText}
						class="w-auto object-contain"
						style:height={logoHeight}
					/>
				{/if}
				<span class="flex flex-col leading-tight">
					<span
						class="text-sm font-semibold tracking-tight"
						style:font-size={brandFontSize || undefined}
					>
						{brandText}
					</span>
					{#if tagline}
						<span class="text-[11px] opacity-75">{tagline}</span>
					{/if}
				</span>
			</a>
		{:else if node.type === 'nav_menu'}
			{@const source = String(node.settings.source ?? 'header')}
			{@const layout = String(node.settings.layout ?? 'horizontal')}
			{@const align = String(node.settings.align ?? 'left')}
			{@const gap = String(node.settings.gap ?? '1.25rem')}
			{@const showThemeToggle = Boolean(node.settings.showThemeToggle ?? false)}
			{@const showMobileDrawer = Boolean(node.settings.showMobileDrawer ?? true)}
			{@const showDrawerAccount = Boolean(node.settings.showDrawerAccount ?? source === 'header')}
			{@const showDrawerThemeToggle = Boolean(
				node.settings.showDrawerThemeToggle ?? source === 'header'
			)}
			{@const drawerPosition = String(node.settings.drawerPosition ?? 'right')}
			{@const linkColor = String(node.settings.linkColor ?? '').trim()}
			{@const navFontSize = String(node.settings.fontSize ?? node.styles?.fontSize ?? '').trim()}
			{@const isMobilePreview = editable && previewDevice === 'mobile'}
			{@const cmsItems =
				source === 'header'
					? ((page.data.headerNav as Array<{ label: string; href: string }> | undefined) ?? [])
					: source === 'footer'
						? ((page.data.footerNav as Array<{ label: string; href: string }> | undefined) ?? [])
						: []}
			{@const customItems = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{ label?: string; href?: string }>)
				: []}
			{@const navItems =
				source === 'custom'
					? customItems
					: cmsItems.length > 0
						? cmsItems
						: source === 'header'
							? [
									{ label: 'Beranda', href: '/' },
									{ label: 'Katalog', href: '/shop' },
									{ label: 'Cek Pesanan', href: '/shop/order' },
									{ label: 'Blog', href: '/blog' }
								]
							: [
									{ label: 'Kebijakan Privasi', href: '/privacy-policy' },
									{ label: 'Syarat & Ketentuan', href: '/terms' },
									{ label: 'Disclaimer', href: '/disclaimer' }
								]}
			{@const justifyClass =
				align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}
			<div class="relative">
				<nav
					aria-label="Navigasi"
					class={cn(
						'items-center',
						layout === 'vertical' ? 'flex-col items-start' : 'flex-row flex-wrap',
						layout === 'horizontal' && showMobileDrawer
							? isMobilePreview || isHiddenOnDevice
								? 'hidden'
								: 'hidden sm:flex'
							: 'flex',
						justifyClass
					)}
					style:gap
				>
					{#each navItems as item, idx (idx)}
						<a
							href={editable ? undefined : item.href || '/'}
							onclick={(e) => {
								if (editable) e.preventDefault();
							}}
							class={cn(
								'inline-flex min-h-10 items-center font-medium text-muted-foreground transition-colors hover:text-foreground sm:min-h-0',
								!navFontSize && 'text-sm',
								!editable && page.url.pathname === item.href && 'text-foreground'
							)}
							style:color={linkColor || undefined}
							style:font-size={navFontSize || undefined}
						>
							{item.label || 'Menu'}
						</a>
					{/each}
					{#if showThemeToggle}
						<ThemeToggle />
					{/if}
				</nav>

				{#if layout === 'horizontal' && showMobileDrawer}
					<div
						class={cn(
							'items-center justify-end gap-1.5',
							isMobilePreview ? 'flex' : 'flex sm:hidden'
						)}
					>
						{#if showThemeToggle}
							<ThemeToggle />
						{/if}
						<button
							type="button"
							aria-label={mobileNavOpen ? 'Tutup menu' : 'Buka menu'}
							aria-expanded={mobileNavOpen}
							onclick={(e) => {
								if (editable) e.stopPropagation();
								mobileNavOpen = !mobileNavOpen;
							}}
							class="inline-flex size-11 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted"
						>
							{#if mobileNavOpen}
								<X class="size-5" aria-hidden="true" />
							{:else}
								<Menu class="size-5" aria-hidden="true" />
							{/if}
						</button>
					</div>
					{#if mobileNavOpen}
						<div
							class="fixed inset-0 z-50 flex {drawerPosition === 'left'
								? 'justify-start'
								: 'justify-end'}"
						>
							<button
								type="button"
								aria-label="Tutup drawer navigasi"
								onclick={() => (mobileNavOpen = false)}
								class="fixed inset-0 bg-black/45"
							></button>
							<div
								class="relative z-10 flex h-full w-72 max-w-[82vw] flex-col border-border bg-background p-5 shadow-xl {drawerPosition ===
								'left'
									? 'border-r'
									: 'border-l'}"
							>
								<div class="flex items-center justify-between border-b border-border pb-3">
									<span class="text-sm font-semibold text-foreground">
										{page.data.settings?.siteName ?? 'Menu'}
									</span>
									<button
										type="button"
										aria-label="Tutup menu"
										onclick={() => (mobileNavOpen = false)}
										class="inline-flex size-8 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted"
									>
										<X class="size-4" aria-hidden="true" />
									</button>
								</div>
								<div class="mt-4 flex flex-col gap-1">
									{#each navItems as item, idx (idx)}
										<a
											href={editable ? undefined : item.href || '/'}
											onclick={(e) => {
												if (editable) e.preventDefault();
												mobileNavOpen = false;
											}}
											class="rounded-md px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
										>
											{item.label || 'Menu'}
										</a>
									{/each}
								</div>
								{#if showDrawerAccount || showDrawerThemeToggle}
									{@const drawerUserEmail = page.data.auth?.userEmail ?? null}
									{@const drawerHasAdmin =
										Array.isArray(page.data.auth?.permissions) &&
										page.data.auth.permissions.length > 0}
									{@const drawerAccountHref = !drawerUserEmail
										? '/login'
										: drawerHasAdmin
											? '/admin'
											: '/account'}
									{@const drawerAccountLabel = !drawerUserEmail
										? 'Masuk'
										: drawerHasAdmin
											? 'Dashboard'
											: 'Akun Saya'}
									<div class="mt-auto flex flex-col gap-2.5 border-t border-border pt-4">
										{#if showDrawerAccount}
											<Button
												href={editable ? undefined : drawerAccountHref}
												onclick={(e) => {
													if (editable) e.preventDefault();
													mobileNavOpen = false;
												}}
												variant="outline"
												class="w-full justify-start gap-2"
											>
												<User class="size-4" aria-hidden="true" />
												{drawerAccountLabel}
											</Button>
										{/if}
										{#if showDrawerThemeToggle}
											<div
												class="flex items-center justify-between rounded-md border border-border px-3 py-2"
											>
												<span class="text-sm font-medium text-foreground">Tema Tampilan</span>
												<ThemeToggle />
											</div>
										{/if}
									</div>
								{/if}
							</div>
						</div>
					{/if}
				{/if}
			</div>
		{:else if node.type === 'theme_toggle'}
			{@const showLabel = Boolean(node.settings.showLabel ?? false)}
			{@const labelText = String(node.settings.labelText ?? 'Tema')}
			<div
				role="presentation"
				class="inline-flex items-center gap-2"
				onclick={(e) => {
					if (editable) e.stopPropagation();
				}}
			>
				<ThemeToggle />
				{#if showLabel && labelText}
					<span class="text-xs font-medium text-foreground">{labelText}</span>
				{/if}
			</div>
		{:else if node.type === 'account_menu'}
			{@const userEmail = page.data.auth?.userEmail ?? null}
			{@const hasAdminAccess =
				Array.isArray(page.data.auth?.permissions) && page.data.auth.permissions.length > 0}
			{@const loginLabel = String(node.settings.loginLabel ?? 'Masuk')}
			{@const loginHref = String(node.settings.loginHref ?? '/login')}
			{@const dashboardLabel = String(node.settings.dashboardLabel ?? 'Dashboard')}
			{@const dashboardHref = String(node.settings.dashboardHref ?? '/admin')}
			{@const targetHref = !userEmail ? loginHref : hasAdminAccess ? dashboardHref : '/account'}
			{@const targetLabel = !userEmail ? loginLabel : hasAdminAccess ? dashboardLabel : 'Akun Saya'}
			{@const variant = String(node.settings.variant ?? 'outline') as
				'default' | 'outline' | 'ghost'}
			{@const showIcon = Boolean(node.settings.showIcon ?? true)}
			<Button
				href={editable ? undefined : targetHref}
				onclick={(e) => {
					if (editable) e.preventDefault();
				}}
				{variant}
				size="sm"
				class="min-h-10 sm:min-h-0"
			>
				{#if showIcon}
					<User class="size-3.5" aria-hidden="true" />
				{/if}
				{targetLabel}
			</Button>
		{:else if node.type === 'search_box'}
			{@const placeholder = String(node.settings.placeholder ?? 'Cari artikel...')}
			{@const actionPath = String(node.settings.actionPath ?? '/blog')}
			{@const paramName = String(node.settings.paramName ?? 'q')}
			{@const boxWidth = String(node.settings.width ?? '180px')}
			<form
				action={actionPath}
				method="get"
				onsubmit={(e) => {
					if (editable) e.preventDefault();
				}}
				class={cn(
					'flex items-center gap-1.5 rounded-md border border-input bg-background text-foreground shadow-xs',
					boxWidth === '100%' ? 'py-1 pr-1 pl-3' : 'px-2.5 py-1'
				)}
				style:width={boxWidth}
			>
				{#if boxWidth !== '100%'}
					<Search class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
				{/if}
				<input
					type="search"
					name={paramName}
					{placeholder}
					aria-label={placeholder}
					disabled={editable}
					class="h-7 w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
				/>
				{#if boxWidth === '100%'}
					<button
						type="submit"
						aria-label="Cari"
						disabled={editable}
						class="inline-flex h-7 shrink-0 items-center justify-center rounded bg-primary px-3 text-primary-foreground transition-opacity hover:opacity-90"
					>
						<Search class="size-3.5" aria-hidden="true" />
					</button>
				{/if}
			</form>
		{:else if node.type === 'announcement_ticker'}
			{@const items = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{ text?: string; href?: string }>).filter((it) =>
						Boolean(it.text?.trim())
					)
				: []}
			{@const animation = String(node.settings.animation ?? 'slide-up')}
			{@const fontSize = String(node.settings.fontSize ?? '12px')}
			{@const textColor = String(node.settings.textColor ?? '').trim()}
			{@const align = String(node.settings.align ?? 'left')}
			{@const safeIndex = items.length > 0 ? tickerIndex % items.length : 0}
			{@const current = items[safeIndex]}
			{@const reducedMotion =
				typeof window !== 'undefined' &&
				window.matchMedia('(prefers-reduced-motion: reduce)').matches}
			{@const dur = reducedMotion ? 0 : 260}
			<div
				class={cn(
					'overflow-hidden',
					align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
				)}
				style:font-size={fontSize}
				style:color={textColor || undefined}
				onmouseenter={() => (tickerPaused = true)}
				onmouseleave={() => (tickerPaused = false)}
			>
				{#if items.length === 0 && editable}
					<span class="text-xs opacity-70">Rotating Text kosong (tambah pesan di panel kanan)</span>
				{:else if current}
					{#key safeIndex}
						<div
							in:fly={{
								y: animation === 'slide-up' ? 10 : 0,
								x: animation === 'slide-left' ? 16 : 0,
								duration: animation === 'fade' ? 0 : dur
							}}
							class="inline-block"
						>
							{#if animation === 'fade'}
								<div in:fade={{ duration: dur }}>
									{#if current.href}
										<a
											href={editable ? undefined : current.href}
											onclick={(e) => {
												if (editable) e.preventDefault();
											}}
											class="underline-offset-4 hover:underline"
										>
											{current.text}
										</a>
									{:else}
										<span>{current.text}</span>
									{/if}
								</div>
							{:else if current.href}
								<a
									href={editable ? undefined : current.href}
									onclick={(e) => {
										if (editable) e.preventDefault();
									}}
									class="underline-offset-4 hover:underline"
								>
									{current.text}
								</a>
							{:else}
								<span>{current.text}</span>
							{/if}
						</div>
					{/key}
				{/if}
			</div>
		{:else if node.type === 'cart_button'}
			{@const label = String(node.settings.label ?? 'Keranjang')}
			{@const showLabel = Boolean(node.settings.showLabel ?? false)}
			{@const href = String(node.settings.href ?? '/cart')}
			{@const variant = String(node.settings.variant ?? 'outline') as
				'default' | 'outline' | 'ghost'}
			<Button
				href={editable ? undefined : href}
				onclick={(e) => {
					if (editable) e.preventDefault();
				}}
				{variant}
				size="sm"
				class="min-h-10 sm:min-h-0"
			>
				<ShoppingCart class="size-3.5" aria-hidden="true" />
				{#if showLabel && label}
					<span>{label}</span>
				{/if}
				<span class="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold">
					{editable ? 0 : cartStore.count}
				</span>
			</Button>
		{:else if node.type === 'price_table'}
			{@const title = String(node.settings.title ?? 'Paket Profesional')}
			{@const subtitle = String(node.settings.subtitle ?? '')}
			{@const price = String(node.settings.price ?? 'Rp 499rb')}
			{@const period = String(node.settings.period ?? '/bulan')}
			{@const badge = String(node.settings.badge ?? '')}
			{@const featured = Boolean(node.settings.featured ?? false)}
			{@const features = Array.isArray(node.settings.features)
				? (node.settings.features as string[])
				: []}
			{@const ctaLabel = String(node.settings.ctaLabel ?? 'Pilih Paket')}
			{@const ctaHref = String(node.settings.ctaHref ?? '#')}
			<div
				class={cn(
					'relative flex h-full flex-col rounded-xl border bg-card p-6 text-card-foreground shadow-sm transition-shadow',
					featured ? 'border-primary shadow-md ring-2 ring-primary/20' : 'border-border'
				)}
			>
				{#if badge}
					<span
						class="absolute -top-3 right-5 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground"
					>
						{badge}
					</span>
				{/if}
				<div class="space-y-1.5">
					<h3 class="text-lg font-semibold text-foreground">{title}</h3>
					{#if subtitle}
						<p class="text-xs text-muted-foreground">{subtitle}</p>
					{/if}
				</div>
				<div class="my-5 flex items-baseline gap-1 border-b border-border pb-5">
					<span class="text-3xl font-bold tracking-tight text-foreground">{price}</span>
					{#if period}
						<span class="text-sm text-muted-foreground">{period}</span>
					{/if}
				</div>
				<ul class="mb-6 flex-1 space-y-2.5 text-sm text-muted-foreground">
					{#each features as feat, i (i)}
						<li class="flex items-start gap-2">
							<Check class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
							<span>{feat}</span>
						</li>
					{/each}
				</ul>
				<Button
					href={editable ? undefined : ctaHref || undefined}
					variant={featured ? 'default' : 'outline'}
					class="w-full"
					onclick={(e) => {
						if (editable) e.preventDefault();
					}}
				>
					{ctaLabel}
				</Button>
			</div>
		{:else if node.type === 'countdown'}
			{@const title = String(node.settings.title ?? '')}
			{@const targetDate = String(node.settings.targetDate ?? '2027-01-01T00:00')}
			{@const expiredText = String(node.settings.expiredText ?? 'Promo telah berakhir.')}
			{@const styleVariant = String(node.settings.styleVariant ?? 'clock')}
			{@const colorScheme = String(node.settings.colorScheme ?? 'dark')}
			{@const size = String(node.settings.size ?? 'md')}
			{@const align = String(node.settings.align ?? 'center')}
			{@const fontFamily = String(node.settings.fontFamily ?? 'mono')}
			{@const numberFontSize = String(node.settings.numberFontSize ?? '').trim()}
			{@const labelFontSize = String(node.settings.labelFontSize ?? '').trim()}
			{@const titleFontSize = String(node.settings.titleFontSize ?? '').trim()}
			{@const titleColor = String(node.settings.titleColor ?? '').trim()}
			{@const titleWeight = String(node.settings.titleWeight ?? '600').trim()}
			{@const showDays = Boolean(node.settings.showDays ?? true)}
			{@const showSeconds = Boolean(node.settings.showSeconds ?? true)}
			{@const cd = computeCountdown(targetDate, nowMs)}
			{@const displayHours = showDays ? cd.hours : cd.days * 24 + cd.hours}
			{@const fontClass =
				fontFamily === 'mono'
					? 'font-mono'
					: fontFamily === 'serif'
						? 'font-serif'
						: fontFamily === 'sans'
							? 'font-sans'
							: ''}
			{@const numStyle = numberFontSize ? `font-size: ${numberFontSize};` : ''}
			{@const lblStyle = labelFontSize ? `font-size: ${labelFontSize};` : ''}
			{@const ttlStyle = [
				titleFontSize ? `font-size: ${titleFontSize}` : '',
				titleColor ? `color: ${titleColor}` : '',
				titleWeight ? `font-weight: ${titleWeight}` : ''
			]
				.filter(Boolean)
				.join('; ')}
			<div
				class={cn(
					'space-y-3',
					align === 'left' ? 'text-left' : align === 'right' ? 'text-right' : 'text-center'
				)}
			>
				{#if editable && inlineEditing}
					<input
						type="text"
						bind:value={inlineDraft}
						onblur={() => commitInlineEdit('title')}
						onkeydown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								commitInlineEdit('title');
							} else if (e.key === 'Escape') {
								inlineEditing = false;
							}
						}}
						onclick={(e) => e.stopPropagation()}
						class="w-full rounded border border-primary bg-background/90 px-2 py-1 text-xs font-semibold text-foreground outline-none"
					/>
				{:else if title}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<p
						ondblclick={(e) => {
							if (!editable) return;
							e.stopPropagation();
							startInlineEdit(title);
						}}
						title={editable ? 'Klik 2x untuk edit teks langsung' : undefined}
						class="text-xs font-semibold tracking-wider text-muted-foreground uppercase {editable
							? 'cursor-text'
							: ''}"
						style={ttlStyle}
					>
						{title}
					</p>
				{/if}
				{#if cd.expired}
					<div
						class="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm font-medium text-muted-foreground"
					>
						{expiredText}
					</div>
				{:else if styleVariant === 'text'}
					<p
						class={cn(
							'font-medium tracking-wide',
							fontClass,
							size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm',
							colorScheme === 'primary'
								? 'text-primary'
								: colorScheme === 'light'
									? 'text-neutral-900 dark:text-neutral-100'
									: 'text-foreground'
						)}
						style={numStyle}
					>
						{#if showDays}{cd.days} hari ·
						{/if}{padTwo(displayHours)} jam · {padTwo(cd.minutes)} menit{#if showSeconds}
							· {padTwo(cd.seconds)} detik{/if}
					</p>
				{:else if styleVariant === 'inline'}
					<div
						class={cn(
							'inline-flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-lg font-bold text-foreground',
							fontClass,
							align === 'left'
								? 'justify-start'
								: align === 'right'
									? 'justify-end'
									: 'justify-center'
						)}
						style={numStyle}
					>
						{#if showDays}
							<span>{cd.days}h</span>
							<span class="text-muted-foreground">:</span>
						{/if}
						<span>{padTwo(displayHours)}j</span>
						<span class="text-muted-foreground">:</span>
						<span>{padTwo(cd.minutes)}m</span>
						{#if showSeconds}
							<span class="text-muted-foreground">:</span>
							<span>{padTwo(cd.seconds)}d</span>
						{/if}
					</div>
				{:else}
					<div
						class={cn(
							'flex flex-wrap items-center gap-2.5',
							align === 'left'
								? 'justify-start'
								: align === 'right'
									? 'justify-end'
									: 'justify-center'
						)}
					>
						{#if showDays}
							<div
								class={cn(
									'rounded-md text-center transition-colors',
									size === 'sm'
										? 'min-w-14 px-2.5 py-2'
										: size === 'lg'
											? 'min-w-24 px-4 py-4'
											: 'min-w-18 px-3 py-3',
									colorScheme === 'primary'
										? 'bg-primary text-primary-foreground shadow-xs'
										: colorScheme === 'light'
											? 'border border-border bg-white text-neutral-900 shadow-xs'
											: colorScheme === 'transparent'
												? 'bg-transparent text-inherit'
												: 'border border-neutral-800 bg-neutral-900 text-white shadow-xs'
								)}
							>
								<div
									class={cn(
										'leading-none font-bold',
										fontClass,
										size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-4xl' : 'text-2xl'
									)}
									style={numStyle}
								>
									{cd.days}
								</div>
								<div class="mt-1 text-[10px] tracking-wider uppercase opacity-75" style={lblStyle}>
									Hari
								</div>
							</div>
						{/if}
						<div
							class={cn(
								'rounded-md text-center transition-colors',
								size === 'sm'
									? 'min-w-14 px-2.5 py-2'
									: size === 'lg'
										? 'min-w-24 px-4 py-4'
										: 'min-w-18 px-3 py-3',
								colorScheme === 'primary'
									? 'bg-primary text-primary-foreground shadow-xs'
									: colorScheme === 'light'
										? 'border border-border bg-white text-neutral-900 shadow-xs'
										: colorScheme === 'transparent'
											? 'bg-transparent text-inherit'
											: 'border border-neutral-800 bg-neutral-900 text-white shadow-xs'
							)}
						>
							<div
								class={cn(
									'leading-none font-bold',
									fontClass,
									size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-4xl' : 'text-2xl'
								)}
								style={numStyle}
							>
								{padTwo(displayHours)}
							</div>
							<div class="mt-1 text-[10px] tracking-wider uppercase opacity-75" style={lblStyle}>
								Jam
							</div>
						</div>
						<div
							class={cn(
								'rounded-md text-center transition-colors',
								size === 'sm'
									? 'min-w-14 px-2.5 py-2'
									: size === 'lg'
										? 'min-w-24 px-4 py-4'
										: 'min-w-18 px-3 py-3',
								colorScheme === 'primary'
									? 'bg-primary text-primary-foreground shadow-xs'
									: colorScheme === 'light'
										? 'border border-border bg-white text-neutral-900 shadow-xs'
										: colorScheme === 'transparent'
											? 'bg-transparent text-inherit'
											: 'border border-neutral-800 bg-neutral-900 text-white shadow-xs'
							)}
						>
							<div
								class={cn(
									'leading-none font-bold',
									fontClass,
									size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-4xl' : 'text-2xl'
								)}
								style={numStyle}
							>
								{padTwo(cd.minutes)}
							</div>
							<div class="mt-1 text-[10px] tracking-wider uppercase opacity-75" style={lblStyle}>
								Menit
							</div>
						</div>
						{#if showSeconds}
							<div
								class={cn(
									'rounded-md text-center transition-colors',
									size === 'sm'
										? 'min-w-14 px-2.5 py-2'
										: size === 'lg'
											? 'min-w-24 px-4 py-4'
											: 'min-w-18 px-3 py-3',
									colorScheme === 'primary'
										? 'bg-primary text-primary-foreground shadow-xs'
										: colorScheme === 'light'
											? 'border border-border bg-white text-neutral-900 shadow-xs'
											: colorScheme === 'transparent'
												? 'bg-transparent text-inherit'
												: 'border border-neutral-800 bg-neutral-900 text-white shadow-xs'
								)}
							>
								<div
									class={cn(
										'leading-none font-bold',
										fontClass,
										size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-4xl' : 'text-2xl'
									)}
									style={numStyle}
								>
									{padTwo(cd.seconds)}
								</div>
								<div class="mt-1 text-[10px] tracking-wider uppercase opacity-75" style={lblStyle}>
									Detik
								</div>
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{:else if node.type === 'contact_form'}
			{@const title = String(node.settings.title ?? 'Hubungi Kami')}
			{@const description = String(node.settings.description ?? '')}
			{@const submitLabel = String(node.settings.submitLabel ?? 'Kirim Pesan')}
			{@const fields = resolveContactFormFields()}
			<form
				onsubmit={handleContactFormSubmit}
				class="space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs"
			>
				{#if title || description}
					<div class="space-y-1">
						{#if title}
							<h3 class="text-lg font-semibold text-foreground">{title}</h3>
						{/if}
						{#if description}
							<p class="text-sm text-muted-foreground">{description}</p>
						{/if}
					</div>
				{/if}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each fields as field (field.id)}
						<div class={cn('space-y-1', field.width === 'half' ? '' : 'sm:col-span-2')}>
							{#if field.type === 'checkbox'}
								<label class="flex cursor-pointer items-center gap-2 pt-1 text-sm text-foreground">
									<input
										type="checkbox"
										required={field.required}
										checked={formValues[field.id] === true}
										onchange={(e) => {
											formValues = { ...formValues, [field.id]: e.currentTarget.checked };
										}}
										class="size-4 rounded border-input accent-primary"
									/>
									<span>
										{field.label}
										{#if field.required}<span class="text-destructive">*</span>{/if}
									</span>
								</label>
							{:else}
								<label for="cf-{node.id}-{field.id}" class="block text-xs font-medium text-foreground">
									{field.label}
									{#if field.required}<span class="text-destructive">*</span>{/if}
								</label>
								{#if field.type === 'textarea'}
									<textarea
										id="cf-{node.id}-{field.id}"
										rows={4}
										required={field.required}
										value={String(formValues[field.id] ?? '')}
										oninput={(e) => {
											formValues = { ...formValues, [field.id]: e.currentTarget.value };
										}}
										placeholder={field.placeholder || ''}
										class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
									></textarea>
								{:else if field.type === 'select'}
									{@const opts = String(field.options ?? '')
										.split(',')
										.map((s) => s.trim())
										.filter(Boolean)}
									<select
										id="cf-{node.id}-{field.id}"
										required={field.required}
										value={String(formValues[field.id] ?? '')}
										onchange={(e) => {
											formValues = { ...formValues, [field.id]: e.currentTarget.value };
										}}
										class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary"
									>
										<option value="">{field.placeholder || 'Pilih salah satu...'}</option>
										{#each opts as opt (opt)}
											<option value={opt}>{opt}</option>
										{/each}
									</select>
								{:else}
									<input
										id="cf-{node.id}-{field.id}"
										type={field.type}
										required={field.required}
										value={String(formValues[field.id] ?? '')}
										oninput={(e) => {
											formValues = { ...formValues, [field.id]: e.currentTarget.value };
										}}
										placeholder={field.placeholder || ''}
										class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary"
									/>
								{/if}
							{/if}
						</div>
					{/each}
				</div>
				{#if !editable && page.data.turnstileSiteKey}
					<Turnstile siteKey={page.data.turnstileSiteKey} resetKey={formTurnstileReset} />
				{/if}
				{#if formFeedback}
					<div
						class={cn(
							'rounded-md border px-3 py-2 text-xs',
							formStatus === 'error'
								? 'border-destructive/40 bg-destructive/10 text-destructive'
								: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
						)}
					>
						{formFeedback}
					</div>
				{/if}
				<Button type="submit" disabled={formStatus === 'submitting'} class="w-full sm:w-auto">
					{formStatus === 'submitting' ? 'Mengirim...' : submitLabel}
				</Button>
			</form>
		{:else if node.type === 'team_member'}
			{@const name = String(node.settings.name ?? 'Nama Anggota')}
			{@const role = String(node.settings.role ?? 'Jabatan')}
			{@const bio = String(node.settings.bio ?? '')}
			{@const imageUrl = String(node.settings.imageUrl ?? '')}
			{@const email = String(node.settings.email ?? '')}
			{@const linkedinUrl = String(node.settings.linkedinUrl ?? '')}
			{@const instagramUrl = String(node.settings.instagramUrl ?? '')}
			{@const websiteUrl = String(node.settings.websiteUrl ?? '')}
			{@const layout = String(node.settings.layout ?? 'card')}
			<div
				class={cn(
					'flex flex-col overflow-hidden transition-colors',
					layout === 'card' ? 'rounded-xl border border-border bg-card shadow-xs' : 'bg-transparent'
				)}
			>
				<div
					class={cn(
						'aspect-square w-full overflow-hidden bg-muted',
						layout === 'minimal' ? 'rounded-xl' : ''
					)}
				>
					{#if imageUrl}
						<img
							src={imageUrl}
							alt={name}
							loading="lazy"
							decoding="async"
							class="h-full w-full object-cover"
						/>
					{:else}
						<div class="flex h-full w-full items-center justify-center text-muted-foreground">
							<User class="size-14 opacity-40" aria-hidden="true" />
						</div>
					{/if}
				</div>
				<div class={cn('space-y-2', layout === 'card' ? 'p-5' : 'pt-4')}>
					<div>
						<h3 class="text-base font-semibold text-foreground">{name}</h3>
						<p class="text-xs font-medium text-primary">{role}</p>
					</div>
					{#if bio}
						<p class="text-sm leading-relaxed text-muted-foreground">{bio}</p>
					{/if}
					{#if email || linkedinUrl || instagramUrl || websiteUrl}
						<div class="flex flex-wrap items-center gap-2 pt-1">
							{#if email}
								<a
									href={editable ? undefined : `mailto:${email}`}
									aria-label="Email {name}"
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									<Mail class="size-3.5" aria-hidden="true" />
								</a>
							{/if}
							{#if linkedinUrl}
								<a
									href={editable ? undefined : linkedinUrl}
									target="_blank"
									rel="noopener noreferrer"
									aria-label="LinkedIn {name}"
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									<svg
										class="size-3.5"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path
											d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
										/><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" />
									</svg>
								</a>
							{/if}
							{#if instagramUrl}
								<a
									href={editable ? undefined : instagramUrl}
									target="_blank"
									rel="noopener noreferrer"
									aria-label="Instagram {name}"
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									<svg
										class="size-3.5"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path
											d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"
										/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
									</svg>
								</a>
							{/if}
							{#if websiteUrl}
								<a
									href={editable ? undefined : websiteUrl}
									target="_blank"
									rel="noopener noreferrer"
									aria-label="Website {name}"
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									<Globe class="size-3.5" aria-hidden="true" />
								</a>
							{/if}
						</div>
					{/if}
				</div>
			</div>
		{:else if node.type === 'message_box'}
			{@const variant = String(node.settings.variant ?? 'cta_dark')}
			{@const title = String(node.settings.title ?? '')}
			{@const message = String(node.settings.message ?? '')}
			{@const dismissible = Boolean(node.settings.dismissible ?? false)}
			{@const ctaLabel = String(node.settings.ctaLabel ?? '')}
			{@const ctaHref = String(node.settings.ctaHref ?? '')}
			{@const backgroundImage = String(node.settings.backgroundImage ?? '')}
			{@const isCtaMode =
				variant === 'cta_dark' || variant === 'cta_light' || variant === 'cta_image'}
			{#if !messageDismissed || editable}
				{#if isCtaMode}
					<div
						class={cn(
							'relative flex flex-col gap-4 overflow-hidden rounded-lg px-6 py-5 sm:flex-row sm:items-center sm:justify-between',
							variant === 'cta_light'
								? 'border border-border bg-muted text-foreground'
								: 'bg-neutral-800 text-white dark:bg-neutral-900'
						)}
					>
						{#if variant === 'cta_image' && backgroundImage}
							<img
								src={backgroundImage}
								alt=""
								class="absolute inset-0 h-full w-full object-cover"
							/>
							<div class="absolute inset-0 bg-black/60"></div>
						{/if}
						<div class="relative z-10 flex-1 space-y-1">
							{#if title}
								<p class="text-base font-bold tracking-wide uppercase sm:text-lg">{title}</p>
							{/if}
							{#if message}
								<p
									class={cn(
										'text-sm leading-relaxed',
										variant === 'cta_light' ? 'text-muted-foreground' : 'text-white/90'
									)}
								>
									{message}
								</p>
							{/if}
						</div>
						<div class="relative z-10 flex shrink-0 items-center gap-3">
							{#if ctaLabel}
								<a
									href={editable ? undefined : ctaHref || '#'}
									onclick={(e) => editable && e.preventDefault()}
									class={cn(
										'inline-flex items-center justify-center rounded-full border-2 px-5 py-2 text-xs font-bold tracking-wider uppercase transition-colors',
										variant === 'cta_light'
											? 'border-foreground text-foreground hover:bg-foreground hover:text-background'
											: 'border-white text-white hover:bg-white hover:text-neutral-900'
									)}
								>
									{ctaLabel}
								</a>
							{/if}
							{#if dismissible}
								<button
									type="button"
									aria-label="Tutup pesan"
									onclick={() => {
										if (!editable) messageDismissed = true;
									}}
									class="rounded p-1 opacity-70 transition-opacity hover:opacity-100"
								>
									<X class="size-4" aria-hidden="true" />
								</button>
							{/if}
						</div>
					</div>
				{:else}
					<div
						role="status"
						class={cn(
							'flex flex-col gap-3 rounded-xl border px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between',
							variant === 'success'
								? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
								: variant === 'warning'
									? 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
									: variant === 'danger'
										? 'border-destructive/40 bg-destructive/10 text-destructive'
										: 'border-primary/30 bg-primary/10 text-foreground'
						)}
					>
						<div class="flex items-start gap-3">
							{#if variant === 'success'}
								<CheckCircle2
									class="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
									aria-hidden="true"
								/>
							{:else if variant === 'warning'}
								<AlertTriangle
									class="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
									aria-hidden="true"
								/>
							{:else if variant === 'danger'}
								<AlertCircle class="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
							{:else}
								<Info class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
							{/if}
							<div class="space-y-1">
								{#if title}
									<p class="font-semibold">{title}</p>
								{/if}
								{#if message}
									<p class="text-xs leading-relaxed opacity-90">{message}</p>
								{/if}
							</div>
						</div>
						<div class="flex shrink-0 items-center gap-2">
							{#if ctaLabel && ctaHref}
								<a
									href={editable ? undefined : ctaHref}
									onclick={(e) => editable && e.preventDefault()}
									class="inline-flex items-center gap-1 rounded-full border border-current px-3.5 py-1 text-xs font-semibold transition-opacity hover:opacity-80"
								>
									{ctaLabel}
									<ExternalLink class="size-3" aria-hidden="true" />
								</a>
							{/if}
							{#if dismissible}
								<button
									type="button"
									aria-label="Tutup pesan"
									onclick={() => {
										if (!editable) messageDismissed = true;
									}}
									class="rounded p-1 opacity-70 transition-opacity hover:opacity-100"
								>
									<X class="size-4" aria-hidden="true" />
								</button>
							{/if}
						</div>
					</div>
				{/if}
			{/if}
		{:else if node.type === 'social_icons'}
			{@const mode = String(node.settings.mode ?? 'follow')}
			{@const align = String(node.settings.align ?? 'left')}
			{@const styleVariant = String(node.settings.styleVariant ?? 'circle')}
			{@const size = String(node.settings.size ?? 'md')}
			{@const items = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{ platform: string; url: string; label: string }>)
				: []}
			<div
				class={cn(
					'flex flex-wrap items-center gap-2',
					align === 'center'
						? 'justify-center'
						: align === 'right'
							? 'justify-end'
							: 'justify-start'
				)}
			>
				{#each items as item, idx (idx)}
					{@const targetUrl =
						mode === 'share' ? buildShareHref(item.platform, item.url) : item.url || '#'}
					<a
						href={editable ? undefined : targetUrl}
						target={editable ? undefined : '_blank'}
						rel="noopener noreferrer"
						aria-label={item.label || item.platform}
						title={item.label || item.platform}
						onclick={(e) => editable && e.preventDefault()}
						class={cn(
							'inline-flex items-center justify-center transition-colors',
							size === 'sm' ? 'size-10 sm:size-8' : size === 'lg' ? 'size-11' : 'size-11 sm:size-9',
							styleVariant === 'circle'
								? 'rounded-full border border-border bg-card text-foreground hover:border-primary hover:text-primary'
								: styleVariant === 'rounded'
									? 'rounded-lg border border-border bg-card text-foreground hover:border-primary hover:text-primary'
									: 'rounded-md text-muted-foreground hover:bg-muted hover:text-foreground'
						)}
					>
						{#if item.platform === 'instagram'}
							<svg
								class="size-4"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path
									d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"
								/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
							</svg>
						{:else if item.platform === 'youtube'}
							<svg
								class="size-4"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path
									d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
								/><path d="m10 15 5-3-5-3v6Z" />
							</svg>
						{:else if item.platform === 'linkedin'}
							<svg
								class="size-4"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path
									d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
								/><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" />
							</svg>
						{:else if item.platform === 'whatsapp'}
							<MessageCircle class="size-4" aria-hidden="true" />
						{:else if item.platform === 'website'}
							<Globe class="size-4" aria-hidden="true" />
						{:else}
							<Share2 class="size-4" aria-hidden="true" />
						{/if}
					</a>
				{/each}
				{#if mode === 'share'}
					<button
						type="button"
						onclick={async () => {
							if (editable || typeof navigator === 'undefined') return;
							try {
								await navigator.clipboard.writeText(window.location.href);
								copiedShareUrl = true;
								setTimeout(() => (copiedShareUrl = false), 2000);
							} catch {
								// ignore clipboard error
							}
						}}
						class="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
					>
						{copiedShareUrl ? 'Tautan Disalin' : 'Salin Link'}
					</button>
				{/if}
			</div>
		{:else if node.type === 'map'}
			{@const query = String(node.settings.query ?? 'Monas, Jakarta')}
			{@const zoom = Number(node.settings.zoom ?? 14)}
			{@const height = String(node.settings.height ?? '320px')}
			{@const caption = String(node.settings.caption ?? '')}
			<figure class="overflow-hidden rounded-xl border border-border bg-card">
				{#if query.trim()}
					<iframe
						title="Peta {query}"
						src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${Math.min(20, Math.max(1, zoom))}&output=embed`}
						style={`width: 100%; height: ${height}; border: 0;`}
						loading="lazy"
						referrerpolicy="no-referrer-when-downgrade"
					></iframe>
				{:else}
					<div
						style={`height: ${height};`}
						class="flex flex-col items-center justify-center gap-2 bg-muted/40 text-xs text-muted-foreground"
					>
						<MapPin class="size-6 opacity-50" aria-hidden="true" />
						<span>Masukkan alamat atau koordinat peta</span>
					</div>
				{/if}
				{#if caption}
					<figcaption class="border-t border-border px-4 py-2 text-xs text-muted-foreground">
						{caption}
					</figcaption>
				{/if}
			</figure>
		{:else if node.type === 'banner_grid'}
			{@const columns = Math.min(6, Math.max(1, Number(node.settings.columns ?? 3)))}
			{@const gap = String(node.settings.gap ?? '0.75rem')}
			{@const cardHeight = String(node.settings.cardHeight ?? '210px')}
			{@const rounded = String(node.settings.rounded ?? 'lg')}
			{@const items = Array.isArray(node.settings.items)
				? (node.settings.items as Array<{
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
			<div
				class={cn(
					'grid grid-flow-dense grid-cols-1',
					columns === 2
						? 'md:grid-cols-2'
						: columns === 4
							? 'sm:grid-cols-2 lg:grid-cols-4'
							: columns === 5
								? 'sm:grid-cols-2 lg:grid-cols-5'
								: columns === 6
									? 'sm:grid-cols-3 lg:grid-cols-6'
									: 'md:grid-cols-3'
				)}
				style={`gap: ${gap}; grid-auto-rows: minmax(${cardHeight}, auto);`}
			>
				{#each items as item, idx (idx)}
					{@const colSpan = Math.min(columns, Math.max(1, Number(item.colSpan ?? 1)))}
					{@const rowSpan = Math.min(4, Math.max(1, Number(item.rowSpan ?? 1)))}
					{@const textPos = String(item.textPosition ?? 'bottom-left')}
					{@const overlay = String(item.overlay ?? 'dark')}
					<div
						role="presentation"
						draggable={editable}
						ondragstart={(e) => {
							if (!editable) return;
							e.stopPropagation();
							draggingBannerIdx = idx;
							e.dataTransfer?.setData('application/x-karsa-banner-item', String(idx));
						}}
						ondragover={(e) => {
							if (!editable || draggingBannerIdx === null) return;
							e.preventDefault();
							e.stopPropagation();
							dragOverBannerIdx = idx;
						}}
						ondrop={(e) => {
							if (!editable || draggingBannerIdx === null) return;
							e.preventDefault();
							e.stopPropagation();
							const fromIdx = draggingBannerIdx;
							draggingBannerIdx = null;
							dragOverBannerIdx = null;
							if (fromIdx === idx || fromIdx < 0 || fromIdx >= items.length) return;
							const next = [...items];
							const [moved] = next.splice(fromIdx, 1);
							next.splice(idx, 0, moved);
							onupdatesetting?.(node.id, 'items', next);
							onselect?.(node.id);
							onselectsubitem?.(node.id, idx);
						}}
						ondragend={() => {
							draggingBannerIdx = null;
							dragOverBannerIdx = null;
						}}
						onclick={(e) => {
							if (!editable) return;
							e.stopPropagation();
							onselect?.(node.id);
							onselectsubitem?.(node.id, idx);
						}}
						class={cn(
							'group relative flex flex-col overflow-hidden border border-border bg-muted p-5 shadow-xs transition-all',
							editable
								? 'cursor-grab hover:ring-2 hover:ring-primary/60 active:cursor-grabbing'
								: '',
							editable && dragOverBannerIdx === idx && draggingBannerIdx !== idx
								? 'scale-[0.99] ring-2 ring-primary'
								: '',
							editable && draggingBannerIdx === idx ? 'opacity-60' : '',
							rounded === 'none' ? 'rounded-none' : rounded === 'sm' ? 'rounded-md' : 'rounded-xl',
							overlay === 'light' ? 'text-neutral-900' : 'text-white',
							textPos === 'top-left'
								? 'items-start justify-start text-left'
								: textPos === 'top-center'
									? 'items-center justify-start text-center'
									: textPos === 'center'
										? 'items-center justify-center text-center'
										: textPos === 'bottom-center'
											? 'items-center justify-end text-center'
											: textPos === 'bottom-right'
												? 'items-end justify-end text-right'
												: 'items-start justify-end text-left',
							colSpan === 2
								? 'md:col-span-2'
								: colSpan === 3
									? 'md:col-span-3'
									: colSpan === 4
										? 'md:col-span-4'
										: colSpan === 5
											? 'md:col-span-5'
											: colSpan === 6
												? 'md:col-span-6'
												: '',
							rowSpan === 2
								? 'md:row-span-2'
								: rowSpan === 3
									? 'md:row-span-3'
									: rowSpan === 4
										? 'md:row-span-4'
										: ''
						)}
						style={`min-height: ${cardHeight};`}
					>
						{#if item.imageUrl}
							<img
								src={item.imageUrl}
								alt={item.title}
								class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
							/>
						{/if}
						{#if overlay !== 'none'}
							<div
								class={cn(
									'absolute inset-0',
									overlay === 'light'
										? 'bg-linear-to-t from-white/85 via-white/45 to-white/25'
										: 'bg-linear-to-t from-black/75 via-black/35 to-black/20'
								)}
							></div>
						{/if}
						{#if editable}
							<button
								type="button"
								onclick={(e) => {
									e.stopPropagation();
									onselect?.(node.id);
									onselectsubitem?.(node.id, idx);
								}}
								class="absolute top-2 left-2 z-20 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white opacity-85 transition-opacity hover:opacity-100"
							>
								Banner #{idx + 1} · Geser / Klik Edit
							</button>
						{/if}
						<div class="relative z-10 max-w-sm space-y-1.5">
							{#if item.badge}
								<span
									class={cn(
										'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs',
										overlay === 'light' ? 'bg-black/10 text-neutral-900' : 'bg-white/20 text-white'
									)}
								>
									{item.badge}
								</span>
							{/if}
							<h3 class="text-lg leading-snug font-bold">{item.title}</h3>
							{#if item.subtitle}
								<p
									class={cn('text-xs', overlay === 'light' ? 'text-neutral-700' : 'text-white/85')}
								>
									{item.subtitle}
								</p>
							{/if}
							{#if item.ctaLabel}
								<a
									href={editable ? undefined : item.href || '#'}
									onclick={(e) => editable && e.preventDefault()}
									class={cn(
										'inline-flex items-center gap-1 pt-1 text-xs font-semibold underline-offset-4 hover:underline',
										overlay === 'light' ? 'text-neutral-900' : 'text-white'
									)}
								>
									{item.ctaLabel}
									<ChevronRight class="size-3.5" aria-hidden="true" />
								</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{:else if node.type === 'lightbox'}
			{@const thumb = String(node.settings.thumbnailUrl ?? '')}
			{@const full = String(node.settings.fullImageUrl ?? '') || thumb}
			{@const alt = String(node.settings.alt ?? 'Pratinjau gambar')}
			{@const title = String(node.settings.title ?? '')}
			{@const caption = String(node.settings.caption ?? '')}
			{@const ratio = String(node.settings.aspectRatio ?? '16/9')}
			<button
				type="button"
				onclick={() => {
					if (!editable && full) lightboxOpen = true;
				}}
				class="group relative block w-full overflow-hidden rounded-xl border border-border bg-muted text-left"
				style={ratio === 'auto' ? '' : `aspect-ratio: ${ratio};`}
			>
				{#if thumb || full}
					<img
						src={thumb || full}
						{alt}
						loading="lazy"
						decoding="async"
						class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
					/>
				{:else}
					<div class="flex h-48 items-center justify-center text-xs text-muted-foreground">
						Pilih gambar untuk Lightbox
					</div>
				{/if}
				<div
					class="absolute inset-0 flex items-end justify-between bg-linear-to-t from-black/60 via-transparent to-transparent p-3 opacity-90"
				>
					<span class="text-xs font-medium text-white">{title || alt}</span>
					<span
						class="inline-flex size-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs"
					>
						<Maximize2 class="size-4" aria-hidden="true" />
					</span>
				</div>
			</button>
			{#if lightboxOpen && full}
				<div
					role="dialog"
					aria-modal="true"
					tabindex="-1"
					class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
					onclick={() => (lightboxOpen = false)}
					onkeydown={(e) => {
						if (e.key === 'Escape') lightboxOpen = false;
					}}
				>
					<div
						class="relative max-h-[90vh] max-w-4xl"
						onclick={(e) => e.stopPropagation()}
						role="presentation"
					>
						<button
							type="button"
							aria-label="Tutup lightbox"
							onclick={() => (lightboxOpen = false)}
							class="absolute -top-10 right-0 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
						>
							<X class="size-5" aria-hidden="true" />
						</button>
						<img
							src={full}
							{alt}
							class="max-h-[82vh] w-auto rounded-lg object-contain shadow-2xl"
						/>
						{#if caption}
							<p class="mt-2 text-center text-xs text-white/85">{caption}</p>
						{/if}
					</div>
				</div>
			{/if}
		{:else if node.type === 'video_button'}
			{@const label = String(node.settings.label ?? 'Tonton Video')}
			{@const videoUrl = String(node.settings.videoUrl ?? '')}
			{@const buttonStyle = String(node.settings.buttonStyle ?? 'solid')}
			{@const size = String(node.settings.size ?? 'md')}
			{@const align = String(node.settings.align ?? 'center')}
			{@const embed = toSafeVideoEmbed(videoUrl)}
			<div
				class={cn(
					'flex',
					align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center'
				)}
			>
				<button
					type="button"
					onclick={() => {
						if (!editable && embed.kind !== 'none') videoModalOpen = true;
					}}
					class={cn(
						'inline-flex items-center gap-3 rounded-full font-medium transition-all',
						size === 'sm'
							? 'px-3.5 py-2 text-xs'
							: size === 'lg'
								? 'px-6 py-3.5 text-base'
								: 'px-5 py-2.5 text-sm',
						buttonStyle === 'outline'
							? 'border border-primary text-primary hover:bg-primary/10'
							: 'bg-primary text-primary-foreground shadow-sm hover:opacity-90'
					)}
				>
					<span
						class={cn(
							'inline-flex items-center justify-center rounded-full bg-current/15',
							size === 'sm' ? 'size-6' : size === 'lg' ? 'size-9' : 'size-7',
							buttonStyle === 'pulse' ? 'animate-pulse' : ''
						)}
					>
						<Play class="size-3.5 fill-current" aria-hidden="true" />
					</span>
					<span>{label}</span>
				</button>
			</div>
			{#if videoModalOpen && embed.kind !== 'none'}
				<div
					role="dialog"
					aria-modal="true"
					tabindex="-1"
					class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
					onclick={() => (videoModalOpen = false)}
					onkeydown={(e) => {
						if (e.key === 'Escape') videoModalOpen = false;
					}}
				>
					<div
						class="relative w-full max-w-3xl"
						onclick={(e) => e.stopPropagation()}
						role="presentation"
					>
						<button
							type="button"
							aria-label="Tutup video"
							onclick={() => (videoModalOpen = false)}
							class="absolute -top-10 right-0 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
						>
							<X class="size-5" aria-hidden="true" />
						</button>
						<div class="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
							{#if embed.kind === 'iframe'}
								<iframe
									src={embed.src}
									title={label}
									class="h-full w-full"
									allow="autoplay; fullscreen"
									allowfullscreen
								></iframe>
							{:else}
								<video src={embed.src} controls autoplay class="h-full w-full">
									<track kind="captions" />
								</video>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		{:else if node.type === 'scroll_to'}
			{@const label = String(node.settings.label ?? 'Gulir ke Bawah')}
			{@const targetId = String(node.settings.targetId ?? 'layanan')}
			{@const variant = String(node.settings.variant ?? 'pill')}
			{@const showArrow = Boolean(node.settings.showArrow ?? true)}
			{@const align = String(node.settings.align ?? 'center')}
			<div
				class={cn(
					'flex',
					align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center'
				)}
			>
				<button
					type="button"
					onclick={() => handleScrollToTarget(targetId)}
					class={cn(
						'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors',
						variant === 'outline'
							? 'border border-border bg-transparent text-foreground hover:bg-muted'
							: variant === 'ghost'
								? 'text-muted-foreground hover:bg-muted hover:text-foreground'
								: 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
					)}
				>
					<span>{label}</span>
					{#if showArrow}
						<ArrowDown class="size-3.5" aria-hidden="true" />
					{/if}
				</button>
			</div>
		{:else if node.type === 'hotspot'}
			{@const imageUrl = String(node.settings.imageUrl ?? '')}
			{@const alt = String(node.settings.alt ?? 'Gambar interaktif hotspot')}
			{@const ratio = String(node.settings.aspectRatio ?? '16/9')}
			{@const spots = Array.isArray(node.settings.spots)
				? (node.settings.spots as Array<{
						x: number;
						y: number;
						title: string;
						description: string;
						price?: string;
						href?: string;
						ctaLabel?: string;
					}>)
				: []}
			<div
				bind:this={hotspotContainerEl}
				class="relative w-full overflow-hidden rounded-xl border border-border bg-muted select-none"
				style={ratio === 'auto' ? '' : `aspect-ratio: ${ratio};`}
			>
				{#if imageUrl}
					<img src={imageUrl} {alt} draggable="false" class="h-full w-full object-cover" />
				{:else}
					<div class="flex h-64 w-full items-center justify-center text-xs text-muted-foreground">
						Pilih gambar untuk menaruh titik Hotspot
					</div>
				{/if}
				{#each spots as spot, idx (idx)}
					{@const isDraggingThis =
						editable && draggingHotspotIndex === idx && draggingHotspotPos !== null}
					{@const posX =
						isDraggingThis && draggingHotspotPos
							? draggingHotspotPos.x
							: Math.min(98, Math.max(2, Number(spot.x ?? 50)))}
					{@const posY =
						isDraggingThis && draggingHotspotPos
							? draggingHotspotPos.y
							: Math.min(98, Math.max(2, Number(spot.y ?? 50)))}
					<div
						class="absolute -translate-x-1/2 -translate-y-1/2"
						style={`left: ${posX}%; top: ${posY}%;`}
					>
						<button
							type="button"
							aria-label={spot.title || `Titik ${idx + 1}`}
							onpointerdown={(e) => startHotspotDrag(e, idx)}
							onclick={() => {
								if (hotspotDidMove) {
									hotspotDidMove = false;
									return;
								}
								activeHotspotIndex = activeHotspotIndex === idx ? null : idx;
							}}
							class={cn(
								'flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow-md transition-transform hover:scale-110',
								editable ? 'cursor-grab touch-none active:cursor-grabbing' : '',
								activeHotspotIndex === idx || isDraggingThis
									? 'scale-110 bg-primary text-primary-foreground'
									: 'bg-black/75 text-white'
							)}
						>
							{idx + 1}
						</button>
						{#if isDraggingThis}
							<span
								class="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-white shadow"
							>
								{posX}%, {posY}%
							</span>
						{/if}
						{#if activeHotspotIndex === idx}
							<div
								class={cn(
									'absolute z-20 mt-2 w-56 rounded-lg border border-border bg-popover p-3 text-left text-popover-foreground shadow-lg',
									Number(spot.x ?? 50) > 60 ? 'right-0' : 'left-1/2 -translate-x-1/2'
								)}
							>
								<div class="flex items-start justify-between gap-2">
									<p class="text-xs font-semibold">{spot.title}</p>
									{#if spot.price}
										<span class="shrink-0 text-xs font-bold text-primary">{spot.price}</span>
									{/if}
								</div>
								{#if spot.description}
									<p class="mt-1 text-[11px] leading-relaxed text-muted-foreground">
										{spot.description}
									</p>
								{/if}
								{#if spot.href}
									<a
										href={editable ? undefined : spot.href}
										onclick={(e) => editable && e.preventDefault()}
										class="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
									>
										{spot.ctaLabel || 'Selengkapnya'}
										<ExternalLink class="size-3" aria-hidden="true" />
									</a>
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/if}
