<script lang="ts">
	import { ArrowLeft, ArrowRight, Minus, Package, Plus, ShoppingCart, Trash2 } from 'lucide-svelte';
	import { onMount } from 'svelte';
	import { formatStorePrice } from '#lib/schemas/store.js';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	onMount(() => {
		cartStore.syncFromLiveProducts(data.liveProducts);
	});

	let freeMin = $derived(data.storeSettings.freeShippingMin);
	let qualifiesFreeShipping = $derived(
		!cartStore.hasPhysicalItems ||
			(typeof freeMin === 'number' && freeMin > 0 && cartStore.subtotal >= freeMin)
	);
	let remainingForFreeShipping = $derived(
		typeof freeMin === 'number' && freeMin > 0 && cartStore.hasPhysicalItems
			? Math.max(0, freeMin - cartStore.subtotal)
			: 0
	);
	let estimatedShipping = $derived(
		qualifiesFreeShipping ? 0 : data.storeSettings.flatShippingCost
	);
</script>

<svelte:head>
	<title>Keranjang Belanja | {data.storeSettings.storeName}</title>
</svelte:head>

<section class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
	<nav aria-label="Tahapan belanja" class="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
		<a href="/shop" class="hover:text-foreground">Toko</a>
		<span aria-hidden="true">/</span>
		<span class="font-medium text-foreground">Keranjang</span>
		<span aria-hidden="true">/</span>
		<span>Checkout</span>
	</nav>

	<header class="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Keranjang Belanja</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				Periksa kembali item dan jumlah sebelum melanjutkan ke pembayaran.
			</p>
		</div>
		<Button variant="ghost" size="sm" href="/shop">
			<ArrowLeft class="size-4" aria-hidden="true" />
			Lanjut Belanja
		</Button>
	</header>

	{#if cartStore.items.length === 0}
		<div class="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
			<ShoppingCart class="size-10 text-muted-foreground/60" aria-hidden="true" />
			<h2 class="mt-4 text-base font-medium text-foreground">Keranjang Anda masih kosong</h2>
			<p class="mt-1 max-w-sm text-sm text-muted-foreground">
				Tambahkan produk dari katalog untuk mulai membuat pesanan.
			</p>
			<Button href="/shop" size="sm" class="mt-5">Jelajahi Produk</Button>
		</div>
	{:else}
		<div class="mt-6 grid items-start gap-6 lg:grid-cols-12">
			<div class="overflow-hidden rounded-xl border border-border bg-card divide-y divide-border lg:col-span-8">
				{#each cartStore.items as item (item.productId)}
					<div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
						<div class="flex min-w-0 items-center gap-4">
							<a
								href="/shop/{item.slug}"
								class="size-18 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:size-20"
							>
								{#if item.imageUrl}
									<img src={item.imageUrl} alt={item.title} class="h-full w-full object-cover" />
								{:else}
									<div class="flex h-full w-full items-center justify-center">
										<Package class="size-5 text-muted-foreground/60" aria-hidden="true" />
									</div>
								{/if}
							</a>
							<div class="min-w-0 space-y-1">
								<div class="flex flex-wrap items-center gap-2">
									<a
										href="/shop/{item.slug}"
										class="truncate text-sm font-semibold text-foreground hover:underline sm:text-base"
									>
										{item.title}
									</a>
									{#if item.productType && item.productType !== 'physical'}
										<Badge variant="outline" class="text-[10px]">
											{item.productType === 'digital' ? 'Digital' : 'Jasa'}
										</Badge>
									{/if}
								</div>
								<p class="text-xs text-muted-foreground tabular-nums">
									{formatStorePrice(item.price, data.storeSettings)} / item
								</p>
							</div>
						</div>

						<div class="flex items-center justify-between gap-4 sm:justify-end">
							<div
								role="group"
								aria-label="Atur jumlah {item.title}"
								class="inline-flex items-center rounded-lg border border-input bg-background"
							>
								<button
									type="button"
									aria-label="Kurangi jumlah {item.title}"
									onclick={() => cartStore.updateQty(item.productId, item.quantity - 1)}
									class="inline-flex size-9 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								>
									<Minus class="size-3.5" aria-hidden="true" />
								</button>
								<span class="min-w-9 text-center text-xs font-medium text-foreground tabular-nums">
									{item.quantity}
								</span>
								<button
									type="button"
									aria-label="Tambah jumlah {item.title}"
									onclick={() => cartStore.updateQty(item.productId, item.quantity + 1)}
									class="inline-flex size-9 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								>
									<Plus class="size-3.5" aria-hidden="true" />
								</button>
							</div>

							<div class="flex items-center gap-3">
								<p class="min-w-24 text-right text-sm font-semibold text-foreground tabular-nums">
									{formatStorePrice(item.price * item.quantity, data.storeSettings)}
								</p>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									onclick={() => cartStore.removeItem(item.productId)}
									aria-label="Hapus {item.title} dari keranjang"
									class="text-muted-foreground hover:text-destructive"
								>
									<Trash2 class="size-4" aria-hidden="true" />
								</Button>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<aside
				aria-label="Ringkasan belanja"
				class="space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:col-span-4"
			>
				<h2 class="text-sm font-semibold text-foreground">Ringkasan Belanja</h2>

				{#if cartStore.hasPhysicalItems && typeof freeMin === 'number' && freeMin > 0}
					<div class="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
						{#if remainingForFreeShipping === 0}
							<span class="font-medium text-foreground">Gratis ongkir aktif</span> untuk pesanan ini.
						{:else}
							Tambah belanja <strong class="text-foreground tabular-nums">{formatStorePrice(remainingForFreeShipping, data.storeSettings)}</strong> lagi untuk gratis ongkir.
						{/if}
					</div>
				{/if}

				<dl class="space-y-2.5 border-t border-border pt-3 text-sm">
					<div class="flex items-center justify-between">
						<dt class="text-muted-foreground">Subtotal ({cartStore.count} item)</dt>
						<dd class="font-medium text-foreground tabular-nums">
							{formatStorePrice(cartStore.subtotal, data.storeSettings)}
						</dd>
					</div>
					<div class="flex items-center justify-between">
						<dt class="text-muted-foreground">Estimasi Ongkir</dt>
						<dd class="font-medium text-foreground tabular-nums">
							{estimatedShipping === 0 ? 'Gratis' : formatStorePrice(estimatedShipping, data.storeSettings)}
						</dd>
					</div>
					<div class="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
						<dt class="text-foreground">Estimasi Total</dt>
						<dd class="text-foreground tabular-nums">
							{formatStorePrice(cartStore.subtotal + estimatedShipping, data.storeSettings)}
						</dd>
					</div>
				</dl>

				<Button href="/checkout" class="w-full">
					Lanjut ke Checkout
					<ArrowRight class="size-4" aria-hidden="true" />
				</Button>
			</aside>
		</div>
	{/if}
</section>
