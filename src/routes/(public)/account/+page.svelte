<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		Download,
		ExternalLink,
		KeyRound,
		Lock,
		LogOut,
		Package,
		ShoppingBag,
		User
	} from 'lucide-svelte';
	import { formatStorePrice, isDigitalDeliveryUnlocked } from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type AccountTab = 'orders' | 'downloads' | 'profile' | 'security';
	let activeTab = $state<AccountTab>('orders');
	let savingProfile = $state(false);
	let savingPassword = $state(false);

	$effect(() => {
		if (form?.section === 'profile') activeTab = 'profile';
		else if (form?.section === 'security') activeTab = 'security';
	});

	const STATUS_LABELS: Record<string, string> = {
		pending: 'Menunggu Pembayaran',
		paid: 'Sudah Dibayar',
		processing: 'Diproses',
		shipped: 'Dikirim',
		completed: 'Selesai',
		cancelled: 'Dibatalkan'
	};

	let digitalEntries = $derived.by(() =>
		data.orders.flatMap((order) =>
			order.items
				.filter((it) => it.productType === 'digital')
				.map((item) => ({
					orderNumber: order.orderNumber,
					orderStatus: order.status,
					createdAt: order.createdAt,
					unlocked: isDigitalDeliveryUnlocked(order.status),
					item
				}))
		)
	);

	let initials = $derived.by(() => {
		const base = (data.profile.fullName || data.userEmail || 'U').trim();
		return base.slice(0, 2).toUpperCase();
	});
</script>

<svelte:head>
	<title>Akun Saya | {data.settings.siteName}</title>
</svelte:head>

<section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
	<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
		<div class="flex items-center gap-3.5">
			<div class="flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-foreground">
				{initials}
			</div>
			<div class="min-w-0">
				<h1 class="truncate text-xl font-semibold tracking-tight text-foreground">
					{data.profile.fullName || 'Akun Saya'}
				</h1>
				<p class="truncate text-sm text-muted-foreground">{data.userEmail}</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if data.storeEnabled}
				<Button href="/shop" variant="outline" size="sm">
					<ShoppingBag class="size-3.5" aria-hidden="true" />
					Katalog Toko
				</Button>
			{/if}
			{#if data.isAdminUser}
				<Button href="/admin" variant="outline" size="sm">Dashboard Admin</Button>
			{/if}
			<form method="POST" action="/logout">
				<Button type="submit" variant="ghost" size="sm">
					<LogOut class="size-3.5" aria-hidden="true" />
					Keluar
				</Button>
			</form>
		</div>
	</header>

	<div class="mt-6 grid gap-8 lg:grid-cols-12">
		<!-- Navigasi Akun -->
		<nav aria-label="Menu akun" class="lg:col-span-3">
			<div class="flex gap-1 overflow-x-auto border-b border-border pb-2 lg:flex-col lg:border-b-0 lg:pb-0">
				{#if data.storeEnabled}
					<button
						type="button"
						onclick={() => (activeTab = 'orders')}
						class="flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors {activeTab === 'orders'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}"
					>
						<span class="flex items-center gap-2.5">
							<Package class="size-4" aria-hidden="true" />
							Pesanan Saya
						</span>
						<span class="text-xs tabular-nums text-muted-foreground">{data.orders.length}</span>
					</button>
					<button
						type="button"
						onclick={() => (activeTab = 'downloads')}
						class="flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors {activeTab === 'downloads'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}"
					>
						<span class="flex items-center gap-2.5">
							<Download class="size-4" aria-hidden="true" />
							Unduhan Digital
						</span>
						<span class="text-xs tabular-nums text-muted-foreground">{digitalEntries.length}</span>
					</button>
				{/if}
				<button
					type="button"
					onclick={() => (activeTab = 'profile')}
					class="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors {activeTab === 'profile'
						? 'bg-muted text-foreground'
						: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}"
				>
					<User class="size-4" aria-hidden="true" />
					Profil &amp; Alamat
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'security')}
					class="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors {activeTab === 'security'
						? 'bg-muted text-foreground'
						: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}"
				>
					<KeyRound class="size-4" aria-hidden="true" />
					Keamanan
				</button>
			</div>
		</nav>

		<!-- Konten Utama -->
		<div class="min-w-0 lg:col-span-9">
			{#if activeTab === 'orders' && data.storeEnabled && data.storeSettings}
				<div class="space-y-4">
					<div class="flex items-baseline justify-between gap-2">
						<h2 class="text-base font-semibold text-foreground">Riwayat Pesanan</h2>
						<span class="text-xs text-muted-foreground tabular-nums">
							{data.orders.length} pesanan
						</span>
					</div>

					{#if data.orders.length === 0}
						<div class="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
							<Package class="mx-auto size-9 text-muted-foreground/60" aria-hidden="true" />
							<p class="mt-3 text-sm font-medium text-foreground">Belum ada pesanan</p>
							<p class="mt-1 text-xs text-muted-foreground">
								Pesanan yang dibuat memakai email {data.userEmail} akan tampil otomatis di sini.
							</p>
							<Button href="/shop" size="sm" class="mt-5">Mulai Belanja</Button>
						</div>
					{:else}
						<div class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
							{#each data.orders as order (order.id)}
								{@const unlocked = isDigitalDeliveryUnlocked(order.status)}
								<article class="space-y-3 p-5">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div class="flex flex-wrap items-center gap-2.5">
											<span class="font-mono text-sm font-semibold text-foreground">
												{order.orderNumber}
											</span>
											<Badge variant={unlocked ? 'default' : 'outline'}>
												{STATUS_LABELS[order.status] ?? order.status}
											</Badge>
										</div>
										<div class="text-right">
											<p class="text-sm font-semibold text-foreground tabular-nums">
												{formatStorePrice(order.total, data.storeSettings)}
											</p>
											<p class="text-xs text-muted-foreground tabular-nums">
												{new Date(order.createdAt).toLocaleDateString('id-ID', {
													day: '2-digit',
													month: 'short',
													year: 'numeric'
												})}
											</p>
										</div>
									</div>

									<ul class="space-y-1.5 text-xs text-muted-foreground">
										{#each order.items as item (item.productId)}
											<li class="flex items-center justify-between gap-3">
												<span class="truncate text-foreground">
													{item.title} <span class="text-muted-foreground">× {item.quantity}</span>
												</span>
												<span class="shrink-0 tabular-nums">
													{formatStorePrice(item.price * item.quantity, data.storeSettings)}
												</span>
											</li>
										{/each}
									</ul>

									<div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
										{#if order.trackingNumber}
											<span class="text-muted-foreground">
												Resi: <strong class="font-mono text-foreground">{order.trackingNumber}</strong>
											</span>
										{:else}
											<span class="text-muted-foreground">
												Pembayaran: <span class="uppercase">{order.paymentMethod.replace('_', ' ')}</span>
											</span>
										{/if}
										<a
											href="/shop/order?order={encodeURIComponent(order.orderNumber)}&email={encodeURIComponent(data.userEmail)}"
											class="font-medium text-foreground underline underline-offset-4 hover:text-primary"
										>
											Detail Pesanan
										</a>
									</div>
								</article>
							{/each}
						</div>
					{/if}
				</div>
			{:else if activeTab === 'downloads' && data.storeEnabled}
				<div class="space-y-4">
					<h2 class="text-base font-semibold text-foreground">Produk Digital &amp; Unduhan</h2>

					{#if digitalEntries.length === 0}
						<div class="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
							<Download class="mx-auto size-9 text-muted-foreground/60" aria-hidden="true" />
							<p class="mt-3 text-sm font-medium text-foreground">Belum ada produk digital</p>
							<p class="mt-1 text-xs text-muted-foreground">
								File unduhan atau lisensi produk digital yang Anda beli akan terkumpul di sini.
							</p>
						</div>
					{:else}
						<div class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
							{#each digitalEntries as entry, idx (`${entry.orderNumber}-${entry.item.productId}-${idx}`)}
								<div class="flex flex-wrap items-center justify-between gap-4 p-5">
									<div class="min-w-0 space-y-1">
										<p class="truncate text-sm font-medium text-foreground">{entry.item.title}</p>
										<p class="font-mono text-xs text-muted-foreground">
											Pesanan {entry.orderNumber} · {STATUS_LABELS[entry.orderStatus] ?? entry.orderStatus}
										</p>
										{#if entry.unlocked && entry.item.digitalDeliveryText}
											<p class="pt-1 text-xs whitespace-pre-line text-muted-foreground">
												{entry.item.digitalDeliveryText}
											</p>
										{/if}
									</div>

									{#if entry.unlocked}
										{#if entry.item.digitalUrl}
											<Button
												href={entry.item.digitalUrl}
												target="_blank"
												rel="noopener noreferrer"
												size="sm"
											>
												Unduh File
												<ExternalLink class="size-3.5" aria-hidden="true" />
											</Button>
										{:else}
											<Badge>Akses Terbuka</Badge>
										{/if}
									{:else}
										<span class="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground">
											<Lock class="size-3.5" aria-hidden="true" />
											Menunggu Konfirmasi
										</span>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{:else if activeTab === 'profile' || (!data.storeEnabled && activeTab !== 'security')}
				<form
					method="POST"
					action="?/updateProfile"
					use:enhance={() => {
						savingProfile = true;
						return async ({ update }) => {
							await update({ reset: false });
							savingProfile = false;
						};
					}}
					class="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
				>
					<div>
						<h2 class="text-base font-semibold text-foreground">Profil &amp; Alamat Pengiriman</h2>
						<p class="mt-0.5 text-xs text-muted-foreground">
							Data ini otomatis mengisi formulir saat Anda melakukan checkout.
						</p>
					</div>

					{#if form?.section === 'profile' && form?.success}
						<p role="status" class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
							{form.success}
						</p>
					{/if}
					{#if form?.section === 'profile' && form?.error}
						<p role="alert" class="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
							{form.error}
						</p>
					{/if}

					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="acc-name">Nama Lengkap</Label>
							<Input
								id="acc-name"
								name="fullName"
								required
								value={data.profile.fullName}
								placeholder="Nama penerima"
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="acc-phone">Nomor WhatsApp / Telepon</Label>
							<Input
								id="acc-phone"
								name="phone"
								type="tel"
								value={data.profile.phone}
								placeholder="0812..."
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="acc-address">Alamat Lengkap Default</Label>
						<textarea
							id="acc-address"
							name="address"
							rows={3}
							value={data.profile.address}
							placeholder="Nama jalan, RT/RW, kecamatan, kota..."
							class="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						></textarea>
					</div>

					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="acc-postal">Kode Pos (5 digit)</Label>
							<Input
								id="acc-postal"
								name="postalCode"
								inputmode="numeric"
								maxlength={5}
								value={data.profile.postalCode}
								placeholder="12345"
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="acc-email">Email Akun</Label>
							<Input id="acc-email" value={data.userEmail} disabled />
						</div>
					</div>

					<div class="flex justify-end border-t border-border pt-4">
						<Button type="submit" disabled={savingProfile}>
							{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
						</Button>
					</div>
				</form>
			{:else if activeTab === 'security'}
				<form
					method="POST"
					action="?/updatePassword"
					use:enhance={() => {
						savingPassword = true;
						return async ({ update }) => {
							await update();
							savingPassword = false;
						};
					}}
					class="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
				>
					<div>
						<h2 class="text-base font-semibold text-foreground">Ubah Password</h2>
						<p class="mt-0.5 text-xs text-muted-foreground">
							Gunakan minimal 6 karakter yang kuat dan tidak dipakai di situs lain.
						</p>
					</div>

					{#if form?.section === 'security' && form?.success}
						<p role="status" class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
							{form.success}
						</p>
					{/if}
					{#if form?.section === 'security' && form?.error}
						<p role="alert" class="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
							{form.error}
						</p>
					{/if}

					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="acc-pass">Password Baru</Label>
							<Input
								id="acc-pass"
								name="newPassword"
								type="password"
								autocomplete="new-password"
								required
								minlength={6}
								placeholder="Minimal 6 karakter"
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="acc-pass-confirm">Ulangi Password Baru</Label>
							<Input
								id="acc-pass-confirm"
								name="confirmPassword"
								type="password"
								autocomplete="new-password"
								required
								minlength={6}
								placeholder="Ketik ulang password"
							/>
						</div>
					</div>

					<div class="flex justify-end border-t border-border pt-4">
						<Button type="submit" disabled={savingPassword}>
							{savingPassword ? 'Memperbarui...' : 'Perbarui Password'}
						</Button>
					</div>
				</form>
			{/if}
		</div>
	</div>
</section>
