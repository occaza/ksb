<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ArrowUpRight,
		Check,
		MessageCircle,
		Package,
		Search,
		ShoppingBag,
		ShoppingCart
	} from 'lucide-svelte';
	import { onMount } from 'svelte';
	import {
		formatStorePrice,
		getEffectiveProductPrice,
		hasActiveDiscount
	} from '#lib/schemas/store.js';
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

<section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
	<header class="flex flex-col gap-5 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
				{data.storeSettings.storeName}
			</h1>
			<p class="text-sm text-muted-foreground">
				{data.products.length > 0
					? `${data.products.length} produk tersedia`
					: 'Katalog produk pilihan'}
				{#if data.activeCategory !== 'all'}
					<span> · Kategori {data.activeCategory}</span>
				{/if}
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<form method="GET" action="/shop" class="relative flex-1 sm:flex-initial">
				{#if data.activeCategory !== 'all'}
					<input type="hidden" name="category" value={data.activeCategory} />
				{/if}
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					name="q"
					value={data.searchQuery}
					placeholder="Cari produk..."
					aria-label="Cari produk"
					class="h-9 w-full pl-8.5 text-xs sm:w-56"
				/>
			</form>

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

	{#if data.categories.length > 0}
		<nav
			aria-label="Filter kategori produk"
			class="mt-5 flex items-center gap-2 overflow-x-auto pb-1"
		>
			<Button
				size="xs"
				variant={data.activeCategory === 'all' ? 'default' : 'outline'}
				href={data.searchQuery ? `/shop?q=${encodeURIComponent(data.searchQuery)}` : '/shop'}
				class="shrink-0"
			>
				Semua
			</Button>
			{#each data.categories as cat (cat)}
				{@const href = data.searchQuery
					? `/shop?category=${encodeURIComponent(cat)}&q=${encodeURIComponent(data.searchQuery)}`
					: `/shop?category=${encodeURIComponent(cat)}`}
				<Button
					size="xs"
					variant={data.activeCategory === cat ? 'default' : 'outline'}
					{href}
					class="shrink-0"
				>
					{cat}
				</Button>
			{/each}
		</nav>
	{/if}

	{#if data.products.length === 0}
		<div class="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
			<Package class="size-10 text-muted-foreground/50" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">Produk tidak ditemukan</p>
			<p class="mt-1 max-w-sm text-xs text-muted-foreground">
				Belum ada produk yang cocok dengan pencarian atau kategori ini.
			</p>
			{#if data.activeCategory !== 'all' || data.searchQuery}
				<Button href="/shop" variant="outline" size="sm" class="mt-4">
					Lihat Semua Produk
				</Button>
			{/if}
		</div>
	{:else}
		<div class="mt-6 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
			{#each data.products as product (product.id)}
				{@const effectivePrice = getEffectiveProductPrice(product)}
				{@const disc = discountPercent(product)}
				{@const outOfStock = product.productType === 'physical' && product.stock <= 0}
				<article class="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/20">
					<a
						href="/shop/{product.slug}"
						class="relative block aspect-square overflow-hidden bg-muted"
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
						<span class="truncate text-[11px] font-medium text-muted-foreground">
							{product.category}
						</span>

						<a
							href="/shop/{product.slug}"
							class="mt-1 line-clamp-2 text-sm leading-snug font-medium text-foreground hover:underline"
						>
							{product.title}
						</a>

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
									class="w-full text-xs"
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
									class="w-full text-xs"
									href="https://wa.me/{waNum}?text={waText}"
									target="_blank"
									rel="noopener noreferrer"
								>
									<MessageCircle class="size-3.5 shrink-0" aria-hidden="true" />
									<span class="truncate">{product.externalButtonLabel || 'Chat WhatsApp'}</span>
								</Button>
							{:else if product.productType === 'service'}
								<Button size="sm" variant="outline" class="w-full text-xs" href="/shop/{product.slug}">
									Lihat Layanan
								</Button>
							{:else}
								<div class="flex items-center gap-1.5">
									<Button
										type="button"
										size="sm"
										class="flex-1 text-xs"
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
</section>
