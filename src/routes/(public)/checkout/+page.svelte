<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft, CheckCircle2, Lock, Package, ShoppingCart } from 'lucide-svelte';
	import { onMount } from 'svelte';
	import Turnstile from '#lib/components/shared/Turnstile.svelte';
	import { formatStorePrice, isDigitalDeliveryUnlocked } from '#lib/schemas/store.js';
	import { cartStore } from '#lib/stores/cart.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	let shippingPostalCode = $state('');
	let loadingRates = $state(false);
	let ratesError = $state('');
	let totalWeightGrams = $state<number | null>(null);
	let shippingRates = $state<
		Array<{
			courierCode: string;
			courierName: string;
			serviceCode: string;
			serviceName: string;
			duration: string;
			price: number;
		}>
	>([]);
	let selectedRateKey = $state('');

	onMount(() => {
		cartStore.syncFromLiveProducts(data.liveProducts);
		if (data.customerDefaults?.postalCode && !shippingPostalCode) {
			shippingPostalCode = data.customerDefaults.postalCode;
			if (
				cartStore.hasPhysicalItems &&
				data.storeSettings.shippingMode === 'biteship' &&
				shippingPostalCode.replace(/\D/g, '').length === 5
			) {
				void checkBiteshipRates();
			}
		}
	});

	$effect(() => {
		if (form?.success && form?.paymentLink && typeof window !== 'undefined') {
			window.location.assign(form.paymentLink);
		}
	});

	let selectedRate = $derived(
		shippingRates.find((r) => `${r.courierCode}:${r.serviceCode}` === selectedRateKey) ?? null
	);

	let isFreeShipping = $derived.by(() => {
		const freeMin = data.storeSettings.freeShippingMin;
		return typeof freeMin === 'number' && freeMin > 0 && cartStore.subtotal >= freeMin;
	});

	let hasDigitalItems = $derived(
		cartStore.items.some((it) => (it.productType ?? 'physical') === 'digital')
	);

	let shippingCost = $derived.by(() => {
		if (!cartStore.hasPhysicalItems || isFreeShipping) return 0;
		if (data.storeSettings.shippingMode === 'biteship') {
			return selectedRate ? selectedRate.price : 0;
		}
		return data.storeSettings.flatShippingCost;
	});

	let grandTotal = $derived(cartStore.subtotal + shippingCost);

	async function checkBiteshipRates() {
		const cleanPostal = shippingPostalCode.replace(/\D/g, '').slice(0, 5);
		if (cleanPostal.length !== 5) {
			ratesError = 'Masukkan 5 digit kode pos tujuan.';
			return;
		}
		loadingRates = true;
		ratesError = '';
		try {
			const physicalQty = cartStore.items
				.filter((it) => (it.productType ?? 'physical') === 'physical')
				.reduce((acc, it) => acc + it.quantity, 0);
			const res = await fetch('/api/store/shipping', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					destinationPostalCode: cleanPostal,
					physicalQuantity: Math.max(1, physicalQty),
					subtotal: cartStore.subtotal,
					items: cartStore.items.map((it) => ({
						productId: it.productId,
						quantity: it.quantity
					}))
				})
			});
			const payload = (await res.json()) as {
				error?: string;
				rates?: typeof shippingRates;
				totalWeightGrams?: number;
			};
			if (!res.ok) {
				throw new Error(payload.error || 'Gagal mengambil tarif kurir.');
			}
			totalWeightGrams = typeof payload.totalWeightGrams === 'number' ? payload.totalWeightGrams : null;
			shippingRates = Array.isArray(payload.rates) ? payload.rates : [];
			if (shippingRates.length > 0) {
				const first = shippingRates[0];
				selectedRateKey = `${first.courierCode}:${first.serviceCode}`;
			} else {
				selectedRateKey = '';
				ratesError = 'Tidak ada kurir tersedia untuk kode pos ini.';
			}
		} catch (err) {
			shippingRates = [];
			selectedRateKey = '';
			ratesError = err instanceof Error ? err.message : 'Gagal menghitung ongkos kirim.';
		} finally {
			loadingRates = false;
		}
	}
</script>

<svelte:head>
	<title>Checkout | {data.storeSettings.storeName}</title>
</svelte:head>

<section class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
	<nav aria-label="Tahapan belanja" class="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
		<a href="/shop" class="hover:text-foreground">Toko</a>
		<span aria-hidden="true">/</span>
		<a href="/cart" class="hover:text-foreground">Keranjang</a>
		<span aria-hidden="true">/</span>
		<span class="font-medium text-foreground">Checkout</span>
	</nav>

	{#if form?.success && form?.order}
		<div class="mx-auto max-w-2xl rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
			<div class="flex items-start gap-3.5 border-b border-border pb-5">
				<CheckCircle2 class="mt-0.5 size-7 shrink-0 text-emerald-600" aria-hidden="true" />
				<div>
					<h1 class="text-xl font-semibold tracking-tight text-foreground">Pesanan Berhasil Dibuat</h1>
					<p class="mt-1 text-sm text-muted-foreground">
						Nomor Pesanan:
						<strong class="font-mono text-foreground tabular-nums">{form.order.orderNumber}</strong>
					</p>
				</div>
			</div>

			<dl class="space-y-2 text-sm">
				<div class="flex justify-between">
					<dt class="text-muted-foreground">Nama Pemesan</dt>
					<dd class="font-medium text-foreground">{form.order.customerName}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-muted-foreground">Total Tagihan</dt>
					<dd class="font-semibold text-foreground tabular-nums">
						{formatStorePrice(form.order.total, data.storeSettings)}
					</dd>
				</div>
			</dl>

			{#if form.paymentLink}
				<div class="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
					<p class="text-xs font-medium text-foreground">
						Mengalihkan ke halaman pembayaran Aulaa (QRIS / Virtual Account / E-Wallet)...
					</p>
					<Button href={form.paymentLink} size="sm">
						Lanjutkan Pembayaran Sekarang
					</Button>
				</div>
			{:else if form.paymentError}
				<div class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
					{form.paymentError}
				</div>
			{:else if form.order.paymentMethod === 'bank_transfer' && data.storeSettings.bankAccountInfo}
				<div class="rounded-lg border border-border bg-muted/30 p-4 text-sm space-y-1">
					<p class="font-medium text-foreground">Instruksi Transfer Bank</p>
					<p class="text-xs text-muted-foreground">
						Silakan transfer sesuai total tagihan ke rekening:
					</p>
					<p class="font-medium text-foreground">{data.storeSettings.bankAccountInfo}</p>
				</div>
			{:else if form.order.paymentMethod === 'whatsapp' && data.storeSettings.whatsappNumber}
				{@const waText = encodeURIComponent(
					`Halo ${data.storeSettings.storeName}, saya ingin konfirmasi pesanan ${form.order.orderNumber} senilai ${formatStorePrice(form.order.total, data.storeSettings)}.`
				)}
				<div class="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
					<p class="text-xs text-muted-foreground">
						Klik tombol di bawah untuk mengirim detail pesanan langsung ke WhatsApp toko.
					</p>
					<Button
						href="https://wa.me/{data.storeSettings.whatsappNumber.replace(/\D/g, '')}?text={waText}"
						target="_blank"
						rel="noopener noreferrer"
						size="sm"
					>
						Konfirmasi via WhatsApp
					</Button>
				</div>
			{/if}

			{#if form.order.items.some((it) => it.productType === 'digital')}
				<div class="space-y-3 border-t border-border pt-4">
					<h2 class="text-sm font-semibold text-foreground">Akses Produk Digital</h2>
					{#if isDigitalDeliveryUnlocked(form.order.status)}
						<div class="divide-y divide-border rounded-lg border border-border">
							{#each form.order.items.filter((it) => it.digitalUrl || it.digitalDeliveryText) as dItem, idx (idx)}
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
						<div class="rounded-lg border border-border bg-muted/30 p-4 text-xs space-y-2.5">
							<p class="font-medium text-foreground">
								Link unduhan terkunci sampai pembayaran dikonfirmasi oleh admin.
							</p>
							<p class="text-muted-foreground">
								Setelah Anda menyelesaikan pembayaran dan admin mengubah status pesanan menjadi lunas/diproses, buka halaman cek pesanan untuk mengunduh file Anda.
							</p>
							<Button
								href="/shop/order?order={encodeURIComponent(form.order.orderNumber)}&email={encodeURIComponent(form.order.customerEmail)}"
								variant="outline"
								size="sm"
							>
								Cek Status &amp; Akses Pesanan
							</Button>
						</div>
					{/if}
				</div>
			{/if}

			<div class="flex flex-wrap items-center gap-3 border-t border-border pt-4">
				<Button href="/shop" variant="outline" size="sm">Kembali ke Toko</Button>
				<Button
					href="/shop/order?order={encodeURIComponent(form.order.orderNumber)}&email={encodeURIComponent(form.order.customerEmail)}"
					variant="ghost"
					size="sm"
				>
					Lacak / Cek Status Pesanan
				</Button>
			</div>
		</div>
	{:else if cartStore.items.length === 0}
		<div class="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
			<ShoppingCart class="size-10 text-muted-foreground/60" aria-hidden="true" />
			<h1 class="mt-4 text-base font-medium text-foreground">Keranjang Anda masih kosong</h1>
			<p class="mt-1 text-sm text-muted-foreground">Pilih produk terlebih dahulu sebelum checkout.</p>
			<Button href="/shop" size="sm" class="mt-5">Lihat Katalog</Button>
		</div>
	{:else}
		<header class="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-4">
			<div>
				<h1 class="text-2xl font-semibold tracking-tight text-foreground">Checkout</h1>
				<p class="mt-1 text-sm text-muted-foreground">
					Lengkapi informasi pemesan dan pilih metode pembayaran.
				</p>
			</div>
			<Button variant="ghost" size="sm" href="/cart">
				<ArrowLeft class="size-4" aria-hidden="true" />
				Kembali ke Keranjang
			</Button>
		</header>

		{#if form?.error}
			<div
				role="alert"
				class="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
			>
				{form.error}
			</div>
		{/if}

		<form
			method="POST"
			action="?/placeOrder"
			use:enhance={() => {
				submitting = true;
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						cartStore.clear();
					}
					submitting = false;
				};
			}}
			class="mt-6 grid items-start gap-6 lg:grid-cols-12"
		>
			<input
				type="hidden"
				name="cartPayload"
				value={JSON.stringify(cartStore.items.map((it) => ({ productId: it.productId, quantity: it.quantity })))}
			/>

			<div class="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-7">
				<section aria-labelledby="co-contact-heading" class="space-y-4">
					<h2 id="co-contact-heading" class="text-sm font-semibold text-foreground">
						Informasi Kontak
					</h2>
					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5 sm:col-span-2">
							<Label for="co-name">Nama Lengkap</Label>
							<Input
								id="co-name"
								name="customerName"
								autocomplete="name"
								required
								value={data.customerDefaults?.name ?? ''}
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="co-email">Email</Label>
							<Input
								id="co-email"
								name="customerEmail"
								type="email"
								autocomplete="email"
								required
								value={data.customerDefaults?.email ?? ''}
							/>
						</div>
						<div class="space-y-1.5">
							<Label for="co-phone">Nomor Telepon / WhatsApp</Label>
							<Input
								id="co-phone"
								name="customerPhone"
								type="tel"
								autocomplete="tel"
								required
								value={data.customerDefaults?.phone ?? ''}
								placeholder="0812..."
							/>
						</div>
					</div>
				</section>

				<section aria-labelledby="co-shipping-heading" class="space-y-4 border-t border-border pt-5">
					<div class="flex items-center justify-between">
						<h2 id="co-shipping-heading" class="text-sm font-semibold text-foreground">
							{cartStore.hasPhysicalItems ? 'Alamat Pengiriman' : 'Catatan Pesanan'}
						</h2>
						{#if !cartStore.hasPhysicalItems}
							<span class="text-xs text-muted-foreground">Tanpa pengiriman fisik</span>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="co-address">
							{cartStore.hasPhysicalItems
								? 'Alamat Lengkap (Jalan, Kecamatan, Kota, Kode Pos)'
								: 'Alamat / Info Tambahan (Opsional)'}
						</Label>
						<textarea
							id="co-address"
							name="shippingAddress"
							rows={3}
							autocomplete="street-address"
							required={cartStore.hasPhysicalItems}
							value={data.customerDefaults?.address ?? ''}
							class="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						></textarea>
					</div>

					{#if cartStore.hasPhysicalItems && data.storeSettings.shippingMode === 'biteship' && !isFreeShipping}
						<input type="hidden" name="shippingCourier" value={selectedRate?.courierCode ?? ''} />
						<input type="hidden" name="shippingService" value={selectedRate?.serviceCode ?? ''} />
						<div class="space-y-3">
							<div class="flex flex-wrap items-end gap-2">
								<div class="min-w-40 flex-1 space-y-1.5">
									<Label for="co-postal">Kode Pos Tujuan (5 digit)</Label>
									<Input
										id="co-postal"
										name="shippingPostalCode"
										inputmode="numeric"
										maxlength={5}
										required
										bind:value={shippingPostalCode}
										placeholder="12345"
										oninput={() => {
											if (shippingPostalCode.replace(/\D/g, '').length === 5) {
												void checkBiteshipRates();
											}
										}}
									/>
								</div>
								<Button
									type="button"
									variant="outline"
									disabled={loadingRates}
									onclick={checkBiteshipRates}
								>
									{loadingRates ? 'Menghitung...' : 'Cek Ongkir'}
								</Button>
							</div>
							{#if ratesError}
								<p class="text-xs text-destructive">{ratesError}</p>
							{/if}
							{#if shippingRates.length > 0}
								<fieldset class="space-y-1.5">
									<div class="flex items-center justify-between gap-2">
										<legend class="text-xs font-medium text-foreground">Pilih Layanan Kurir</legend>
										{#if totalWeightGrams}
											<span class="text-[11px] text-muted-foreground tabular-nums">
												Total berat: {totalWeightGrams >= 1000 ? `${(totalWeightGrams / 1000).toFixed(totalWeightGrams % 1000 === 0 ? 0 : 2)} kg` : `${totalWeightGrams} g`}
											</span>
										{/if}
									</div>
									<div class="divide-y divide-border overflow-hidden rounded-lg border border-border">
										{#each shippingRates as rate (`${rate.courierCode}:${rate.serviceCode}`)}
											{@const key = `${rate.courierCode}:${rate.serviceCode}`}
											<label class="flex cursor-pointer items-center justify-between gap-3 bg-background px-3.5 py-2.5 text-xs transition-colors hover:bg-muted/40 has-checked:bg-muted/60">
												<span class="flex items-center gap-2.5">
													<input
														type="radio"
														name="biteshipRateChoice"
														value={key}
														checked={selectedRateKey === key}
														onchange={() => (selectedRateKey = key)}
														class="accent-foreground"
													/>
													<span>
														<span class="block font-medium text-foreground">
															{rate.courierName} · {rate.serviceName}
														</span>
														{#if rate.duration}
															<span class="text-muted-foreground">Estimasi {rate.duration}</span>
														{/if}
													</span>
												</span>
												<span class="shrink-0 font-semibold text-foreground tabular-nums">
													{formatStorePrice(rate.price, data.storeSettings)}
												</span>
											</label>
										{/each}
									</div>
								</fieldset>
							{/if}
						</div>
					{/if}

					<div class="space-y-1.5">
						<Label for="co-notes">Catatan untuk Penjual (Opsional)</Label>
						<Input
							id="co-notes"
							name="notes"
							placeholder="Catatan varian, ukuran, atau instruksi khusus..."
						/>
					</div>
				</section>

				<section aria-labelledby="co-payment-heading" class="space-y-3 border-t border-border pt-5">
					<h2 id="co-payment-heading" class="text-sm font-semibold text-foreground">
						Metode Pembayaran
					</h2>
					<fieldset class="divide-y divide-border overflow-hidden rounded-lg border border-border">
						<legend class="sr-only">Pilih metode pembayaran</legend>
						{#if data.aulaaEnabled}
							<label class="flex cursor-pointer items-start gap-3 bg-background px-3.5 py-3 transition-colors hover:bg-muted/40 has-checked:bg-muted/60">
								<input type="radio" name="paymentMethod" value="aulaa" checked class="mt-0.5 accent-foreground" />
								<span class="space-y-0.5 text-sm">
									<span class="block font-medium text-foreground">Pembayaran Online Instan (Aulaa)</span>
									<span class="block text-xs text-muted-foreground">
										QRIS, Virtual Account (BCA, BRI, Mandiri, BNI), E-Wallet &amp; Gerai Retail.
									</span>
								</span>
							</label>
						{/if}
						{#if data.storeSettings.enableBankTransfer}
							<label class="flex cursor-pointer items-start gap-3 bg-background px-3.5 py-3 transition-colors hover:bg-muted/40 has-checked:bg-muted/60">
								<input
									type="radio"
									name="paymentMethod"
									value="bank_transfer"
									checked={!data.aulaaEnabled}
									class="mt-0.5 accent-foreground"
								/>
								<span class="space-y-0.5 text-sm">
									<span class="block font-medium text-foreground">Transfer Bank Manual</span>
									{#if data.storeSettings.bankAccountInfo}
										<span class="block text-xs text-muted-foreground">{data.storeSettings.bankAccountInfo}</span>
									{/if}
								</span>
							</label>
						{/if}
						{#if data.storeSettings.enableWhatsappOrder}
							<label class="flex cursor-pointer items-start gap-3 bg-background px-3.5 py-3 transition-colors hover:bg-muted/40 has-checked:bg-muted/60">
								<input
									type="radio"
									name="paymentMethod"
									value="whatsapp"
									checked={!data.storeSettings.enableBankTransfer}
									class="mt-0.5 accent-foreground"
								/>
								<span class="space-y-0.5 text-sm">
									<span class="block font-medium text-foreground">Order &amp; Konfirmasi via WhatsApp</span>
									<span class="block text-xs text-muted-foreground">
										Kirim rincian pesanan langsung ke WhatsApp admin toko.
									</span>
								</span>
							</label>
						{/if}
						{#if data.storeSettings.enableCod && !hasDigitalItems}
							<label class="flex cursor-pointer items-start gap-3 bg-background px-3.5 py-3 transition-colors hover:bg-muted/40 has-checked:bg-muted/60">
								<input
									type="radio"
									name="paymentMethod"
									value="cod"
									checked={!data.storeSettings.enableBankTransfer && !data.storeSettings.enableWhatsappOrder}
									class="mt-0.5 accent-foreground"
								/>
								<span class="space-y-0.5 text-sm">
									<span class="block font-medium text-foreground">Bayar di Tempat (COD)</span>
									<span class="block text-xs text-muted-foreground">
										Bayar tunai saat pesanan tiba di lokasi Anda.
									</span>
								</span>
							</label>
						{/if}
					</fieldset>
				</section>
			</div>

			<aside
				aria-label="Ringkasan pesanan"
				class="space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:col-span-5"
			>
				<h2 class="text-sm font-semibold text-foreground">Ringkasan Pesanan</h2>

				<div class="divide-y divide-border border-y border-border">
					{#each cartStore.items as item (item.productId)}
						<div class="flex items-center justify-between gap-3 py-3 text-xs">
							<div class="flex min-w-0 items-center gap-2.5">
								{#if item.imageUrl}
									<img src={item.imageUrl} alt={item.title} class="size-10 shrink-0 rounded-md border border-border object-cover" />
								{:else}
									<div class="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
										<Package class="size-4 text-muted-foreground" aria-hidden="true" />
									</div>
								{/if}
								<div class="min-w-0">
									<p class="truncate font-medium text-foreground">{item.title}</p>
									<p class="text-muted-foreground tabular-nums">{item.quantity} × {formatStorePrice(item.price, data.storeSettings)}</p>
								</div>
							</div>
							<span class="shrink-0 font-medium text-foreground tabular-nums">
								{formatStorePrice(item.price * item.quantity, data.storeSettings)}
							</span>
						</div>
					{/each}
				</div>

				<dl class="space-y-2 text-sm">
					<div class="flex justify-between text-muted-foreground">
						<dt>Subtotal</dt>
						<dd class="tabular-nums">{formatStorePrice(cartStore.subtotal, data.storeSettings)}</dd>
					</div>
					<div class="flex justify-between gap-2 text-muted-foreground">
						<dt class="truncate">
							Ongkos Kirim
							{#if selectedRate && !isFreeShipping}
								<span class="text-xs">({selectedRate.courierName} {selectedRate.serviceName})</span>
							{/if}
						</dt>
						<dd class="shrink-0 tabular-nums">
							{#if isFreeShipping || !cartStore.hasPhysicalItems}
								Gratis
							{:else if data.storeSettings.shippingMode === 'biteship' && !selectedRate}
								—
							{:else}
								{formatStorePrice(shippingCost, data.storeSettings)}
							{/if}
						</dd>
					</div>
					{#if data.storeSettings.storeCity || data.storeSettings.storePostalCode}
						<p class="text-xs text-muted-foreground">
							Dikirim dari {[data.storeSettings.storeCity, data.storeSettings.storePostalCode].filter(Boolean).join(', ')}
						</p>
					{/if}
					<div class="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-foreground">
						<dt>Total Tagihan</dt>
						<dd class="tabular-nums">{formatStorePrice(grandTotal, data.storeSettings)}</dd>
					</div>
				</dl>

				<Turnstile siteKey={data.turnstileSiteKey} resetKey={form?.error ?? ''} />

				<Button
					type="submit"
					class="w-full"
					disabled={submitting || (cartStore.hasPhysicalItems && data.storeSettings.shippingMode === 'biteship' && !isFreeShipping && !selectedRate)}
				>
					<Lock class="size-3.5" aria-hidden="true" />
					{submitting ? 'Memproses Pesanan...' : 'Buat Pesanan'}
				</Button>
				{#if cartStore.hasPhysicalItems && data.storeSettings.shippingMode === 'biteship' && !isFreeShipping && !selectedRate}
					<p class="text-center text-xs text-muted-foreground">
						Isi kode pos tujuan lalu pilih layanan kurir untuk melanjutkan.
					</p>
				{/if}
			</aside>
		</form>
	{/if}
</section>
