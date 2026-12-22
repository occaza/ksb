<script lang="ts">
	import {
		ArrowRight,
		Check,
		ExternalLink,
		MessageCircle,
		Minus,
		Package,
		Plus,
		ShoppingCart
	} from 'lucide-svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		formatStorePrice,
		getEffectiveProductPrice,
		hasActiveDiscount
	} from '#lib/schemas/store.js';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let qty = $state(1);
	let added = $state(false);

	onMount(() => {
		cartStore.init();
	});

	let effectivePrice = $derived(getEffectiveProductPrice(data.product));
	let discounted = $derived(hasActiveDiscount(data.product));
	let discountPercent = $derived(
		discounted && data.product.price > 0
			? Math.round(((data.product.price - effectivePrice) / data.product.price) * 100)
			: 0
	);
	let maxQty = $derived(data.product.productType === 'physical' ? Math.max(1, data.product.stock) : 999);

	function handleAdd() {
		cartStore.addItem(
			{
				productId: data.product.id,
				title: data.product.title,
				slug: data.product.slug,
				price: effectivePrice,
				imageUrl: data.product.imageUrl,
				productType: data.product.productType
			},
			qty
		);
		added = true;
		setTimeout(() => (added = false), 2200);
	}

	function handleBuyNow() {
		handleAdd();
		void goto('/checkout');
	}
</script>

<svelte:head>
	<title>{data.product.title} | {data.storeSettings.storeName}</title>
	{#if data.product.summary}
		<meta name="description" content={data.product.summary} />
	{/if}
</svelte:head>

<article class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
	<!-- Breadcrumb & Keranjang -->
	<div class="mb-6 flex flex-wrap items-center justify-between gap-3">
		<nav aria-label="Breadcrumb produk" class="flex items-center gap-2 text-xs text-muted-foreground">
			<a href="/shop" class="hover:text-foreground">Toko</a>
			<span aria-hidden="true">/</span>
			<a
				href="/shop?category={encodeURIComponent(data.product.category)}"
				class="hover:text-foreground"
			>
				{data.product.category}
			</a>
			<span aria-hidden="true">/</span>
			<span class="max-w-48 truncate font-medium text-foreground sm:max-w-xs">
				{data.product.title}
			</span>
		</nav>

		<Button variant="outline" size="sm" href="/cart">
			<ShoppingCart class="size-4" aria-hidden="true" />
			<span>Keranjang</span>
			{#if cartStore.count > 0}
				<span class="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
					{cartStore.count}
				</span>
			{/if}
		</Button>
	</div>

	<!-- Showcase 2 Kolom -->
	<div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
		<!-- Visual Produk (1:1) -->
		<div class="overflow-hidden rounded-2xl border border-border bg-muted lg:col-span-6">
			{#if data.product.imageUrl}
				<img
					src={data.product.imageUrl}
					alt={data.product.title}
					class="aspect-square w-full object-cover"
				/>
			{:else}
				<div class="flex aspect-square items-center justify-center">
					<Package class="size-16 text-muted-foreground/35" aria-hidden="true" />
				</div>
			{/if}
		</div>

		<!-- Info & Aksi Pembelian -->
		<div class="space-y-6 lg:sticky lg:top-20 lg:col-span-6">
			<div class="space-y-3">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="outline">{data.product.category}</Badge>
					{#if data.product.productType === 'digital'}
						<Badge variant="secondary">Produk Digital</Badge>
					{:else if data.product.productType === 'service'}
						<Badge variant="secondary">Layanan / Jasa</Badge>
					{:else if data.product.productType === 'affiliate'}
						<Badge variant="secondary">Produk Mitra</Badge>
					{/if}
					{#if data.product.sku}
						<span class="text-xs text-muted-foreground">SKU: {data.product.sku}</span>
					{/if}
				</div>

				<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
					{data.product.title}
				</h1>

				<div class="flex flex-wrap items-baseline gap-3">
					<span class="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
						{formatStorePrice(effectivePrice, data.storeSettings)}
					</span>
					{#if discounted}
						<span class="text-base text-muted-foreground line-through tabular-nums">
							{formatStorePrice(data.product.price, data.storeSettings)}
						</span>
						<Badge variant="secondary" class="text-xs tabular-nums">
							Hemat {discountPercent}%
						</Badge>
					{/if}
				</div>

				{#if data.product.summary}
					<p class="text-sm leading-relaxed text-muted-foreground">
						{data.product.summary}
					</p>
				{/if}
			</div>

			<!-- Blok Aksi Beli -->
			<div class="space-y-4 border-y border-border py-5">
				{#if data.product.productType === 'affiliate'}
					<Button
						size="lg"
						class="w-full"
						href={data.product.externalUrl || '#'}
						target={data.product.externalUrl ? '_blank' : undefined}
						rel={data.product.externalUrl ? 'noopener noreferrer' : undefined}
					>
						<span>{data.product.externalButtonLabel || 'Beli di Mitra'}</span>
						<ExternalLink class="size-4" aria-hidden="true" />
					</Button>
					<p class="text-xs text-muted-foreground">
						Anda akan diarahkan ke halaman mitra resmi untuk menyelesaikan pembelian.
					</p>
				{:else if data.product.productType === 'service' && data.storeSettings.whatsappNumber}
					{@const waNum = data.storeSettings.whatsappNumber.replace(/\D/g, '')}
					{@const waText = encodeURIComponent(
						`Halo ${data.storeSettings.storeName}, saya tertarik dengan layanan: ${data.product.title} (${formatStorePrice(effectivePrice, data.storeSettings)}).`
					)}
					<Button
						size="lg"
						class="w-full"
						href="https://wa.me/{waNum}?text={waText}"
						target="_blank"
						rel="noopener noreferrer"
					>
						<MessageCircle class="size-4" aria-hidden="true" />
						<span>{data.product.externalButtonLabel || 'Konsultasi via WhatsApp'}</span>
					</Button>
					<p class="text-xs text-muted-foreground">
						Diskusikan kebutuhan proyek atau jadwal layanan langsung dengan tim kami melalui WhatsApp.
					</p>
				{:else}
					<div class="flex items-center gap-3">
						<div
							role="group"
							aria-label="Atur jumlah pembelian"
							class="inline-flex h-10 items-center rounded-lg border border-input bg-background"
						>
							<button
								type="button"
								aria-label="Kurangi jumlah"
								onclick={() => (qty = Math.max(1, qty - 1))}
								class="inline-flex size-10 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<Minus class="size-3.5" aria-hidden="true" />
							</button>
							<span class="min-w-10 text-center text-sm font-medium text-foreground tabular-nums">
								{qty}
							</span>
							<button
								type="button"
								aria-label="Tambah jumlah"
								onclick={() => (qty = Math.min(maxQty, qty + 1))}
								class="inline-flex size-10 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<Plus class="size-3.5" aria-hidden="true" />
							</button>
						</div>

						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={data.product.productType === 'physical' && data.product.stock <= 0}
							onclick={handleAdd}
							class="flex-1"
						>
							{#if data.product.productType === 'physical' && data.product.stock <= 0}
								Stok Habis
							{:else if added}
								<Check class="size-4" aria-hidden="true" />
								Ditambahkan
							{:else}
								<ShoppingCart class="size-4" aria-hidden="true" />
								Tambah ke Keranjang
							{/if}
						</Button>
					</div>

					<Button
						type="button"
						size="lg"
						disabled={data.product.productType === 'physical' && data.product.stock <= 0}
						onclick={handleBuyNow}
						class="w-full"
					>
						Beli Sekarang
						<ArrowRight class="size-4" aria-hidden="true" />
					</Button>

					{#if added || cartStore.count > 0}
						<Button variant="outline" size="sm" href="/cart" class="w-full">
							Lihat Keranjang &amp; Checkout
							<ArrowRight class="size-3.5" aria-hidden="true" />
						</Button>
					{/if}
				{/if}
			</div>

			<!-- Info Faktual Pengiriman / Stok -->
			<div class="space-y-1.5 text-xs text-muted-foreground">
				{#if data.product.productType === 'physical'}
					{@const grams = data.product.weightGrams ?? 500}
					<p>
						Ketersediaan:
						<strong class="text-foreground tabular-nums">
							{data.product.stock > 0 ? `${data.product.stock} unit tersedia` : 'Habis'}
						</strong>
						<span aria-hidden="true">·</span>
						Berat:
						<strong class="text-foreground tabular-nums">
							{grams >= 1000 ? `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)} kg` : `${grams} gram`}
						</strong>
					</p>
					{#if typeof data.storeSettings.freeShippingMin === 'number' && data.storeSettings.freeShippingMin > 0}
						<p>
							Gratis ongkir untuk total belanja minimal
							<strong class="text-foreground tabular-nums">
								{formatStorePrice(data.storeSettings.freeShippingMin, data.storeSettings)}
							</strong>.
						</p>
					{/if}
				{:else if data.product.productType === 'digital'}
					<p>Akses file atau instruksi unduhan ditampilkan setelah pesanan dibuat.</p>
				{/if}
			</div>
		</div>
	</div>

	<!-- Deskripsi Lengkap -->
	{#if data.product.description}
		<section aria-labelledby="product-desc-heading" class="mt-12 border-t border-border pt-8">
			<h2 id="product-desc-heading" class="text-lg font-semibold tracking-tight text-foreground">
				Detail &amp; Deskripsi
			</h2>
			<div class="prose prose-sm mt-4 max-w-3xl leading-relaxed text-muted-foreground dark:prose-invert">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html data.product.description}
			</div>
		</section>
	{/if}

	<!-- Produk Terkait -->
	{#if data.relatedProducts.length > 0}
		<section aria-labelledby="related-products-heading" class="mt-12 border-t border-border pt-8">
			<div class="flex items-center justify-between gap-3">
				<h2 id="related-products-heading" class="text-lg font-semibold tracking-tight text-foreground">
					Produk Lainnya
				</h2>
				<Button variant="ghost" size="sm" href="/shop">
					Lihat Semua
					<ArrowRight class="size-3.5" aria-hidden="true" />
				</Button>
			</div>
			<div class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
				{#each data.relatedProducts as item (item.id)}
					{@const itemPrice = getEffectiveProductPrice(item)}
					<a
						href="/shop/{item.slug}"
						class="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-sm"
					>
						<div class="aspect-4/3 overflow-hidden bg-muted">
							{#if item.imageUrl}
								<img
									src={item.imageUrl}
									alt={item.title}
									class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
								/>
							{:else}
								<div class="flex h-full w-full items-center justify-center">
									<Package class="size-8 text-muted-foreground/40" aria-hidden="true" />
								</div>
							{/if}
						</div>
						<div class="space-y-1 p-3.5">
							<p class="text-[11px] text-muted-foreground">{item.category}</p>
							<p class="truncate text-sm font-medium text-foreground group-hover:underline">
								{item.title}
							</p>
							<p class="text-sm font-semibold text-foreground tabular-nums">
								{formatStorePrice(itemPrice, data.storeSettings)}
							</p>
						</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}
</article>
