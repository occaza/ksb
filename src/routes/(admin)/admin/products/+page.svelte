<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, Package, Pencil, Plus, Search, Trash2 } from 'lucide-svelte';
	import {
		formatStorePrice,
		getEffectiveProductPrice,
		hasActiveDiscount,
		type ProductType
	} from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'published' | 'draft'>('all');
	let typeFilter = $state<'all' | ProductType>('all');
	let sortBy = $state<'newest' | 'best_selling' | 'price_desc' | 'stock_asc'>('newest');
	let confirmingId = $state<string | null>(null);
	let deletingId = $state<string | null>(null);

	const TYPE_LABELS: Record<ProductType, string> = {
		physical: 'Fisik',
		digital: 'Digital',
		affiliate: 'Afiliasi',
		service: 'Jasa'
	};

	const EMPTY_SALES = { soldCount: 0, revenue: 0, pendingCount: 0 };

	function getSales(productId: string) {
		return data.salesByProduct[productId] ?? EMPTY_SALES;
	}

	let summary = $derived.by(() => {
		let totalSold = 0;
		let totalRevenue = 0;
		let lowStockCount = 0;
		let publishedCount = 0;

		for (const p of data.products) {
			if (p.status === 'published') publishedCount += 1;
			if (p.productType === 'physical' && p.stock <= 5) lowStockCount += 1;
			const s = getSales(p.id);
			totalSold += s.soldCount;
			totalRevenue += s.revenue;
		}

		return { totalSold, totalRevenue, lowStockCount, publishedCount };
	});

	let statusCounts = $derived.by(() => {
		let published = 0;
		let draft = 0;
		for (const p of data.products) {
			if (p.status === 'published') published += 1;
			else draft += 1;
		}
		return { all: data.products.length, published, draft };
	});

	let filteredProducts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		const list = data.products.filter((p) => {
			if (statusFilter !== 'all' && p.status !== statusFilter) return false;
			if (typeFilter !== 'all' && p.productType !== typeFilter) return false;
			if (!q) return true;
			return (
				p.title.toLowerCase().includes(q) ||
				p.sku.toLowerCase().includes(q) ||
				p.category.toLowerCase().includes(q)
			);
		});

		if (sortBy === 'best_selling') {
			return [...list].sort((a, b) => getSales(b.id).soldCount - getSales(a.id).soldCount);
		}
		if (sortBy === 'price_desc') {
			return [...list].sort(
				(a, b) => getEffectiveProductPrice(b) - getEffectiveProductPrice(a)
			);
		}
		if (sortBy === 'stock_asc') {
			return [...list].sort((a, b) => {
				const sa = a.productType === 'physical' ? a.stock : Number.MAX_SAFE_INTEGER;
				const sb = b.productType === 'physical' ? b.stock : Number.MAX_SAFE_INTEGER;
				return sa - sb;
			});
		}
		return list;
	});

	const statusTabs: Array<{ key: 'all' | 'published' | 'draft'; label: string }> = [
		{ key: 'all', label: 'Semua' },
		{ key: 'published', label: 'Published' },
		{ key: 'draft', label: 'Draft' }
	];

	function resetFilters() {
		searchQuery = '';
		statusFilter = 'all';
		typeFilter = 'all';
		sortBy = 'newest';
	}
</script>

<svelte:head>
	<title>Products | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-wrap items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Products</h1>
			<p class="text-sm text-muted-foreground">
				Kelola katalog produk, harga, stok, dan status publikasi toko.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" href="/shop" target="_blank" rel="noopener noreferrer">
				Lihat Toko
				<ExternalLink class="size-3.5" aria-hidden="true" />
			</Button>
			<Button size="sm" href="/admin/products/new">
				<Plus class="size-4" aria-hidden="true" />
				Tambah Produk
			</Button>
		</div>
	</header>

	{#if form?.success}
		<p
			role="status"
			class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
		>
			{form.success}
		</p>
	{/if}
	{#if form?.error}
		<p
			role="alert"
			class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
		>
			{form.error}
		</p>
	{/if}

	{#if data.products.length > 0}
		<dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Produk Aktif</dt>
				<dd class="mt-1 text-lg font-semibold text-foreground tabular-nums">
					{summary.publishedCount}
					<span class="text-xs font-normal text-muted-foreground">/ {data.products.length}</span>
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Total Terjual</dt>
				<dd class="mt-1 text-lg font-semibold text-foreground tabular-nums">
					{summary.totalSold} <span class="text-xs font-normal text-muted-foreground">unit</span>
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Omzet Produk</dt>
				<dd class="mt-1 truncate text-lg font-semibold text-foreground tabular-nums">
					{formatStorePrice(summary.totalRevenue, data.storeSettings)}
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Stok Menipis / Habis</dt>
				<dd class={cn('mt-1 text-lg font-semibold tabular-nums', summary.lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground')}>
					{summary.lowStockCount} <span class="text-xs font-normal text-muted-foreground">produk</span>
				</dd>
			</div>
		</dl>
	{/if}

	<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex flex-wrap items-center gap-2">
			<div
				role="tablist"
				aria-label="Filter status produk"
				class="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
			>
				{#each statusTabs as tab (tab.key)}
					{@const active = statusFilter === tab.key}
					<button
						type="button"
						role="tab"
						aria-selected={active}
						onclick={() => (statusFilter = tab.key)}
						class={cn(
							'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
							active
								? 'bg-background text-foreground shadow-2xs'
								: 'text-muted-foreground hover:text-foreground'
						)}
					>
						<span>{tab.label}</span>
						<span class="text-[11px] text-muted-foreground tabular-nums">
							{statusCounts[tab.key]}
						</span>
					</button>
				{/each}
			</div>

			<select
				aria-label="Filter jenis produk"
				bind:value={typeFilter}
				class="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<option value="all">Semua Jenis</option>
				<option value="physical">Fisik</option>
				<option value="digital">Digital</option>
				<option value="affiliate">Afiliasi</option>
				<option value="service">Jasa</option>
			</select>

			<select
				aria-label="Urutkan produk"
				bind:value={sortBy}
				class="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				<option value="newest">Terbaru</option>
				<option value="best_selling">Terlaris</option>
				<option value="price_desc">Harga Tertinggi</option>
				<option value="stock_asc">Stok Terendah</option>
			</select>
		</div>

		<div class="relative w-full sm:w-64">
			<Search
				class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				type="search"
				aria-label="Cari produk"
				placeholder="Cari nama, SKU, kategori..."
				bind:value={searchQuery}
				class="h-8 pl-8 text-xs"
			/>
		</div>
	</div>

	{#if filteredProducts.length === 0}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
			<Package class="size-10 text-muted-foreground/50" aria-hidden="true" />
			{#if data.products.length === 0}
				<p class="mt-3 text-sm font-medium text-foreground">Belum ada produk</p>
				<p class="mt-1 max-w-sm text-xs text-muted-foreground">
					Tambahkan produk pertama untuk mulai mengisi katalog toko online Anda.
				</p>
				<Button size="sm" href="/admin/products/new" class="mt-4">
					<Plus class="size-4" aria-hidden="true" />
					Tambah Produk
				</Button>
			{:else}
				<p class="mt-3 text-sm font-medium text-foreground">Produk tidak ditemukan</p>
				<p class="mt-1 max-w-sm text-xs text-muted-foreground">
					Tidak ada produk yang cocok dengan filter atau pencarian saat ini.
				</p>
				<Button type="button" variant="outline" size="sm" onclick={resetFilters} class="mt-4">
					Reset Filter
				</Button>
			{/if}
		</div>
	{:else}
		<div class="space-y-2.5 md:hidden">
			{#each filteredProducts as product (product.id)}
				{@const effectivePrice = getEffectiveProductPrice(product)}
				{@const outOfStock = product.productType === 'physical' && product.stock <= 0}
				{@const lowStock = product.productType === 'physical' && product.stock > 0 && product.stock <= 5}
				{@const sales = getSales(product.id)}
				<article class="rounded-xl border border-border bg-card p-3.5 space-y-3">
					<div class="flex items-start gap-3">
						{#if product.imageUrl}
							<img
								src={product.imageUrl}
								alt={product.title}
								loading="lazy"
								class="size-12 shrink-0 rounded-lg border border-border object-cover"
							/>
						{:else}
							<div class="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
								<Package class="size-4 text-muted-foreground" aria-hidden="true" />
							</div>
						{/if}
						<div class="min-w-0 flex-1">
							<div class="flex items-start justify-between gap-2">
								<a
									href="/admin/products/new?edit={product.id}"
									class="line-clamp-2 text-sm font-medium text-foreground hover:underline"
								>
									{product.title}
								</a>
								<Badge variant={product.status === 'published' ? 'default' : 'secondary'} class="shrink-0 text-[10px]">
									{product.status === 'published' ? 'Published' : 'Draft'}
								</Badge>
							</div>
							<p class="mt-0.5 truncate text-xs text-muted-foreground">
								{TYPE_LABELS[product.productType]} · {product.category}
								· <span class="tabular-nums">{sales.soldCount} terjual</span>
								{#if product.productType === 'physical'}
									· <span class={outOfStock ? 'font-medium text-destructive' : lowStock ? 'font-medium text-amber-600 dark:text-amber-400' : ''}>
										Stok: {product.stock}
									</span>
								{/if}
							</p>
						</div>
					</div>

					<div class="flex items-center justify-between gap-2 border-t border-border pt-2.5">
						<div class="flex items-baseline gap-1.5 text-xs">
							<span class="font-semibold text-foreground tabular-nums">
								{formatStorePrice(effectivePrice, data.storeSettings)}
							</span>
							{#if hasActiveDiscount(product)}
								<span class="text-muted-foreground line-through tabular-nums">
									{formatStorePrice(product.price, data.storeSettings)}
								</span>
							{/if}
						</div>

						<div class="flex items-center gap-1">
							{#if product.status === 'published'}
								<Button
									variant="ghost"
									size="icon-xs"
									href="/shop/{product.slug}"
									target="_blank"
									rel="noopener noreferrer"
									aria-label="Lihat {product.title} di toko"
									title="Lihat di toko"
								>
									<ExternalLink class="size-3.5" />
								</Button>
							{/if}
							<Button
								variant="outline"
								size="xs"
								href="/admin/products/new?edit={product.id}"
							>
								<Pencil class="size-3" aria-hidden="true" />
								Edit
							</Button>
							{#if confirmingId === product.id}
								<form
									method="POST"
									action="?/delete"
									use:enhance={() => {
										deletingId = product.id;
										return async ({ update }) => {
											await update();
											deletingId = null;
											confirmingId = null;
										};
									}}
									class="inline-flex items-center gap-1"
								>
									<input type="hidden" name="id" value={product.id} />
									<Button type="submit" variant="destructive" size="xs" disabled={deletingId === product.id}>
										{deletingId === product.id ? '...' : 'Hapus'}
									</Button>
									<Button type="button" variant="ghost" size="xs" onclick={() => (confirmingId = null)}>
										Batal
									</Button>
								</form>
							{:else}
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									onclick={() => (confirmingId = product.id)}
									aria-label="Hapus {product.title}"
									class="text-destructive hover:text-destructive"
								>
									<Trash2 class="size-3.5" />
								</Button>
							{/if}
						</div>
					</div>
				</article>
			{/each}
		</div>

		<div class="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
			<table class="w-full text-left text-sm">
				<thead class="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
					<tr>
						<th class="px-4 py-3">Produk</th>
						<th class="px-4 py-3">Jenis</th>
						<th class="px-4 py-3">Harga</th>
						<th class="px-4 py-3">Terjual</th>
						<th class="px-4 py-3">Stok</th>
						<th class="px-4 py-3">Status</th>
						<th class="px-4 py-3 text-right">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each filteredProducts as product (product.id)}
						{@const effectivePrice = getEffectiveProductPrice(product)}
						{@const outOfStock = product.productType === 'physical' && product.stock <= 0}
						{@const lowStock = product.productType === 'physical' && product.stock > 0 && product.stock <= 5}
						{@const sales = getSales(product.id)}
						<tr class="transition-colors hover:bg-muted/20">
							<td class="px-4 py-3">
								<div class="flex max-w-[240px] items-center gap-3 lg:max-w-[320px] xl:max-w-[380px]">
									{#if product.imageUrl}
										<img
											src={product.imageUrl}
											alt={product.title}
											loading="lazy"
											class="size-10 shrink-0 rounded-lg border border-border object-cover"
										/>
									{:else}
										<div class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
											<Package class="size-4 text-muted-foreground" aria-hidden="true" />
										</div>
									{/if}
									<div class="min-w-0 flex-1 overflow-hidden">
										<div class="flex items-center gap-1.5">
											<a
												href="/admin/products/new?edit={product.id}"
												title={product.title}
												class="truncate font-medium text-foreground hover:underline"
											>
												{product.title}
											</a>
											{#if product.featured}
												<Badge variant="secondary" class="shrink-0 px-1.5 py-0 text-[10px]">
													Unggulan
												</Badge>
											{/if}
										</div>
										<p
											title="{product.category} · /{product.slug}{product.sku ? ` · ${product.sku}` : ''}"
											class="truncate text-xs text-muted-foreground"
										>
											{product.category} · /{product.slug}{product.sku ? ` · ${product.sku}` : ''}
										</p>
									</div>
								</div>
							</td>
							<td class="px-4 py-3 text-xs whitespace-nowrap">
								<Badge variant="outline">{TYPE_LABELS[product.productType]}</Badge>
							</td>
							<td class="px-4 py-3 text-xs whitespace-nowrap">
								<span class="font-medium text-foreground tabular-nums">
									{formatStorePrice(effectivePrice, data.storeSettings)}
								</span>
								{#if hasActiveDiscount(product)}
									<span class="ml-1 text-muted-foreground line-through tabular-nums">
										{formatStorePrice(product.price, data.storeSettings)}
									</span>
								{/if}
							</td>
							<td class="px-4 py-3 text-xs whitespace-nowrap tabular-nums">
								<p class="font-medium text-foreground">{sales.soldCount} unit</p>
								{#if sales.revenue > 0}
									<p class="text-[11px] text-muted-foreground">
										{formatStorePrice(sales.revenue, data.storeSettings)}
									</p>
								{:else if sales.pendingCount > 0}
									<p class="text-[11px] text-amber-600 dark:text-amber-400">
										{sales.pendingCount} menunggu bayar
									</p>
								{/if}
							</td>
							<td class="px-4 py-3 text-xs whitespace-nowrap tabular-nums">
								{#if product.productType === 'physical'}
									<span
										class={outOfStock
											? 'font-medium text-destructive'
											: lowStock
												? 'font-medium text-amber-600 dark:text-amber-400'
												: 'text-foreground'}
									>
										{outOfStock ? 'Habis' : lowStock ? `Menipis (${product.stock})` : product.stock}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</td>
							<td class="px-4 py-3 whitespace-nowrap">
								<Badge variant={product.status === 'published' ? 'default' : 'secondary'}>
									{product.status === 'published' ? 'Published' : 'Draft'}
								</Badge>
							</td>
							<td class="px-4 py-3 text-right whitespace-nowrap">
								<div class="inline-flex items-center gap-1">
									{#if product.status === 'published'}
										<Button
											variant="ghost"
											size="icon-xs"
											href="/shop/{product.slug}"
											target="_blank"
											rel="noopener noreferrer"
											title="Lihat di toko"
											aria-label="Lihat {product.title} di toko"
										>
											<ExternalLink class="size-3.5" />
										</Button>
									{/if}
									<Button
										variant="ghost"
										size="icon-xs"
										href="/admin/products/new?edit={product.id}"
										title="Edit produk"
										aria-label="Edit {product.title}"
									>
										<Pencil class="size-3.5" />
									</Button>
									{#if confirmingId === product.id}
										<form
											method="POST"
											action="?/delete"
											use:enhance={() => {
												deletingId = product.id;
												return async ({ update }) => {
													await update();
													deletingId = null;
													confirmingId = null;
												};
											}}
											class="inline-flex items-center gap-1"
										>
											<input type="hidden" name="id" value={product.id} />
											<Button type="submit" variant="destructive" size="xs" disabled={deletingId === product.id}>
												{deletingId === product.id ? 'Menghapus...' : 'Hapus'}
											</Button>
											<Button type="button" variant="ghost" size="xs" onclick={() => (confirmingId = null)}>
												Batal
											</Button>
										</form>
									{:else}
										<Button
											type="button"
											variant="ghost"
											size="icon-xs"
											onclick={() => (confirmingId = product.id)}
											title="Hapus produk"
											aria-label="Hapus {product.title}"
											class="text-destructive hover:text-destructive"
										>
											<Trash2 class="size-3.5" />
										</Button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
