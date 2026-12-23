<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { Check, Copy, ExternalLink, Save } from 'lucide-svelte';
	import { formatStorePrice } from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let saving = $state(false);
	let copiedWebhook = $state(false);
	let currencyCode = $state<'IDR' | 'USD'>(data.storeSettings.currencyCode);
	let shippingMode = $state<'flat' | 'biteship'>(data.storeSettings.shippingMode);
	let enableBankTransfer = $state(data.storeSettings.enableBankTransfer);
	let enableWhatsappOrder = $state(data.storeSettings.enableWhatsappOrder);
	let enableCod = $state(data.storeSettings.enableCod);

	$effect(() => {
		currencyCode = data.storeSettings.currencyCode;
		shippingMode = data.storeSettings.shippingMode;
		enableBankTransfer = data.storeSettings.enableBankTransfer;
		enableWhatsappOrder = data.storeSettings.enableWhatsappOrder;
		enableCod = data.storeSettings.enableCod;
	});

	let currencySymbol = $derived(currencyCode === 'USD' ? '$' : 'Rp');
	let samplePrice = $derived(
		formatStorePrice(currencyCode === 'USD' ? 25 : 150000, { currencyCode, currencySymbol })
	);
	let webhookUrl = $derived(`${page.url.origin}/api/webhooks/aulaa`);

	let activeCourierSet = $derived(
		new Set(
			data.storeSettings.biteshipCouriers
				.split(',')
				.map((c) => c.trim().toLowerCase())
				.filter(Boolean)
		)
	);

	async function copyWebhookUrl() {
		if (typeof navigator === 'undefined') return;
		try {
			await navigator.clipboard.writeText(webhookUrl);
			copiedWebhook = true;
			setTimeout(() => (copiedWebhook = false), 1600);
		} catch {
			// Abaikan jika clipboard diblokir browser
		}
	}
</script>

<svelte:head>
	<title>Store Settings | Admin {data.settings.siteName}</title>
</svelte:head>

<form
	method="POST"
	action="?/save"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update({ reset: false });
			saving = false;
		};
	}}
	class="mx-auto max-w-5xl space-y-6"
>
	<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Store Settings</h1>
			<p class="text-sm text-muted-foreground">
				Atur identitas toko, lokasi pengiriman, ongkos kirim, dan metode pembayaran.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" href="/shop" target="_blank" rel="noopener noreferrer">
				Lihat Toko
				<ExternalLink class="size-3.5" aria-hidden="true" />
			</Button>
			<Button type="submit" size="sm" disabled={saving}>
				<Save class="size-3.5" aria-hidden="true" />
				{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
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

	<div class="grid gap-6 lg:grid-cols-12 lg:items-start">
		<div class="space-y-6 lg:col-span-7">
			<section class="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
				<div>
					<h2 class="text-sm font-semibold text-foreground">Identitas &amp; Alamat Asal</h2>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Nama toko dan lokasi gudang asal yang ditampilkan ke pembeli serta dipakai kurir untuk hitung ongkir.
					</p>
				</div>

				<div class="space-y-1.5">
					<Label for="store-name">Nama Toko</Label>
					<Input id="store-name" name="storeName" value={data.storeSettings.storeName} required />
				</div>

				<div class="space-y-1.5">
					<Label for="store-address">Alamat Lengkap Toko</Label>
					<textarea
						id="store-address"
						name="storeAddress"
						rows={2}
						value={data.storeSettings.storeAddress}
						placeholder="Jl. Contoh No. 123, Kecamatan, Kelurahan..."
						class="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					></textarea>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="store-city">Kota / Kabupaten</Label>
						<Input
							id="store-city"
							name="storeCity"
							value={data.storeSettings.storeCity}
							placeholder="Jakarta Selatan"
						/>
					</div>
					<div class="space-y-1.5">
						<Label for="store-postal">Kode Pos Asal (5 digit)</Label>
						<Input
							id="store-postal"
							name="storePostalCode"
							value={data.storeSettings.storePostalCode}
							placeholder="12345"
						/>
					</div>
				</div>
			</section>

			<section class="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<h2 class="text-sm font-semibold text-foreground">Mata Uang &amp; Ongkos Kirim</h2>
						<p class="mt-0.5 text-xs text-muted-foreground">
							Format harga toko dan aturan tarif pengiriman untuk produk fisik.
						</p>
					</div>
					<Badge variant={data.biteshipConfigured ? 'secondary' : 'outline'} class="text-[11px]">
						{data.biteshipConfigured ? 'Biteship API Aktif' : 'Biteship Nonaktif'}
					</Badge>
				</div>

				<div class="space-y-1.5">
					<div class="flex items-center justify-between gap-2">
						<Label for="store-currency">Mata Uang &amp; Format Harga</Label>
						<span class="text-xs text-muted-foreground tabular-nums">
							Preview: <strong class="text-foreground">{samplePrice}</strong>
						</span>
					</div>
					<select
						id="store-currency"
						name="currencyCode"
						bind:value={currencyCode}
						class="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					>
						<option value="IDR">IDR — Rupiah Indonesia (Rp)</option>
						<option value="USD">USD — US Dollar ($)</option>
					</select>
					<input type="hidden" name="currencySymbol" value={currencySymbol} />
				</div>

				<div class="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="store-ship-mode">Mode Ongkos Kirim</Label>
						<select
							id="store-ship-mode"
							name="shippingMode"
							bind:value={shippingMode}
							class="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						>
							<option value="flat">Tarif Flat (Manual)</option>
							<option value="biteship">Otomatis via Biteship API</option>
						</select>
					</div>
					<div class="space-y-1.5">
						<Label for="store-free">Gratis Ongkir Min. Belanja ({currencySymbol})</Label>
						<Input
							id="store-free"
							name="freeShippingMin"
							type="number"
							min={0}
							value={data.storeSettings.freeShippingMin ?? ''}
							placeholder="Kosongkan jika nonaktif"
						/>
						<p class="text-[11px] text-muted-foreground">
							Otomatis menggratiskan ongkir produk fisik jika subtotal mencapai nominal ini.
						</p>
					</div>
				</div>

				{#if shippingMode === 'flat'}
					<div class="space-y-1.5">
						<Label for="store-ship">Tarif Ongkos Kirim Flat ({currencySymbol})</Label>
						<Input
							id="store-ship"
							name="flatShippingCost"
							type="number"
							min={0}
							value={data.storeSettings.flatShippingCost}
						/>
						<p class="text-[11px] text-muted-foreground">
							Tarif tetap yang dikenakan untuk seluruh pengiriman produk fisik (kecuali memenuhi syarat gratis ongkir).
						</p>
					</div>
					<input type="hidden" name="defaultItemWeightGrams" value={data.storeSettings.defaultItemWeightGrams} />
					<input type="hidden" name="biteshipCouriers" value={data.storeSettings.biteshipCouriers} />
				{:else}
					<input type="hidden" name="flatShippingCost" value={data.storeSettings.flatShippingCost} />
					<div class="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
						<div class="space-y-1.5">
							<Label for="store-weight">Berat Default / Item (gram)</Label>
							<Input
								id="store-weight"
								name="defaultItemWeightGrams"
								type="number"
								min={10}
								value={data.storeSettings.defaultItemWeightGrams}
							/>
							<p class="text-[11px] text-muted-foreground">
								Dipakai jika produk fisik belum memiliki berat khusus di halaman edit produk.
							</p>
						</div>

						{#if data.availableCouriers.length > 0}
							<div class="space-y-1.5">
								<Label>Kurir Aktif (dari Akun Biteship)</Label>
								<div class="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-border bg-background p-2">
									{#each data.availableCouriers as courier (courier.code)}
										<label class="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-foreground hover:bg-muted/60">
											<input
												type="checkbox"
												name="selectedCouriers"
												value={courier.code}
												checked={activeCourierSet.has(courier.code)}
												class="accent-foreground"
											/>
											<span class="truncate font-medium">{courier.name}</span>
											<span class="ml-auto text-[10px] text-muted-foreground tabular-nums">
												{courier.serviceCount}
											</span>
										</label>
									{/each}
								</div>
							</div>
						{:else}
							<div class="space-y-1.5">
								<Label for="store-couriers">Kurir Biteship (pisahkan koma)</Label>
								<Input
									id="store-couriers"
									name="biteshipCouriers"
									value={data.storeSettings.biteshipCouriers}
									placeholder="jne,jnt,sicepat,anteraja"
								/>
								{#if data.courierFetchError}
									<p class="text-[11px] text-destructive">{data.courierFetchError}</p>
								{/if}
							</div>
						{/if}

						<p class="text-[11px] text-muted-foreground">
							Memerlukan <strong>Kode Pos Asal</strong> di atas dan variabel <code>BITESHIP_API_KEY</code> di server.
						</p>
					</div>
				{/if}
			</section>
		</div>

		<aside class="space-y-6 lg:col-span-5">
			<section class="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
				<div>
					<h2 class="text-sm font-semibold text-foreground">Metode Pembayaran</h2>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Atur pilihan pembayaran yang muncul pada halaman checkout.
					</p>
				</div>

				<div class="divide-y divide-border overflow-hidden rounded-lg border border-border">
					<div class="space-y-2.5 bg-muted/20 px-3.5 py-3">
						<div class="flex items-start justify-between gap-3">
							<div class="space-y-0.5">
								<p class="text-sm font-medium text-foreground">Aulaa Online Payment</p>
								<p class="text-xs text-muted-foreground">
									QRIS, Virtual Account &amp; E-Wallet otomatis terkonfirmasi lewat webhook.
								</p>
							</div>
							<Badge
								variant={data.aulaaConfigured ? 'default' : 'outline'}
								class="shrink-0 text-[10px]"
							>
								{data.aulaaConfigured ? 'Aktif' : 'Nonaktif'}
							</Badge>
						</div>

						<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
							<Badge variant={data.aulaaConfigured ? 'secondary' : 'outline'} class="text-[10px]">
								API Key: {data.aulaaConfigured ? 'Terpasang' : 'Kosong'}
							</Badge>
							<Badge variant={data.aulaaWebhookConfigured ? 'secondary' : 'outline'} class="text-[10px]">
								Webhook Secret: {data.aulaaWebhookConfigured ? 'Terpasang' : 'Kosong'}
							</Badge>
						</div>

						<div class="flex items-center gap-1.5">
							<input
								type="text"
								readonly
								aria-label="Webhook URL Aulaa"
								value={webhookUrl}
								class="h-7 flex-1 truncate rounded border border-border bg-background px-2 font-mono text-[11px] text-muted-foreground"
							/>
							<Button type="button" variant="outline" size="xs" onclick={copyWebhookUrl}>
								{#if copiedWebhook}
									<Check class="size-3 text-emerald-600" aria-hidden="true" />
									Disalin
								{:else}
									<Copy class="size-3" aria-hidden="true" />
									Salin
								{/if}
							</Button>
						</div>
					</div>

					<div class="space-y-3 px-3.5 py-3">
						<label class="flex cursor-pointer items-start gap-2.5 text-sm">
							<input
								type="checkbox"
								name="enableBankTransfer"
								bind:checked={enableBankTransfer}
								class="mt-0.5 accent-foreground"
							/>
							<span>
								<span class="block font-medium text-foreground">Transfer Bank Manual</span>
								<span class="block text-xs text-muted-foreground">
									Pembeli transfer ke rekening lalu admin konfirmasi status pesanan.
								</span>
							</span>
						</label>
						{#if enableBankTransfer}
							<div class="space-y-1.5 pl-6">
								<Label for="store-bank" class="text-xs">Info Rekening Bank</Label>
								<Input
									id="store-bank"
									name="bankAccountInfo"
									value={data.storeSettings.bankAccountInfo}
									placeholder="BCA 1234567890 a.n. Nama Toko"
								/>
							</div>
						{:else}
							<input type="hidden" name="bankAccountInfo" value={data.storeSettings.bankAccountInfo} />
						{/if}
					</div>

					<div class="space-y-3 px-3.5 py-3">
						<label class="flex cursor-pointer items-start gap-2.5 text-sm">
							<input
								type="checkbox"
								name="enableWhatsappOrder"
								bind:checked={enableWhatsappOrder}
								class="mt-0.5 accent-foreground"
							/>
							<span>
								<span class="block font-medium text-foreground">Order via WhatsApp</span>
								<span class="block text-xs text-muted-foreground">
									Rincian pesanan dikirim langsung ke WhatsApp admin toko.
								</span>
							</span>
						</label>
						{#if enableWhatsappOrder}
							<div class="space-y-1.5 pl-6">
								<Label for="store-wa" class="text-xs">Nomor WhatsApp (628...)</Label>
								<Input
									id="store-wa"
									name="whatsappNumber"
									value={data.storeSettings.whatsappNumber}
									placeholder="6281234567890"
								/>
							</div>
						{:else}
							<input type="hidden" name="whatsappNumber" value={data.storeSettings.whatsappNumber} />
						{/if}
					</div>

					<label class="flex cursor-pointer items-start gap-2.5 px-3.5 py-3 text-sm">
						<input
							type="checkbox"
							name="enableCod"
							bind:checked={enableCod}
							class="mt-0.5 accent-foreground"
						/>
						<span>
							<span class="block font-medium text-foreground">Bayar di Tempat (COD)</span>
							<span class="block text-xs text-muted-foreground">
								Hanya tampil jika keranjang tidak berisi produk digital.
							</span>
						</span>
					</label>
				</div>

				<Button type="submit" class="w-full" disabled={saving}>
					<Save class="size-3.5" aria-hidden="true" />
					{saving ? 'Menyimpan...' : 'Simpan Pengaturan Toko'}
				</Button>
			</section>

			<section class="space-y-2.5 rounded-xl border border-border bg-card p-5">
				<h2 class="text-sm font-semibold text-foreground">Status Notifikasi Pesanan</h2>
				<p class="text-xs text-muted-foreground">
					Konfigurasi server saat pesanan baru masuk atau status berubah.
				</p>
				<div class="flex flex-wrap gap-2 pt-1">
					<Badge variant={data.resendConfigured ? 'secondary' : 'outline'} class="text-[11px]">
						Email (Resend): {data.resendConfigured ? 'Aktif' : 'Nonaktif'}
					</Badge>
					<Badge variant={data.telegramConfigured ? 'secondary' : 'outline'} class="text-[11px]">
						Telegram Bot: {data.telegramConfigured ? 'Aktif' : 'Nonaktif'}
					</Badge>
				</div>
			</section>
		</aside>
	</div>
</form>
