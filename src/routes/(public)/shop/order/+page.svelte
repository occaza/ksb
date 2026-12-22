<script lang="ts">
	import { Lock, Package, Search } from 'lucide-svelte';
	import { formatStorePrice, isDigitalDeliveryUnlocked } from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const STATUS_LABELS: Record<string, string> = {
		pending: 'Menunggu Pembayaran',
		paid: 'Sudah Dibayar',
		processing: 'Sedang Diproses',
		shipped: 'Sedang Dikirim',
		completed: 'Selesai',
		cancelled: 'Dibatalkan'
	};
</script>

<svelte:head>
	<title>Cek Status Pesanan | {data.storeSettings.storeName}</title>
</svelte:head>

<section class="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
	<header class="border-b border-border pb-4">
		<nav aria-label="Breadcrumb" class="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
			<a href="/shop" class="hover:text-foreground">Toko</a>
			<span aria-hidden="true">/</span>
			<span class="font-medium text-foreground">Cek Pesanan</span>
		</nav>
		<h1 class="text-2xl font-semibold tracking-tight text-foreground">Cek Status &amp; Akses Pesanan</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			Masukkan nomor pesanan dan email yang digunakan saat checkout untuk melihat status pengiriman atau mengunduh produk digital.
		</p>
	</header>

	<form method="GET" class="grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-12 sm:items-end">
		<div class="space-y-1.5 sm:col-span-5">
			<Label for="ord-num">Nomor Pesanan</Label>
			<Input
				id="ord-num"
				name="order"
				value={data.orderNumber}
				placeholder="KB-20261221-XXXX"
				required
			/>
		</div>
		<div class="space-y-1.5 sm:col-span-5">
			<Label for="ord-email">Email Pemesan</Label>
			<Input
				id="ord-email"
				name="email"
				type="email"
				value={data.email}
				placeholder="nama@email.com"
				required
			/>
		</div>
		<Button type="submit" class="sm:col-span-2">
			<Search class="size-4" aria-hidden="true" />
			Cek
		</Button>
	</form>

	{#if data.notFound}
		<div class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
			Pesanan tidak ditemukan. Periksa kembali nomor pesanan dan email Anda.
		</div>
	{:else if data.order}
		{@const unlocked = isDigitalDeliveryUnlocked(data.order.status)}
		<div class="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
				<div>
					<p class="text-xs text-muted-foreground">Nomor Pesanan</p>
					<p class="font-mono text-base font-semibold text-foreground">{data.order.orderNumber}</p>
				</div>
				<Badge variant={unlocked ? 'default' : 'outline'}>
					{STATUS_LABELS[data.order.status] ?? data.order.status}
				</Badge>
			</div>

			<div class="divide-y divide-border border-b border-border pb-3">
				{#each data.order.items as item (item.productId)}
					<div class="flex items-center justify-between gap-3 py-2.5 text-sm">
						<div class="flex items-center gap-2.5">
							{#if item.imageUrl}
								<img src={item.imageUrl} alt={item.title} class="size-10 rounded border border-border object-cover" />
							{:else}
								<div class="flex size-10 items-center justify-center rounded border border-border bg-muted">
									<Package class="size-4 text-muted-foreground" aria-hidden="true" />
								</div>
							{/if}
							<div>
								<p class="font-medium text-foreground">{item.title}</p>
								<p class="text-xs text-muted-foreground tabular-nums">
									{item.quantity} × {formatStorePrice(item.price, data.storeSettings)}
								</p>
							</div>
						</div>
						<span class="font-medium text-foreground tabular-nums">
							{formatStorePrice(item.price * item.quantity, data.storeSettings)}
						</span>
					</div>
				{/each}
			</div>

			<dl class="space-y-1.5 text-sm">
				<div class="flex justify-between text-muted-foreground">
					<dt>Total Tagihan</dt>
					<dd class="font-semibold text-foreground tabular-nums">
						{formatStorePrice(data.order.total, data.storeSettings)}
					</dd>
				</div>
				{#if data.order.trackingNumber}
					<div class="flex justify-between text-muted-foreground">
						<dt>Nomor Resi</dt>
						<dd class="font-mono font-medium text-foreground">{data.order.trackingNumber}</dd>
					</div>
				{/if}
			</dl>

			{#if data.order.items.some((it) => it.productType === 'digital')}
				<div class="space-y-3 border-t border-border pt-4">
					<h2 class="text-sm font-semibold text-foreground">Akses Produk Digital</h2>
					{#if unlocked}
						<div class="divide-y divide-border rounded-lg border border-border">
							{#each data.order.items.filter((it) => it.digitalUrl || it.digitalDeliveryText) as dItem, idx (idx)}
								<div class="space-y-1.5 p-3.5 text-xs">
									<p class="font-medium text-foreground">{dItem.title}</p>
									{#if dItem.digitalUrl}
										<a
											href={dItem.digitalUrl}
											target="_blank"
											rel="noopener noreferrer"
											class="inline-block font-medium text-primary underline underline-offset-4"
										>
											Unduh / Buka File
										</a>
									{/if}
									{#if dItem.digitalDeliveryText}
										<p class="whitespace-pre-line text-muted-foreground">{dItem.digitalDeliveryText}</p>
									{/if}
								</div>
							{/each}
						</div>
					{:else}
						<div class="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
							<Lock class="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
							<p>
								Akses unduhan masih terkunci karena pesanan berstatus
								<strong class="text-foreground">{STATUS_LABELS[data.order.status] ?? data.order.status}</strong>.
								Silakan konfirmasi pembayaran ke admin agar link unduhan terbuka.
							</p>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</section>
