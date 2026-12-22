<script lang="ts">
	import { Package, Search, ShoppingCart } from 'lucide-svelte';
	import { onMount } from 'svelte';
	import { formatStorePrice, getEffectiveProductPrice, hasActiveDiscount } from '#lib/schemas/store.js';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let addedId = $state<string | null>(null);

	onMount(() => {
		cartStore.init();
	});

	function quickAdd(product: (typeof data.products)[number]) {
		cartStore.addItem({
			productId: product.id,
			title: product.title,
			slug: product.slug,
			price: getEffectiveProductPrice(product),
			imageUrl: product.imageUrl,
			productType: product.productType
		});
		addedId = product.id;
		setTimeout(() => {
			if (addedId === product.id) addedId = null;
		}, 1400);
	}
</script>

<svelte:head>
	<title>Toko | {data.storeSettings.storeName}</title>
</svelte:head>

<section class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
	<div class="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
				{data.storeSettings.storeName}
			</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				Jelajahi katalog produk dan tambahkan ke keranjang belanja.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<form method="GET" action="/shop" class="relative">
				{#if data.activeCategory !== 'all'}
					<input type="hidden" name="category" value={data.activeCategory} />
				{/if}
				<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
				<Input
					type="search"
					name="q"
					value={data.searchQuery}
					placeholder="Cari produk..."
					class="h-9 w-52 pl-8 text-xs"
				/>
			</form>
			<Button variant="outline" size="sm" href="/cart">
				<ShoppingCart class="size-4" aria-hidden="true" />
				Keranjang ({cartStore.count})
			</Button>
		</div>
	</div>

	{#if data.categories.length > 0}
		<div class="mt-6 flex flex-wrap gap-2">
			<Button
				size="xs"
				variant={data.activeCategory === 'all' ? 'default' : 'outline'}
				href="/shop"
			>
				Semua
			</Button>
			{#each data.categories as cat (cat)}
				<Button
					size="xs"
					variant={data.activeCategory === cat ? 'default' : 'outline'}
					href="/shop?category={encodeURIComponent(cat)}"
				>
					{cat}
				</Button>
			{/each}
		</div>
	{/if}

	{#if data.products.length === 0}
		<div class="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-12 text-center">
			<Package class="size-10 text-muted-foreground/60" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">Produk tidak ditemukan</p>
			<p class="mt-1 text-xs text-muted-foreground">
				Belum ada produk yang dipublikasikan atau coba kata kunci lain.
			</p>
		</div>
	{:else}
		<div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
			{#each data.products as product (product.id)}
				{@const effectivePrice = getEffectiveProductPrice(product)}
				<article class="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-sm">
					<a href="/shop/{product.slug}" class="block aspect-4/3 overflow-hidden bg-muted">
						{#if product.imageUrl}
							<img
								src={product.imageUrl}
								alt={product.title}
								class="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
							/>
						{:else}
							<div class="flex h-full w-full items-center justify-center">
								<Package class="size-10 text-muted-foreground/40" aria-hidden="true" />
							</div>
						{/if}
					</a>
					<div class="flex flex-1 flex-col p-4">
						<div class="flex items-center justify-between gap-2">
							<span class="text-[11px] font-medium text-muted-foreground">{product.category}</span>
							{#if product.featured}
								<Badge variant="secondary" class="text-[10px]">Unggulan</Badge>
							{/if}
						</div>
						<a href="/shop/{product.slug}" class="mt-1 font-medium text-foreground hover:underline">
							{product.title}
						</a>
						<div class="mt-2 flex items-baseline gap-2">
							<span class="text-sm font-semibold text-foreground tabular-nums">
								{formatStorePrice(effectivePrice, data.storeSettings)}
							</span>
							{#if hasActiveDiscount(product)}
								<span class="text-xs text-muted-foreground line-through tabular-nums">
									{formatStorePrice(product.price, data.storeSettings)}
								</span>
							{/if}
						</div>
						<div class="mt-auto pt-4">
							{#if product.productType === 'affiliate'}
								<Button
									size="sm"
									variant="outline"
									class="w-full"
									href={product.externalUrl || `/shop/${product.slug}`}
									target={product.externalUrl ? '_blank' : undefined}
									rel={product.externalUrl ? 'noopener noreferrer' : undefined}
								>
									{product.externalButtonLabel || 'Beli di Mitra'}
								</Button>
							{:else if product.productType === 'service' && data.storeSettings.whatsappNumber}
								{@const waNum = data.storeSettings.whatsappNumber.replace(/\D/g, '')}
								{@const waText = encodeURIComponent(
									`Halo ${data.storeSettings.storeName}, saya tertarik dengan layanan: ${product.title} (${formatStorePrice(effectivePrice, data.storeSettings)}).`
								)}
								<Button
									size="sm"
									variant="outline"
									class="w-full"
									href="https://wa.me/{waNum}?text={waText}"
									target="_blank"
									rel="noopener noreferrer"
								>
									{product.externalButtonLabel || 'Konsultasi via WhatsApp'}
								</Button>
							{:else}
								<Button
									type="button"
									size="sm"
									variant={addedId === product.id ? 'secondary' : 'default'}
									class="w-full"
									disabled={product.productType === 'physical' && product.stock <= 0}
									onclick={() => quickAdd(product)}
								>
									{#if product.productType === 'physical' && product.stock <= 0}
										Stok Habis
									{:else if addedId === product.id}
										Ditambahkan
									{:else}
										Tambah ke Keranjang
									{/if}
								</Button>
							{/if}
						</div>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>
