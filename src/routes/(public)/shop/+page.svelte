<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ArrowUpRight,
		Check,
		LayoutGrid,
		List,
		MessageCircle,
		Package,
		RotateCcw,
		Search,
		ShoppingBag,
		ShoppingCart,
		SlidersHorizontal,
		Truck,
		X
	} from 'lucide-svelte';
	import { onMount } from 'svelte';
	import {
		formatStorePrice,
		getEffectiveProductPrice,
		hasActiveDiscount,
		type ProductType
	} from '#lib/schemas/store.js';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let addedId = $state<string | null>(null);
	let mobileFilterOpen = $state(false);
	let viewMode = $state<'grid' | 'list'>('grid');

	let draftSearch = $state('');
	let draftCategory = $state('all');
	let draftType = $state<'all' | ProductType>('all');
	let draftMinPrice = $state('');
	let draftMaxPrice = $state('');
	let draftPromo = $state(false);
	let draftFeatured = $state(false);
	let draftInStock = $state(false);
	let draftSort = $state<'newest' | 'price_asc' | 'price_desc' | 'title_asc'>('newest');

	$effect(() => {
		draftSearch = data.filters.search;
		draftCategory = data.filters.category;
		draftType = data.filters.productType;
		draftMinPrice = data.filters.minPrice !== null ? String(data.filters.minPrice) : '';
		draftMaxPrice = data.filters.maxPrice !== null ? String(data.filters.maxPrice) : '';
		draftPromo = data.filters.promoOnly;
		draftFeatured = data.filters.featuredOnly;
		draftInStock = data.filters.inStockOnly;
		draftSort = data.filters.sort;
	});

	onMount(() => {
		cartStore.init();
	});

	const TYPE_LABELS: Record<ProductType, string> = {
		physical: 'Produk Fisik',
		digital: 'Produk Digital',
		service: 'Layanan / Jasa',
		affiliate: 'Produk Mitra'
	};

	const SORT_LABELS: Record<typeof draftSort, string> = {
		newest: 'Terbaru',
		price_asc: 'Harga Terendah',
		price_desc: 'Harga Tertinggi',
		title_asc: 'Nama (A - Z)'
	};

	let activeFilterCount = $derived.by(() => {
		let count = 0;
		if (data.filters.category !== 'all') count++;
		if (data.filters.search) count++;
		if (data.filters.productType !== 'all') count++;
		if (data.filters.minPrice !== null || data.filters.maxPrice !== null) count++;
		if (data.filters.promoOnly) count++;
		if (data.filters.featuredOnly) count++;
		if (data.filters.inStockOnly) count++;
		if (data.filters.sort !== 'newest') count++;
		return count;
	});

	function buildShopUrl(overrides: Partial<typeof data.filters> = {}): string {
		const next = { ...data.filters, ...overrides };
		const params = new URLSearchParams();
		if (next.search) params.set('q', next.search);
		if (next.category && next.category !== 'all') params.set('category', next.category);
		if (next.productType && next.productType !== 'all') params.set('type', next.productType);
		if (next.minPrice !== null && next.minPrice !== undefined) {
			params.set('minPrice', String(next.minPrice));
		}
		if (next.maxPrice !== null && next.maxPrice !== undefined) {
			params.set('maxPrice', String(next.maxPrice));
		}
		if (next.promoOnly) params.set('promo', '1');
		if (next.featuredOnly) params.set('featured', '1');
		if (next.inStockOnly) params.set('inStock', '1');
		if (next.sort && next.sort !== 'newest') params.set('sort', next.sort);
		const qs = params.toString();
		return qs ? `/shop?${qs}` : '/shop';
	}

	function applyDraftFilters() {
		const minNum = draftMinPrice.trim() ? Number(draftMinPrice.replace(/[^\d]/g, '')) : null;
		const maxNum = draftMaxPrice.trim() ? Number(draftMaxPrice.replace(/[^\d]/g, '')) : null;
		const target = buildShopUrl({
			search: draftSearch.trim(),
			category: draftCategory,
			productType: draftType,
			minPrice: minNum !== null && Number.isFinite(minNum) ? minNum : null,
			maxPrice: maxNum !== null && Number.isFinite(maxNum) ? maxNum : null,
			promoOnly: draftPromo,
			featuredOnly: draftFeatured,
			inStockOnly: draftInStock,
			sort: draftSort
		});
		mobileFilterOpen = false;
		void goto(target);
	}

	function resetAllFilters() {
		mobileFilterOpen = false;
		void goto('/shop');
	}

	function toCartPayload(product: (typeof data.products)[number]) {
		return {
			productId: product.id,
			title: product.title,
			slug: product.slug,
			price: getEffectiveProductPrice(product),
			imageUrl: product.imageUrl,
			productType: product.productType
		};
	}

	function quickAdd(product: (typeof data.products)[number]) {
		cartStore.addItem(toCartPayload(product), 1);
		addedId = product.id;
		setTimeout(() => {
			if (addedId === product.id) addedId = null;
		}, 1400);
	}

	function buyNow(product: (typeof data.products)[number]) {
		cartStore.addItem(toCartPayload(product), 1);
		void goto('/checkout');
	}

	function discountPercent(product: (typeof data.products)[number]): number {
		if (!hasActiveDiscount(product) || product.price <= 0) return 0;
		return Math.round(((product.price - getEffectiveProductPrice(product)) / product.price) * 100);
	}
</script>

<svelte:head>
	<title>Toko | {data.storeSettings.storeName}</title>
</svelte:head>

{#snippet filterSidebarContent()}
	<form
		onsubmit={(e) => {
			e.preventDefault();
			applyDraftFilters();
		}}
		class="space-y-5"
	>
		<!-- Cari Produk -->
		<div class="space-y-2">
			<label for="shop-filter-search" class="text-xs font-semibold tracking-wide text-foreground uppercase">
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

		<!-- Urutkan -->
		<div class="space-y-2 border-t border-border pt-4">
			<label for="shop-filter-sort" class="text-xs font-semibold tracking-wide text-foreground uppercase">
				Urutkan
			</label>
			<select
				id="shop-filter-sort"
				bind:value={draftSort}
				onchange={() => applyDraftFilters()}
				class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
			>
				{#each Object.entries(SORT_LABELS) as [val, label] (val)}
					<option value={val}>{label}</option>
				{/each}
			</select>
		</div>

		<!-- Kategori -->
		{#if data.categories.length > 0}
			<div class="space-y-2 border-t border-border pt-4">
				<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Kategori</p>
				<div class="flex flex-col gap-1">
					<button
						type="button"
						onclick={() => {
							draftCategory = 'all';
							applyDraftFilters();
						}}
						class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftCategory === 'all'
							? 'bg-primary/10 font-semibold text-primary'
							: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
					>
						<span>Semua Kategori</span>
						<span class="tabular-nums text-[11px] opacity-80">{data.totalPublished}</span>
					</button>
					{#each data.categories as cat (cat)}
						<button
							type="button"
							onclick={() => {
								draftCategory = cat;
								applyDraftFilters();
							}}
							class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftCategory === cat
								? 'bg-primary/10 font-semibold text-primary'
								: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
						>
							<span class="truncate">{cat}</span>
							<span class="tabular-nums text-[11px] opacity-80">
								{data.categoryCounts[cat] ?? 0}
							</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Tipe Produk -->
		<div class="space-y-2 border-t border-border pt-4">
			<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Tipe Produk</p>
			<div class="flex flex-col gap-1">
				<button
					type="button"
					onclick={() => {
						draftType = 'all';
						applyDraftFilters();
					}}
					class="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors {draftType === 'all'
						? 'bg-primary/10 font-semibold text-primary'
						: 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
				>
					<span>Semua Tipe</span>
					<span class="tabular-nums text-[11px] opacity-80">{data.totalPublished}</span>
				</button>
				{#each Object.entries(TYPE_LABELS) as [tKey, tLabel] (tKey)}
					{@const tCount = data.typeCounts[tKey as ProductType] ?? 0}
					{#if tCount > 0 || draftType === tKey}
						<button
							type="button"
							onclick={() => {
								draftType = tKey as ProductType;
								applyDraftFilters();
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

		<!-- Rentang Harga -->
		<div class="space-y-2 border-t border-border pt-4">
			<p class="text-xs font-semibold tracking-wide text-foreground uppercase">
				Rentang Harga ({data.storeSettings.currencySymbol})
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

		<!-- Filter Tambahan -->
		<div class="space-y-2.5 border-t border-border pt-4">
			<p class="text-xs font-semibold tracking-wide text-foreground uppercase">Preferensi</p>
			<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
				<input
					type="checkbox"
					bind:checked={draftPromo}
					onchange={() => applyDraftFilters()}
					class="size-3.5 rounded border-input accent-primary"
				/>
				<span>Hanya Produk Promo</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
				<input
					type="checkbox"
					bind:checked={draftFeatured}
					onchange={() => applyDraftFilters()}
					class="size-3.5 rounded border-input accent-primary"
				/>
				<span>Produk Unggulan</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
				<input
					type="checkbox"
					bind:checked={draftInStock}
					onchange={() => applyDraftFilters()}
					class="size-3.5 rounded border-input accent-primary"
				/>
				<span>Stok Tersedia</span>
			</label>
		</div>

		<div class="flex items-center gap-2 border-t border-border pt-4">
			<Button type="submit" size="sm" class="flex-1 text-xs">
				Terapkan
			</Button>
			{#if activeFilterCount > 0}
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={resetAllFilters}
					class="text-xs"
					title="Reset semua filter"
				>
					<RotateCcw class="size-3.5" aria-hidden="true" />
					Reset
				</Button>
			{/if}
		</div>

		{#if data.storeSettings.freeShippingMin !== null && data.storeSettings.freeShippingMin > 0}
			<div class="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
				<div class="flex items-center gap-1.5 font-medium text-foreground">
					<Truck class="size-3.5 text-primary" aria-hidden="true" />
					<span>Info Pengiriman</span>
				</div>
				<p class="mt-1 leading-relaxed">
					Gratis ongkir untuk belanja minimal
					<strong class="text-foreground">
						{formatStorePrice(data.storeSettings.freeShippingMin, data.storeSettings)}
					</strong>.
				</p>
			</div>
		{/if}
	</form>
{/snippet}

<section class="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
	<header class="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
				{data.storeSettings.storeName}
			</h1>
			<p class="text-sm text-muted-foreground">
				Menampilkan {data.products.length} dari {data.totalPublished} produk
				{#if data.filters.category !== 'all'}
					<span> · {data.filters.category}</span>
				{/if}
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<Button
				type="button"
				variant="outline"
				size="sm"
				class="lg:hidden"
				onclick={() => (mobileFilterOpen = true)}
			>
				<SlidersHorizontal class="size-4" aria-hidden="true" />
				<span>Filter</span>
				{#if activeFilterCount > 0}
					<span class="rounded-full bg-primary px-1.5 py-0.5 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums">
						{activeFilterCount}
					</span>
				{/if}
			</Button>

			<Button variant="ghost" size="sm" href="/shop/order" class="text-xs text-muted-foreground">
				Cek Pesanan
			</Button>

			<Button variant="outline" size="sm" href="/cart" class="relative">
				<ShoppingCart class="size-4" aria-hidden="true" />
				<span>Keranjang</span>
				{#if cartStore.count > 0}
					<span class="ml-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums">
						{cartStore.count}
					</span>
				{/if}
			</Button>
		</div>
	</header>

	<!-- 2-Column Shop Layout: Sidebar Filter + Katalog Produk -->
	<div class="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-[260px_minmax(0,1fr)]">
		<!-- Sidebar Desktop -->
		<aside
			aria-label="Filter dan konfigurasi katalog"
			class="hidden rounded-xl border border-border bg-card p-4 lg:sticky lg:top-20 lg:block lg:self-start"
		>
			{@render filterSidebarContent()}
		</aside>

		<!-- Kolom Kanan: Bar Status + Grid/List Produk -->
		<div class="min-w-0">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-1.5">
					{#if data.filters.search}
						<a
							href={buildShopUrl({ search: '' })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>Cari: "{data.filters.search}"</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.category !== 'all'}
						<a
							href={buildShopUrl({ category: 'all' })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>Kategori: {data.filters.category}</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.productType !== 'all'}
						<a
							href={buildShopUrl({ productType: 'all' })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>{TYPE_LABELS[data.filters.productType]}</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.minPrice !== null || data.filters.maxPrice !== null}
						<a
							href={buildShopUrl({ minPrice: null, maxPrice: null })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>
								Harga:
								{data.filters.minPrice !== null
									? formatStorePrice(data.filters.minPrice, data.storeSettings)
									: '0'}
								-
								{data.filters.maxPrice !== null
									? formatStorePrice(data.filters.maxPrice, data.storeSettings)
									: '∞'}
							</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.promoOnly}
						<a
							href={buildShopUrl({ promoOnly: false })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>Promo</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.featuredOnly}
						<a
							href={buildShopUrl({ featuredOnly: false })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>Unggulan</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
					{#if data.filters.inStockOnly}
						<a
							href={buildShopUrl({ inStockOnly: false })}
							class="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted"
						>
							<span>Stok Tersedia</span>
							<X class="size-3 text-muted-foreground" aria-hidden="true" />
						</a>
					{/if}
				</div>

				<div class="ml-auto flex items-center gap-1 rounded-md border border-border bg-card p-0.5">
					<button
						type="button"
						aria-label="Tampilan Grid"
						onclick={() => (viewMode = 'grid')}
						class="rounded p-1.5 transition-colors {viewMode === 'grid'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:text-foreground'}"
					>
						<LayoutGrid class="size-3.5" aria-hidden="true" />
					</button>
					<button
						type="button"
						aria-label="Tampilan Daftar"
						onclick={() => (viewMode = 'list')}
						class="rounded p-1.5 transition-colors {viewMode === 'list'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:text-foreground'}"
					>
						<List class="size-3.5" aria-hidden="true" />
					</button>
				</div>
			</div>

			{#if data.products.length === 0}
				<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
					<Package class="size-10 text-muted-foreground/50" aria-hidden="true" />
					<p class="mt-3 text-sm font-medium text-foreground">Produk tidak ditemukan</p>
					<p class="mt-1 max-w-sm text-xs text-muted-foreground">
						Belum ada produk yang cocok dengan filter atau pencarian saat ini.
					</p>
					{#if activeFilterCount > 0}
						<Button href="/shop" variant="outline" size="sm" class="mt-4">
							Reset Semua Filter
						</Button>
					{/if}
				</div>
			{:else}
				<div
					class={viewMode === 'grid'
						? 'grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3'
						: 'flex flex-col gap-3.5'}
				>
					{#each data.products as product (product.id)}
						{@const effectivePrice = getEffectiveProductPrice(product)}
						{@const disc = discountPercent(product)}
						{@const outOfStock = product.productType === 'physical' && product.stock <= 0}
						<article
							class={viewMode === 'grid'
								? 'group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/20'
								: 'group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/20 sm:flex-row'}
						>
							<a
								href="/shop/{product.slug}"
								class={viewMode === 'grid'
									? 'relative block aspect-square overflow-hidden bg-muted'
									: 'relative block aspect-square w-full shrink-0 overflow-hidden bg-muted sm:w-44'}
							>
								{#if product.imageUrl}
									<img
										src={product.imageUrl}
										alt={product.title}
										loading="lazy"
										class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
									/>
								{:else}
									<div class="flex h-full w-full items-center justify-center">
										<Package class="size-9 text-muted-foreground/40" aria-hidden="true" />
									</div>
								{/if}

								{#if disc > 0}
									<Badge
										variant="destructive"
										class="absolute top-2.5 left-2.5 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
									>
										-{disc}%
									</Badge>
								{:else if product.featured}
									<Badge
										variant="secondary"
										class="absolute top-2.5 left-2.5 px-1.5 py-0.5 text-[10px] font-medium"
									>
										Unggulan
									</Badge>
								{/if}

								{#if outOfStock}
									<div class="absolute inset-0 flex items-center justify-center bg-background/70">
										<span class="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
											Stok Habis
										</span>
									</div>
								{/if}
							</a>

							<div class="flex flex-1 flex-col p-3.5 sm:p-4">
								<div class="flex items-center justify-between gap-2">
									<span class="truncate text-[11px] font-medium text-muted-foreground">
										{product.category}
									</span>
									<span class="shrink-0 text-[10px] text-muted-foreground">
										{TYPE_LABELS[product.productType]}
									</span>
								</div>

								<a
									href="/shop/{product.slug}"
									class="mt-1 line-clamp-2 text-sm leading-snug font-medium text-foreground hover:underline"
								>
									{product.title}
								</a>

								{#if viewMode === 'list' && product.description}
									<p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
										{product.description}
									</p>
								{/if}

								<div class="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<span class="text-sm font-semibold text-foreground tabular-nums sm:text-base">
										{formatStorePrice(effectivePrice, data.storeSettings)}
									</span>
									{#if disc > 0}
										<span class="text-xs text-muted-foreground line-through tabular-nums">
											{formatStorePrice(product.price, data.storeSettings)}
										</span>
									{/if}
								</div>

								<div class="mt-auto pt-3.5">
									{#if product.productType === 'affiliate'}
										<Button
											size="sm"
											variant="outline"
											class="w-full text-xs sm:w-auto"
											href={product.externalUrl || `/shop/${product.slug}`}
											target={product.externalUrl ? '_blank' : undefined}
											rel={product.externalUrl ? 'noopener noreferrer' : undefined}
										>
											<span class="truncate">{product.externalButtonLabel || 'Beli di Mitra'}</span>
											{#if product.externalUrl}
												<ArrowUpRight class="size-3.5 shrink-0" aria-hidden="true" />
											{/if}
										</Button>
									{:else if product.productType === 'service' && data.storeSettings.whatsappNumber}
										{@const waNum = data.storeSettings.whatsappNumber.replace(/\D/g, '')}
										{@const waText = encodeURIComponent(
											`Halo ${data.storeSettings.storeName}, saya tertarik dengan layanan: ${product.title} (${formatStorePrice(effectivePrice, data.storeSettings)}).`
										)}
										<Button
											size="sm"
											variant="outline"
											class="w-full text-xs sm:w-auto"
											href="https://wa.me/{waNum}?text={waText}"
											target="_blank"
											rel="noopener noreferrer"
										>
											<MessageCircle class="size-3.5 shrink-0" aria-hidden="true" />
											<span class="truncate">{product.externalButtonLabel || 'Chat WhatsApp'}</span>
										</Button>
									{:else if product.productType === 'service'}
										<Button size="sm" variant="outline" class="w-full text-xs sm:w-auto" href="/shop/{product.slug}">
											Lihat Layanan
										</Button>
									{:else}
										<div class="flex items-center gap-1.5">
											<Button
												type="button"
												size="sm"
												class="flex-1 text-xs sm:flex-initial"
												disabled={outOfStock}
												onclick={() => buyNow(product)}
											>
												<ShoppingBag class="size-3.5 shrink-0" aria-hidden="true" />
												<span>{outOfStock ? 'Habis' : 'Beli Langsung'}</span>
											</Button>
											<Button
												type="button"
												size="sm"
												variant={addedId === product.id ? 'secondary' : 'outline'}
												class="shrink-0 px-2.5"
												disabled={outOfStock}
												aria-label={addedId === product.id ? 'Ditambahkan ke keranjang' : 'Tambah ke keranjang'}
												title="Tambah ke keranjang"
												onclick={() => quickAdd(product)}
											>
												{#if addedId === product.id}
													<Check class="size-4" aria-hidden="true" />
												{:else}
													<ShoppingCart class="size-4" aria-hidden="true" />
												{/if}
											</Button>
										</div>
									{/if}
								</div>
							</div>
						</article>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</section>

<!-- Drawer Filter Mobile -->
{#if mobileFilterOpen}
	<div class="fixed inset-0 z-50 flex justify-end lg:hidden">
		<button
			type="button"
			aria-label="Tutup panel filter"
			onclick={() => (mobileFilterOpen = false)}
			class="fixed inset-0 bg-black/45"
		></button>
		<div class="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto border-l border-border bg-background p-5 shadow-xl">
			<div class="mb-4 flex items-center justify-between border-b border-border pb-3">
				<span class="text-sm font-semibold text-foreground">Filter & Urutkan</span>
				<button
					type="button"
					aria-label="Tutup filter"
					onclick={() => (mobileFilterOpen = false)}
					class="inline-flex size-8 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted"
				>
					<X class="size-4" aria-hidden="true" />
				</button>
			</div>
			{@render filterSidebarContent()}
		</div>
	</div>
{/if}
