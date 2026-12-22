<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft, Eye, Laptop, Search, Smartphone, Tablet, X } from 'lucide-svelte';
	import {
		selectPresetHomepage,
		summarizePresetComponents
	} from '#lib/builder/presets/importer.js';
	import { listIndustryPresets, listPresetCategories } from '#lib/builder/presets/registry.js';
	import BuilderNodeRenderer from '#lib/components/builder/BuilderNodeRenderer.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { IndustryPreset } from '#lib/schemas/preset.js';

	let {
		open = $bindable(false),
		docId = 'homepage',
		hasExistingContent = false,
		onapplied
	}: {
		open?: boolean;
		docId?: string;
		hasExistingContent?: boolean;
		onapplied?: () => void;
	} = $props();

	let dialogEl: HTMLDialogElement | undefined = $state();
	let selectedCategory = $state('all');
	let searchQuery = $state('');
	let previewPreset = $state<IndustryPreset | null>(null);
	let viewportMode = $state<'desktop' | 'tablet' | 'mobile'>('desktop');
	let confirmOverwrite = $state(false);
	let applying = $state(false);

	const categories = listPresetCategories();
	const allPresets = listIndustryPresets();

	$effect(() => {
		if (!dialogEl) return;
		if (open && !dialogEl.open) {
			dialogEl.showModal();
		} else if (!open && dialogEl.open) {
			dialogEl.close();
		}
	});

	let filteredPresets = $derived(
		allPresets.filter((p) => {
			const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
			const q = searchQuery.trim().toLowerCase();
			const matchSearch =
				!q ||
				p.name.toLowerCase().includes(q) ||
				p.description.toLowerCase().includes(q) ||
				p.tags.some((t) => t.toLowerCase().includes(q));
			return matchCat && matchSearch;
		})
	);

	function closeModal() {
		open = false;
		previewPreset = null;
		confirmOverwrite = false;
	}

	function getCategoryName(catId: string): string {
		return categories.find((c) => c.id === catId)?.name ?? catId;
	}

	function startPreview(preset: IndustryPreset) {
		previewPreset = preset;
		viewportMode = 'desktop';
		confirmOverwrite = false;
	}
</script>

<dialog
	bind:this={dialogEl}
	onclose={() => {
		open = false;
		previewPreset = null;
		confirmOverwrite = false;
	}}
	aria-label="Preset & Starter Site Library"
	class="m-auto w-[calc(100vw-2rem)] max-w-6xl rounded-xl border border-border bg-background p-0 text-foreground shadow-xl backdrop:bg-foreground/30"
>
	<div class="flex max-h-[88dvh] flex-col">
		<!-- Modal Header -->
		<div class="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
			<div class="flex items-center gap-3">
				{#if previewPreset}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={() => {
							previewPreset = null;
							confirmOverwrite = false;
						}}
					>
						<ArrowLeft class="size-4" aria-hidden="true" />
						Kembali
					</Button>
					<div>
						<h2 class="text-base font-semibold text-foreground">{previewPreset.name}</h2>
						<p class="text-xs text-muted-foreground">{getCategoryName(previewPreset.category)}</p>
					</div>
				{:else}
					<div>
						<h2 class="text-base font-semibold text-foreground">
							Preset &amp; Starter Site Library
						</h2>
						<p class="text-xs text-muted-foreground">
							Pilih jenis website dan desain awal yang dapat diedit penuh di Visual Builder.
						</p>
					</div>
				{/if}
			</div>

			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				onclick={closeModal}
				aria-label="Tutup library preset"
			>
				<X class="size-4" aria-hidden="true" />
			</Button>
		</div>

		{#if previewPreset}
			{@const homeBlueprint = selectPresetHomepage(previewPreset)}
			{@const componentTypes = summarizePresetComponents(previewPreset)}
			<!-- STEP 3 & 4: LIVE REPRESENTATIVE PREVIEW + APPLY -->
			<div class="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-12">
				<div
					class="flex flex-col overflow-hidden border-b border-border bg-muted/30 lg:col-span-8 lg:border-r lg:border-b-0"
				>
					<!-- Responsive Viewport Bar -->
					<div
						class="flex items-center justify-between border-b border-border bg-background px-4 py-2"
					>
						<span class="text-xs font-medium text-muted-foreground">
							Preview: {homeBlueprint.title}
						</span>
						<div class="flex items-center gap-1 rounded-md border border-border p-0.5">
							<button
								type="button"
								onclick={() => (viewportMode = 'desktop')}
								aria-label="Preview Desktop"
								class="rounded-sm px-2 py-1 text-xs {viewportMode === 'desktop'
									? 'bg-primary text-primary-foreground'
									: 'text-muted-foreground hover:text-foreground'}"
							>
								<Laptop class="size-3.5" aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => (viewportMode = 'tablet')}
								aria-label="Preview Tablet"
								class="rounded-sm px-2 py-1 text-xs {viewportMode === 'tablet'
									? 'bg-primary text-primary-foreground'
									: 'text-muted-foreground hover:text-foreground'}"
							>
								<Tablet class="size-3.5" aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => (viewportMode = 'mobile')}
								aria-label="Preview Mobile"
								class="rounded-sm px-2 py-1 text-xs {viewportMode === 'mobile'
									? 'bg-primary text-primary-foreground'
									: 'text-muted-foreground hover:text-foreground'}"
							>
								<Smartphone class="size-3.5" aria-hidden="true" />
							</button>
						</div>
					</div>

					<div class="flex-1 overflow-y-auto p-4 sm:p-6">
						<div
							class="mx-auto rounded-lg border border-border bg-background p-4 transition-all sm:p-6"
							style:max-width={viewportMode === 'mobile'
								? '375px'
								: viewportMode === 'tablet'
									? '768px'
									: '100%'}
						>
							<div class="space-y-4">
								{#each homeBlueprint.documentTree as node (node.id)}
									<BuilderNodeRenderer {node} />
								{/each}
							</div>
						</div>
					</div>
				</div>

				<!-- Preset Details & Apply Sidebar -->
				<div class="flex flex-col justify-between gap-4 overflow-y-auto p-5 lg:col-span-4">
					<div class="space-y-4">
						<div>
							<h3 class="text-sm font-semibold text-foreground">Tentang Desain Ini</h3>
							<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
								{previewPreset.description}
							</p>
						</div>

						<div>
							<h4 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								Halaman dalam Blueprint ({previewPreset.pages.length})
							</h4>
							<ul class="mt-2 space-y-1 text-xs text-foreground">
								{#each previewPreset.pages as p (p.id)}
									<li
										class="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5"
									>
										<span>{p.title}</span>
										<Badge variant="outline">{p.isHomepage ? 'Beranda' : `/${p.slug}`}</Badge>
									</li>
								{/each}
							</ul>
						</div>

						<div>
							<h4 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								Komponen Utama
							</h4>
							<div class="mt-2 flex flex-wrap gap-1.5">
								{#each componentTypes as comp (comp)}
									<Badge variant="outline">{comp}</Badge>
								{/each}
							</div>
						</div>
					</div>

					<div class="space-y-2.5 border-t border-border pt-4">
						{#if hasExistingContent && !confirmOverwrite}
							<Button type="button" class="w-full" onclick={() => (confirmOverwrite = true)}>
								Gunakan untuk Halaman Ini
							</Button>
						{:else}
							{#if hasExistingContent}
								<p
									class="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
								>
									Kanvas saat ini sudah berisi elemen. Terapkan preset akan mengganti isi halaman
									ini.
								</p>
							{/if}
							<form
								method="POST"
								action="?/applyIndustryPreset"
								class="flex flex-col gap-2"
								use:enhance={() => {
									applying = true;
									return async ({ update }) => {
										await update();
										applying = false;
										closeModal();
										onapplied?.();
									};
								}}
							>
								<input type="hidden" name="presetId" value={previewPreset.id} />
								<input type="hidden" name="docId" value={docId} />
								<Button type="submit" class="w-full" disabled={applying}>
									{applying
										? 'Menerapkan...'
										: hasExistingContent
											? 'Konfirmasi & Terapkan'
											: 'Gunakan untuk Halaman Ini'}
								</Button>
								{#if hasExistingContent}
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onclick={() => (confirmOverwrite = false)}
									>
										Batal
									</Button>
								{/if}
							</form>
						{/if}
					</div>
				</div>
			</div>
		{:else}
			<!-- STEP 1 & 2: BROWSE CATEGORIES & PRESET CARDS -->
			<div class="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div class="flex flex-wrap items-center gap-1.5">
						<button
							type="button"
							onclick={() => (selectedCategory = 'all')}
							class="rounded-md border px-2.5 py-1 text-xs font-medium transition-colors {selectedCategory ===
							'all'
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
						>
							Semua ({allPresets.length})
						</button>
						{#each categories as cat (cat.id)}
							{@const count = allPresets.filter((p) => p.category === cat.id).length}
							{#if count > 0}
								<button
									type="button"
									onclick={() => (selectedCategory = cat.id)}
									class="rounded-md border px-2.5 py-1 text-xs font-medium transition-colors {selectedCategory ===
									cat.id
										? 'border-primary bg-primary text-primary-foreground'
										: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
								>
									{cat.name} ({count})
								</button>
							{/if}
						{/each}
					</div>

					<div class="relative w-full sm:w-64">
						<Search
							class="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							aria-label="Cari preset desain"
							placeholder="Cari preset..."
							bind:value={searchQuery}
							class="h-8 pl-8 text-xs"
						/>
					</div>
				</div>

				{#if filteredPresets.length === 0}
					<div
						class="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground"
					>
						Tidak ada preset yang cocok dengan filter pencarian.
					</div>
				{:else}
					<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each filteredPresets as preset (preset.id)}
							{@const homePage = selectPresetHomepage(preset)}
							<div
								class="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-4"
							>
								<div class="space-y-3">
									<!-- Visual Token & Structure Preview Header -->
									<div
										class="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2.5"
									>
										<div class="flex items-center gap-1.5">
											<span
												class="size-3.5 rounded-full border border-border"
												style:background-color={preset.designTokens.primaryColor ?? '#171717'}
												aria-hidden="true"
											></span>
											<span
												class="size-3.5 rounded-full border border-border"
												style:background-color={preset.designTokens.accentColor ?? '#2563eb'}
												aria-hidden="true"
											></span>
										</div>
										<span class="text-[11px] text-muted-foreground tabular-nums">
											{homePage.documentTree.length} blok root · {preset.pages.length} halaman
										</span>
									</div>

									<div class="space-y-1">
										<div class="flex items-center justify-between gap-2">
											<h3 class="text-sm font-semibold text-foreground">{preset.name}</h3>
											<Badge variant="outline">{getCategoryName(preset.category)}</Badge>
										</div>
										<p class="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
											{preset.description}
										</p>
									</div>
								</div>

								<div class="flex items-center gap-2 pt-1">
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="flex-1"
										onclick={() => startPreview(preset)}
									>
										<Eye class="size-3.5" aria-hidden="true" />
										Preview &amp; Gunakan
									</Button>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</dialog>
