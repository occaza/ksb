<script lang="ts">
	import { enhance } from '$app/forms';
	import { ShoppingBag } from 'lucide-svelte';
	import { formatStorePrice, ORDER_STATUSES } from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let statusFilter = $state<string>('all');

	let filteredOrders = $derived(
		statusFilter === 'all' ? data.orders : data.orders.filter((o) => o.status === statusFilter)
	);
</script>

<svelte:head>
	<title>Orders | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Orders</h1>
			<p class="text-sm text-muted-foreground">
				Pantau pesanan pelanggan, metode pembayaran, dan perbarui status pengiriman.
			</p>
		</div>
		<select
			aria-label="Filter status pesanan"
			bind:value={statusFilter}
			class="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground"
		>
			<option value="all">Semua Status ({data.orders.length})</option>
			{#each ORDER_STATUSES as st (st)}
				<option value={st}>{st.toUpperCase()}</option>
			{/each}
		</select>
	</div>

	{#if form?.success}
		<div class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
			{form.success}
		</div>
	{/if}
	{#if form?.error}
		<div class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
			{form.error}
		</div>
	{/if}

	{#if filteredOrders.length === 0}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
			<ShoppingBag class="size-10 text-muted-foreground/60" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">Belum ada pesanan</p>
			<p class="mt-1 text-xs text-muted-foreground">
				Pesanan yang masuk dari halaman checkout akan muncul di sini.
			</p>
		</div>
	{:else}
		<div class="space-y-4">
			{#each filteredOrders as order (order.id)}
				<div class="rounded-xl border border-border bg-card p-5 space-y-4">
					<div class="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
						<div>
							<div class="flex items-center gap-2">
								<span class="font-mono text-sm font-semibold text-foreground">{order.orderNumber}</span>
								<Badge variant={order.status === 'cancelled' ? 'destructive' : 'secondary'}>
									{order.status}
								</Badge>
								<Badge variant="outline">{order.paymentMethod}</Badge>
							</div>
							<p class="mt-1 text-xs text-muted-foreground">
								{order.customerName} · {order.customerEmail} · {order.customerPhone}
							</p>
							<p class="mt-0.5 text-xs text-muted-foreground">
								Alamat: {order.shippingAddress}
							</p>
						</div>
						<div class="text-right">
							<p class="text-base font-semibold text-foreground">
								{formatStorePrice(order.total, data.storeSettings)}
							</p>
							<p class="text-[11px] text-muted-foreground">
								{new Date(order.createdAt).toLocaleString('id-ID')}
							</p>
						</div>
					</div>

					<div class="space-y-1 text-xs">
						{#each order.items as item, idx (idx)}
							<div class="flex items-center justify-between text-foreground">
								<span>{item.title} × {item.quantity}</span>
								<span>{formatStorePrice(item.price * item.quantity, data.storeSettings)}</span>
							</div>
						{/each}
					</div>

					<form method="POST" action="?/updateStatus" use:enhance class="flex flex-wrap items-center gap-2 pt-1">
						<input type="hidden" name="id" value={order.id} />
						<select
							name="status"
							aria-label="Status pesanan"
							value={order.status}
							class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
						>
							{#each ORDER_STATUSES as st (st)}
								<option value={st}>{st}</option>
							{/each}
						</select>
						<Input
							name="trackingNumber"
							placeholder="Nomor resi (opsional)"
							value={order.trackingNumber}
							class="h-8 w-52 text-xs"
						/>
						<Button type="submit" size="xs" variant="outline">Simpan Status</Button>
					</form>
				</div>
			{/each}
		</div>
	{/if}
</div>
