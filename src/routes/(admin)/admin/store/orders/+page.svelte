<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		Check,
		ChevronDown,
		ChevronUp,
		Copy,
		ExternalLink,
		MessageCircle,
		Package,
		Search,
		ShoppingBag
	} from 'lucide-svelte';
	import {
		formatStorePrice,
		isDigitalDeliveryUnlocked,
		ORDER_STATUSES,
		PAYMENT_METHODS,
		type OrderRecord
	} from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let statusFilter = $state<'all' | OrderRecord['status']>('all');
	let paymentFilter = $state<'all' | OrderRecord['paymentMethod']>('all');
	let searchQuery = $state('');
	let expandedId = $state<string | null>(null);
	let savingId = $state<string | null>(null);
	let copiedOrderId = $state<string | null>(null);

	const STATUS_LABELS: Record<OrderRecord['status'], string> = {
		pending: 'Menunggu Bayar',
		paid: 'Sudah Dibayar',
		processing: 'Diproses',
		shipped: 'Dikirim',
		completed: 'Selesai',
		cancelled: 'Dibatalkan'
	};

	const STATUS_BADGE_CLASSES: Record<OrderRecord['status'], string> = {
		pending: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		paid: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
		processing: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
		shipped: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
		completed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
		cancelled: 'border-destructive/40 bg-destructive/10 text-destructive'
	};

	const PAYMENT_LABELS: Record<OrderRecord['paymentMethod'], string> = {
		aulaa: 'Aulaa Online',
		bank_transfer: 'Transfer Bank',
		whatsapp: 'WhatsApp',
		cod: 'COD'
	};

	let summary = $derived.by(() => {
		let pending = 0;
		let toProcess = 0;
		let shipped = 0;
		let paidRevenue = 0;

		for (const o of data.orders) {
			if (o.status === 'pending') pending += 1;
			if (o.status === 'paid' || o.status === 'processing') toProcess += 1;
			if (o.status === 'shipped') shipped += 1;
			if (isDigitalDeliveryUnlocked(o.status)) paidRevenue += o.total;
		}
		return { pending, toProcess, shipped, paidRevenue };
	});

	let statusCounts = $derived.by(() => {
		const counts: Record<string, number> = { all: data.orders.length };
		for (const st of ORDER_STATUSES) counts[st] = 0;
		for (const o of data.orders) {
			counts[o.status] = (counts[o.status] ?? 0) + 1;
		}
		return counts;
	});

	let filteredOrders = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.orders.filter((o) => {
			if (statusFilter !== 'all' && o.status !== statusFilter) return false;
			if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
			if (!q) return true;
			return (
				o.orderNumber.toLowerCase().includes(q) ||
				o.customerName.toLowerCase().includes(q) ||
				o.customerEmail.toLowerCase().includes(q) ||
				o.customerPhone.toLowerCase().includes(q) ||
				o.trackingNumber.toLowerCase().includes(q)
			);
		});
	});

	function resetFilters() {
		statusFilter = 'all';
		paymentFilter = 'all';
		searchQuery = '';
	}

	function formatOrderDate(iso: string): string {
		return new Date(iso).toLocaleString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function toWaHref(order: OrderRecord): string {
		const digits = order.customerPhone.replace(/\D/g, '');
		const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
		const text = encodeURIComponent(
			`Halo ${order.customerName}, terkait pesanan ${order.orderNumber} di ${data.storeSettings.storeName}...`
		);
		return `https://wa.me/${intl}?text=${text}`;
	}

	async function copyOrderNumber(order: OrderRecord) {
		if (typeof navigator === 'undefined') return;
		try {
			await navigator.clipboard.writeText(order.orderNumber);
			copiedOrderId = order.id;
			setTimeout(() => {
				if (copiedOrderId === order.id) copiedOrderId = null;
			}, 1500);
		} catch {
			// Abaikan jika clipboard diblokir browser
		}
	}
</script>

<svelte:head>
	<title>Orders | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-wrap items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Orders</h1>
			<p class="text-sm text-muted-foreground">
				Pantau pembayaran, detail pengiriman, dan perbarui status pesanan pelanggan.
			</p>
		</div>
		<Button variant="outline" size="sm" href="/shop" target="_blank" rel="noopener noreferrer">
			Lihat Toko
			<ExternalLink class="size-3.5" aria-hidden="true" />
		</Button>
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

	{#if data.orders.length > 0}
		<dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Menunggu Bayar</dt>
				<dd
					class={cn(
						'mt-1 text-lg font-semibold tabular-nums',
						summary.pending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
					)}
				>
					{summary.pending} <span class="text-xs font-normal text-muted-foreground">pesanan</span>
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Perlu Diproses</dt>
				<dd class="mt-1 text-lg font-semibold text-foreground tabular-nums">
					{summary.toProcess} <span class="text-xs font-normal text-muted-foreground">pesanan</span>
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Sedang Dikirim</dt>
				<dd class="mt-1 text-lg font-semibold text-foreground tabular-nums">
					{summary.shipped} <span class="text-xs font-normal text-muted-foreground">pesanan</span>
				</dd>
			</div>
			<div class="rounded-xl border border-border bg-card px-4 py-3">
				<dt class="text-xs text-muted-foreground">Total Pemasukan</dt>
				<dd class="mt-1 truncate text-lg font-semibold text-foreground tabular-nums">
					{formatStorePrice(summary.paidRevenue, data.storeSettings)}
				</dd>
			</div>
		</dl>
	{/if}

	<div class="space-y-3">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div class="flex flex-wrap items-center gap-2">
				<select
					aria-label="Filter metode pembayaran"
					bind:value={paymentFilter}
					class="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<option value="all">Semua Pembayaran</option>
					{#each PAYMENT_METHODS as pm (pm)}
						<option value={pm}>{PAYMENT_LABELS[pm]}</option>
					{/each}
				</select>
			</div>

			<div class="relative w-full sm:w-72">
				<Search
					class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					aria-label="Cari pesanan"
					placeholder="Cari no. order, nama, email, resi..."
					bind:value={searchQuery}
					class="h-8 pl-8 text-xs"
				/>
			</div>
		</div>

		<nav
			aria-label="Filter status pesanan"
			class="flex items-center gap-1 overflow-x-auto border-b border-border pb-2"
		>
			<button
				type="button"
				onclick={() => (statusFilter = 'all')}
				class={cn(
					'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
					statusFilter === 'all'
						? 'bg-foreground text-background'
						: 'text-muted-foreground hover:bg-muted hover:text-foreground'
				)}
			>
				<span>Semua</span>
				<span class="text-[11px] opacity-75 tabular-nums">{statusCounts.all}</span>
			</button>
			{#each ORDER_STATUSES as st (st)}
				{@const active = statusFilter === st}
				<button
					type="button"
					onclick={() => (statusFilter = st)}
					class={cn(
						'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
						active
							? 'bg-foreground text-background'
							: 'text-muted-foreground hover:bg-muted hover:text-foreground'
					)}
				>
					<span>{STATUS_LABELS[st]}</span>
					<span class="text-[11px] opacity-75 tabular-nums">{statusCounts[st] ?? 0}</span>
				</button>
			{/each}
		</nav>
	</div>

	{#if filteredOrders.length === 0}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
			<ShoppingBag class="size-10 text-muted-foreground/50" aria-hidden="true" />
			{#if data.orders.length === 0}
				<p class="mt-3 text-sm font-medium text-foreground">Belum ada pesanan</p>
				<p class="mt-1 max-w-sm text-xs text-muted-foreground">
					Pesanan yang masuk dari halaman checkout akan muncul di sini.
				</p>
			{:else}
				<p class="mt-3 text-sm font-medium text-foreground">Pesanan tidak ditemukan</p>
				<p class="mt-1 max-w-sm text-xs text-muted-foreground">
					Tidak ada pesanan yang cocok dengan filter atau kata kunci pencarian.
				</p>
				<Button type="button" variant="outline" size="sm" onclick={resetFilters} class="mt-4">
					Reset Filter
				</Button>
			{/if}
		</div>
	{:else}
		<div class="space-y-3">
			{#each filteredOrders as order (order.id)}
				{@const isExpanded = expandedId === order.id}
				{@const hasPhysical = order.items.some((i) => (i.productType ?? 'physical') === 'physical')}
				{@const hasDigital = order.items.some((i) => i.productType === 'digital')}
				{@const totalUnits = order.items.reduce((acc, it) => acc + it.quantity, 0)}

				<article class="overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/20">
					<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
						<div class="min-w-0 space-y-1">
							<div class="flex flex-wrap items-center gap-2">
								<button
									type="button"
									onclick={() => copyOrderNumber(order)}
									title="Salin nomor pesanan"
									class="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground hover:underline"
								>
									<span>{order.orderNumber}</span>
									{#if copiedOrderId === order.id}
										<Check class="size-3 text-emerald-600" aria-hidden="true" />
									{:else}
										<Copy class="size-3 text-muted-foreground" aria-hidden="true" />
									{/if}
								</button>

								<span
									class={cn(
										'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
										STATUS_BADGE_CLASSES[order.status]
									)}
								>
									{STATUS_LABELS[order.status]}
								</span>

								<Badge variant="outline" class="text-[11px]">
									{PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
								</Badge>

								{#if hasPhysical && hasDigital}
									<Badge variant="secondary" class="text-[10px]">Fisik &amp; Digital</Badge>
								{:else if hasDigital}
									<Badge variant="secondary" class="text-[10px]">Digital</Badge>
								{/if}
							</div>

							<p class="truncate text-xs text-muted-foreground">
								<span class="font-medium text-foreground">{order.customerName}</span>
								· {totalUnits} item
								· {formatOrderDate(order.createdAt)}
								{#if order.trackingNumber}
									· Resi: <span class="font-mono text-foreground">{order.trackingNumber}</span>
								{/if}
							</p>
						</div>

						<div class="flex items-center gap-3">
							<div class="text-right">
								<p class="text-sm font-semibold text-foreground tabular-nums sm:text-base">
									{formatStorePrice(order.total, data.storeSettings)}
								</p>
								{#if order.shippingCost > 0}
									<p class="text-[11px] text-muted-foreground tabular-nums">
										Ongkir {formatStorePrice(order.shippingCost, data.storeSettings)}
									</p>
								{/if}
							</div>

							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-expanded={isExpanded}
								aria-label={isExpanded ? 'Tutup detail pesanan' : 'Lihat detail pesanan'}
								onclick={() => (expandedId = isExpanded ? null : order.id)}
							>
								{#if isExpanded}
									<ChevronUp class="size-4" aria-hidden="true" />
								{:else}
									<ChevronDown class="size-4" aria-hidden="true" />
								{/if}
							</Button>
						</div>
					</div>

					{#if isExpanded}
						<div class="space-y-4 border-t border-border bg-muted/20 px-4 py-4 sm:px-5">
							<div class="grid gap-4 md:grid-cols-2">
								<div class="space-y-2 text-xs">
									<div class="flex items-center justify-between gap-2">
										<h2 class="font-semibold text-foreground">Informasi Pembeli</h2>
										{#if order.customerPhone}
											<a
												href={toWaHref(order)}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex items-center gap-1 font-medium text-primary hover:underline"
											>
												<MessageCircle class="size-3.5" aria-hidden="true" />
												Chat WhatsApp
											</a>
										{/if}
									</div>
									<dl class="space-y-1 text-muted-foreground">
										<div>
											<dt class="inline">Email: </dt>
											<dd class="inline text-foreground">{order.customerEmail}</dd>
										</div>
										<div>
											<dt class="inline">Telepon: </dt>
											<dd class="inline text-foreground tabular-nums">{order.customerPhone}</dd>
										</div>
										{#if order.shippingAddress}
											<div>
												<dt class="inline">Alamat: </dt>
												<dd class="inline text-foreground">{order.shippingAddress}</dd>
											</div>
										{/if}
										{#if order.notes}
											<div class="pt-1">
												<dt class="font-medium text-foreground">Catatan Pembeli:</dt>
												<dd class="mt-0.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-foreground">
													{order.notes}
												</dd>
											</div>
										{/if}
									</dl>
								</div>

								<div class="space-y-2 text-xs">
									<h2 class="font-semibold text-foreground">Rincian Item</h2>
									<div class="divide-y divide-border rounded-lg border border-border bg-background">
										{#each order.items as item, idx (idx)}
											<div class="flex items-center justify-between gap-3 px-3 py-2">
												<div class="flex min-w-0 items-center gap-2">
													<Package class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
													<span class="truncate text-foreground">{item.title}</span>
													<span class="shrink-0 text-muted-foreground tabular-nums">×{item.quantity}</span>
												</div>
												<span class="shrink-0 font-medium text-foreground tabular-nums">
													{formatStorePrice(item.price * item.quantity, data.storeSettings)}
												</span>
											</div>
										{/each}
										<div class="flex justify-between px-3 py-1.5 text-muted-foreground">
											<span>Subtotal</span>
											<span class="tabular-nums">{formatStorePrice(order.subtotal, data.storeSettings)}</span>
										</div>
										<div class="flex justify-between px-3 py-1.5 text-muted-foreground">
											<span>Ongkos Kirim</span>
											<span class="tabular-nums">
												{order.shippingCost > 0
													? formatStorePrice(order.shippingCost, data.storeSettings)
													: 'Gratis'}
											</span>
										</div>
										<div class="flex justify-between px-3 py-2 font-semibold text-foreground">
											<span>Total</span>
											<span class="tabular-nums">{formatStorePrice(order.total, data.storeSettings)}</span>
										</div>
									</div>
								</div>
							</div>

							<form
								method="POST"
								action="?/updateStatus"
								use:enhance={() => {
									savingId = order.id;
									return async ({ update }) => {
										await update({ reset: false });
										savingId = null;
									};
								}}
								class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"
							>
								<input type="hidden" name="id" value={order.id} />
								<div class="flex flex-wrap items-center gap-2">
									<select
										name="status"
										aria-label="Ubah status pesanan"
										value={order.status}
										class="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									>
										{#each ORDER_STATUSES as st (st)}
											<option value={st}>{STATUS_LABELS[st]}</option>
										{/each}
									</select>
									<Input
										name="trackingNumber"
										aria-label="Nomor resi pengiriman"
										placeholder="Nomor resi (opsional)"
										value={order.trackingNumber}
										class="h-8 w-56 bg-background text-xs"
									/>
								</div>

								<div class="flex items-center gap-2">
									<Button
										type="button"
										variant="ghost"
										size="xs"
										href="/shop/order?order={encodeURIComponent(order.orderNumber)}&email={encodeURIComponent(order.customerEmail)}"
										target="_blank"
										rel="noopener noreferrer"
									>
										Halaman Lacak
										<ExternalLink class="size-3" aria-hidden="true" />
									</Button>
									<Button type="submit" size="xs" disabled={savingId === order.id}>
										{savingId === order.id ? 'Menyimpan...' : 'Simpan Status'}
									</Button>
								</div>
							</form>
						</div>
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</div>
