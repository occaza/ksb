<script lang="ts">
	import { X } from 'lucide-svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';

	let {
		value = '',
		placeholder = '#ffffff atau var(--primary)',
		ariaLabel = 'Pilih warna',
		onchange
	}: {
		value?: string;
		placeholder?: string;
		ariaLabel?: string;
		onchange: (next: string) => void;
	} = $props();

	const BRAND_SWATCHES: Array<{ label: string; value: string; preview: string }> = [
		{ label: 'Brand Primary (Appearance)', value: 'var(--primary)', preview: 'var(--primary)' },
		{ label: 'Brand Primary Text', value: 'var(--primary-foreground)', preview: 'var(--primary-foreground)' },
		{ label: 'Surface / Card', value: 'var(--card)', preview: 'var(--card)' },
		{ label: 'Muted Surface', value: 'var(--muted)', preview: 'var(--muted)' },
		{ label: 'Teks Utama', value: 'var(--foreground)', preview: 'var(--foreground)' },
		{ label: 'Border', value: 'var(--border)', preview: 'var(--border)' },
		{ label: 'Putih (#ffffff)', value: '#ffffff', preview: '#ffffff' },
		{ label: 'Gelap (#111827)', value: '#111827', preview: '#111827' }
	];

	let nativeHex = $derived(/^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : '#111827');
</script>

<div class="space-y-1.5">
	<div class="flex items-center gap-1.5">
		<label
			class="relative flex size-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-input bg-background"
			title="Pilih warna kustom"
		>
			<input
				type="color"
				aria-label={ariaLabel}
				value={nativeHex}
				oninput={(e) => onchange(e.currentTarget.value)}
				class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
			/>
			<span
				class="size-5 rounded-sm border border-border/60"
				style:background-color={value.trim() || 'transparent'}
			></span>
		</label>

		<Input
			class="h-8 flex-1 text-xs"
			{placeholder}
			{value}
			oninput={(e) => onchange(e.currentTarget.value)}
		/>

		{#if value}
			<button
				type="button"
				onclick={() => onchange('')}
				aria-label="Reset warna"
				title="Reset warna"
				class="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground hover:bg-muted hover:text-foreground"
			>
				<X class="size-3.5" aria-hidden="true" />
			</button>
		{/if}
	</div>

	<div class="flex flex-wrap items-center gap-1" role="group" aria-label="Palet warna brand">
		{#each BRAND_SWATCHES as swatch (swatch.value)}
			<button
				type="button"
				title={swatch.label}
				aria-label={swatch.label}
				onclick={() => onchange(swatch.value)}
				class={cn(
					'size-4.5 rounded-sm border border-border transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					value === swatch.value && 'ring-2 ring-primary ring-offset-1'
				)}
				style:background-color={swatch.preview}
			></button>
		{/each}
	</div>
</div>
