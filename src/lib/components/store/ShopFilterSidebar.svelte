<script lang="ts">
	import { goto } from '$app/navigation';
	import { RotateCcw, Search, Truck } from 'lucide-svelte';
	import {
		formatStorePrice,
		type ProductType,
		type StoreSettings
	} from '#lib/schemas/store.js';
	import {
		SHOP_SORT_LABELS,
		SHOP_TYPE_LABELS,
		buildShopFilterUrl,
		countActiveShopFilters,
		type ShopFilterState,
		type ShopSortMode
	} from '#lib/utils/shop-filters.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	let {
		filters,
		categories,
		categoryCounts,
		typeCounts,
		totalPublished,
		storeSettings,
		basePath = '/shop',
		onApplied
	}: {
		filters: ShopFilterState;
		categories: string[];
		categoryCounts: Record<string, number>;
		typeCounts: Record<ProductType, number>;
		totalPublished: number;
		storeSettings: StoreSettings;
		basePath?: string;
		onApplied?: () => void;
	} = $props();

	let draftSearch = $state('');
	let draftCategory = $state('all');
	let draftType = $state<'all' | ProductType>('all');
	let draftMinPrice = $state('');
	let draftMaxPrice = $state('');
	let draftPromo = $state(false);
	let draftFeatured = $state(false);
	let draftInStock = $state(false);
	let draftSort = $state<ShopSortMode>('newest');

	$effect(() => {
		draftSearch = filters.search;
		draftCategory = filters.category;
		draftType = filters.productType;
		draftMinPrice = filters.minPrice !== null ? String(filters.minPrice) : '';
		draftMaxPrice = filters.maxPrice !== null ? String(filters.maxPrice) : '';
		draftPromo = filters.promoOnly;
		draftFeatured = filters.featuredOnly;
		draftInStock = filters.inStockOnly;
		draftSort = filters.sort;
	});

	let activeCount = $derived(countActiveShopFilters(filters));

	function applyFilters() {
		const minNum = draftMinPrice.trim() ? Number(draftMinPrice.replace(/[^\d]/g, '')) : null;
		const maxNum = draftMaxPrice.trim() ? Number(draftMaxPrice.replace(/[^\d]/g, '')) : null;
		const target = buildShopFilterUrl(
			filters,
			{
				search: draftSearch.trim(),
				category: draftCategory,
				productType: draftType,
				minPrice: minNum !== null && Number.isFinite(minNum) ? minNum : null,
				maxPrice: maxNum !== null && Number.isFinite(maxNum) ? maxNum : null,
				promoOnly: draftPromo,
				featuredOnly: draftFeatured,
				inStockOnly: draftInStock,
				sort: draftSort
			},
			basePath
		);
		onApplied?.();
		void goto(target);
	}

	function resetAll() {
		onApplied?.();
		void goto(basePath);
	}
</script>

<form
	onsubmit={(e) => {
		e.preventDefault();
		applyFilters();
	}}
	class="space-y-5"
>
	<div class="space-y-2">
		<label
			for="shop-filter-search"
			class="text-xs font-semibold tracking-wide text-foreground uppercase"
		>
			Cari Produk
		</label>
		<div class="relative">
			<Search
				class="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="shop-filter-search"
				type="search"
				bind:value={draftSearch}
				placeholder="Nama atau kata kunci..."
				class="h-9 pl-8.5 text-xs"
			/>
		</div>
	</div>

	<div class="space-y-2 border-t border-border pt-4">
		<label
			for="shop-filter-sort"
			class="text-xs font-semibold tracking-wide text-foreground uppercase"
		>
			Urutkan
		</label>
		<select
			id="shop-filter-sort"
			bind:value={draftSort}
			onchange={() => applyFilters()}
			class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
		>
			{#each Object.entries(SHOP_SORT_LABELS) as [val, label] (val)}
				<option value={val}>{label}</option>
			{/each}
		</select>
	</div>

	{#if categories.length > 0}
		<div class="space-y-2 border-t border-border pt-4">
			<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Kategori</p>
			<div class="flex flex-col gap-1">
				<button
					type="button"
					onclick={() => {
						draftCategory = 'all';
						applyFilters();
					}}
					class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftCategory === 'all'
						? 'bg-primary/10 font-semibold text-primary'
						: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
				>
					<span>Semua Kategori</span>
					<span class="tabular-nums text-[11px] opacity-80">{totalPublished}</span>
				</button>
				{#each categories as cat (cat)}
					<button
						type="button"
						onclick={() => {
							draftCategory = cat;
							applyFilters();
						}}
						class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftCategory === cat
							? 'bg-primary/10 font-semibold text-primary'
							: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
					>
						<span class="truncate">{cat}</span>
						<span class="tabular-nums text-[11px] opacity-80">
							{categoryCounts[cat] ?? 0}
						</span>
					</button>
				{/each}
			</div>
		</div>
	{/if}

	<div class="space-y-2 border-t border-border pt-4">
		<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Tipe Produk</p>
		<div class="flex flex-col gap-1">
			<button
				type="button"
				onclick={() => {
					draftType = 'all';
					applyFilters();
				}}
				class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftType === 'all'
					? 'bg-primary/10 font-semibold text-primary'
					: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
			>
				<span>Semua Tipe</span>
				<span class="tabular-nums text-[11px] opacity-80">{totalPublished}</span>
			</button>
			{#each Object.entries(SHOP_TYPE_LABELS) as [tKey, tLabel] (tKey)}
				{@const tCount = typeCounts[tKey as ProductType] ?? 0}
				{#if tCount > 0 || draftType === tKey}
					<button
						type="button"
						onclick={() => {
							draftType = tKey as ProductType;
							applyFilters();
						}}
						class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftType === tKey
							? 'bg-primary/10 font-semibold text-primary'
							: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
					>
						<span>{tLabel}</span>
						<span class="tabular-nums text-[11px] opacity-80">{tCount}</span>
					</button>
				{/if}
			{/each}
		</div>
	</div>

	<div class="space-y-2 border-t border-border pt-4">
		<p class="text-xs font-semibold tracking-wide text-foreground uppercase">
			Rentang Harga ({storeSettings.currencySymbol})
		</p>
		<div class="grid grid-cols-2 gap-2">
			<Input
				type="number"
				min="0"
				inputmode="numeric"
				bind:value={draftMinPrice}
				placeholder="Min"
				aria-label="Harga minimum"
				class="h-8 text-xs"
			/>
			<Input
				type="number"
				min="0"
				inputmode="numeric"
				bind:value={draftMaxPrice}
				placeholder="Maks"
				aria-label="Harga maksimum"
				class="h-8 text-xs"
			/>
		</div>
	</div>

	<div class="space-y-2.5 border-t border-border pt-4">
		<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Preferensi</p>
		<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
			<input
				type="checkbox"
				bind:checked={draftPromo}
				onchange={() => applyFilters()}
				class="size-3.5 rounded border-input accent-primary"
			/>
			<span>Hanya Produk Promo</span>
		</label>
		<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
			<input
				type="checkbox"
				bind:checked={draftFeatured}
				onchange={() => applyFilters()}
				class="size-3.5 rounded border-input accent-primary"
			/>
			<span>Produk Unggulan</span>
		</label>
		<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
			<input
				type="checkbox"
				bind:checked={draftInStock}
				onchange={() => applyFilters()}
				class="size-3.5 rounded border-input accent-primary"
			/>
			<span>Stok Tersedia</span>
		</label>
	</div>

	<div class="flex items-center gap-2 border-t border-border pt-4">
		<Button type="submit" size="sm" class="flex-1 text-xs">Terapkan</Button>
		{#if activeCount > 0}
			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={resetAll}
				class="text-xs"
				title="Reset semua filter"
			>
				<RotateCcw class="size-3.5" aria-hidden="true" />
				Reset
			</Button>
		{/if}
	</div>

	{#if storeSettings.freeShippingMin !== null && storeSettings.freeShippingMin > 0}
		<div class="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
			<div class="flex items-center gap-1.5 font-medium text-foreground">
				<Truck class="size-3.5 text-primary" aria-hidden="true" />
				<span>Info Pengiriman</span>
			</div>
			<p class="mt-1 leading-relaxed">
				Gratis ongkir untuk belanja minimal
				<strong class="text-foreground">
					{formatStorePrice(storeSettings.freeShippingMin, storeSettings)}
				</strong>.
			</p>
		</div>
	{/if}
</form>
