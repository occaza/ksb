<script lang="ts">
	import { onMount } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		clientId = '',
		slotId = '',
		variant = 'horizontal',
		preview = false,
		label = 'Slot Iklan',
		class: className = ''
	}: {
		clientId?: string;
		slotId?: string;
		variant?: 'horizontal' | 'sidebar';
		preview?: boolean;
		label?: string;
		class?: string;
	} = $props();

	let active = $derived(Boolean(clientId && slotId));

	onMount(() => {
		if (!active) return;
		try {
			const w = window as unknown as { adsbygoogle?: unknown[] };
			(w.adsbygoogle = w.adsbygoogle || []).push({});
		} catch {
			// Ignore AdSense initialization errors
		}
	});
</script>

{#if active}
	<aside
		aria-label="Iklan"
		class={cn(
			'overflow-hidden rounded-lg border border-border/60 bg-muted/20',
			variant === 'sidebar' ? 'min-h-[250px]' : 'min-h-[100px]',
			className
		)}
	>
		<ins
			class="adsbygoogle block"
			style="display:block"
			data-ad-client={clientId}
			data-ad-slot={slotId}
			data-ad-format={variant === 'sidebar' ? 'vertical' : 'auto'}
			data-full-width-responsive="true"
		></ins>
	</aside>
{:else if preview}
	<aside
		aria-label={`Pratinjau ${label}`}
		class={cn(
			'flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 px-4 text-center text-xs text-muted-foreground',
			variant === 'sidebar' ? 'min-h-[250px]' : 'min-h-[100px]',
			className
		)}
	>
		<span class="font-medium text-foreground/80">Pratinjau {label}</span>
		<span class="text-[11px]">
			{variant === 'sidebar' ? 'Sidebar Vertikal (min 250px)' : 'Banner Responsif (min 100px)'}
		</span>
	</aside>
{/if}
