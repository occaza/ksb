<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let saving = $state(false);

	let activeCourierSet = $derived(
		new Set(
			data.storeSettings.biteshipCouriers
				.split(',')
				.map((c) => c.trim().toLowerCase())
				.filter(Boolean)
		)
	);
</script>

<svelte:head>
	<title>Store Settings | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight text-foreground">Store Settings</h1>
		<p class="text-sm text-muted-foreground">
			Atur mata uang, tarif ongkos kirim, dan metode pembayaran untuk toko online.
		</p>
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
		class="grid max-w-4xl gap-6 lg:grid-cols-2"
	>
		<div class="space-y-4 rounded-xl border border-border bg-card p-5">
			<h2 class="text-sm font-semibold text-foreground">Mata Uang &amp; Ongkos Kirim</h2>

			<div class="space-y-1.5">
				<Label for="store-name">Nama Toko</Label>
				<Input id="store-name" name="storeName" value={data.storeSettings.storeName} required />
			</div>

			<div class="space-y-1.5">
				<Label for="store-address">Alamat Toko / Lokasi Pengiriman</Label>
				<textarea
					id="store-address"
					name="storeAddress"
					rows={3}
					value={data.storeSettings.storeAddress}
					placeholder="Jl. Contoh No. 123, Kecamatan, Kelurahan..."
					class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ring"
				></textarea>
			</div>

			<div class="grid grid-cols-2 gap-3">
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
					<Label for="store-postal">Kode Pos</Label>
					<Input
						id="store-postal"
						name="storePostalCode"
						value={data.storeSettings.storePostalCode}
						placeholder="12345"
					/>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="space-y-1.5">
					<Label for="store-currency">Mata Uang</Label>
					<select
						id="store-currency"
						name="currencyCode"
						value={data.storeSettings.currencyCode}
						class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
					>
						<option value="IDR">IDR (Rupiah)</option>
						<option value="USD">USD (Dollar)</option>
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="store-symbol">Simbol</Label>
					<Input id="store-symbol" name="currencySymbol" value={data.storeSettings.currencySymbol} required />
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="space-y-1.5">
					<Label for="store-ship">Ongkos Kirim Flat</Label>
					<Input
						id="store-ship"
						name="flatShippingCost"
						type="number"
						min={0}
						value={data.storeSettings.flatShippingCost}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="store-free">Gratis Ongkir Min.</Label>
					<Input
						id="store-free"
						name="freeShippingMin"
						type="number"
						min={0}
						value={data.storeSettings.freeShippingMin ?? ''}
						placeholder="Kosongkan jika nonaktif"
					/>
				</div>
			</div>

			<div class="space-y-3 border-t border-border pt-3">
				<div class="flex items-center justify-between gap-2">
					<Label for="store-ship-mode">Mode Perhitungan Ongkir</Label>
					<span
						class="rounded-full px-2 py-0.5 text-[11px] font-medium {data.biteshipConfigured
							? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
							: 'bg-muted text-muted-foreground'}"
					>
						{data.biteshipConfigured ? 'BITESHIP_API_KEY Aktif' : 'BITESHIP_API_KEY Belum Diisi'}
					</span>
				</div>
				<select
					id="store-ship-mode"
					name="shippingMode"
					value={data.storeSettings.shippingMode}
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
				>
					<option value="flat">Tarif Flat (Manual)</option>
					<option value="biteship">Otomatis via Biteship API</option>
				</select>
				<div class="space-y-3">
					<div class="space-y-1.5">
						<Label for="store-weight">Berat Default / Item (gram)</Label>
						<Input
							id="store-weight"
							name="defaultItemWeightGrams"
							type="number"
							min={10}
							value={data.storeSettings.defaultItemWeightGrams}
						/>
					</div>

					{#if data.availableCouriers.length > 0}
						<div class="space-y-1.5">
							<Label>Pilih Kurir Aktif (dari Biteship)</Label>
							<div class="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto rounded-md border border-border bg-background p-2.5">
								{#each data.availableCouriers as courier (courier.code)}
									<label class="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-foreground hover:bg-muted/50">
										<input
											type="checkbox"
											name="selectedCouriers"
											value={courier.code}
											checked={activeCourierSet.has(courier.code)}
										/>
										<span class="truncate font-medium">{courier.name}</span>
										<span class="ml-auto text-[10px] text-muted-foreground">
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
				</div>
				<p class="text-[11px] text-muted-foreground">
					Mode Biteship menggunakan <strong>Kode Pos</strong> toko di atas sebagai asal pengiriman dan membaca <code>BITESHIP_API_KEY</code> dari file <code>.env</code> server.
				</p>
			</div>
		</div>

		<div class="space-y-4 rounded-xl border border-border bg-card p-5">
			<h2 class="text-sm font-semibold text-foreground">Metode Pembayaran</h2>

			<label class="flex items-center gap-2 text-sm text-foreground">
				<input
					type="checkbox"
					name="enableBankTransfer"
					checked={data.storeSettings.enableBankTransfer}
				/>
				Aktifkan Transfer Bank Manual
			</label>
			<div class="space-y-1.5">
				<Label for="store-bank">Info Rekening Bank</Label>
				<Input
					id="store-bank"
					name="bankAccountInfo"
					value={data.storeSettings.bankAccountInfo}
					placeholder="BCA 1234567890 a.n. Nama Toko"
				/>
			</div>

			<label class="flex items-center gap-2 text-sm text-foreground">
				<input
					type="checkbox"
					name="enableWhatsappOrder"
					checked={data.storeSettings.enableWhatsappOrder}
				/>
				Aktifkan Order via WhatsApp
			</label>
			<div class="space-y-1.5">
				<Label for="store-wa">Nomor WhatsApp (628...)</Label>
				<Input
					id="store-wa"
					name="whatsappNumber"
					value={data.storeSettings.whatsappNumber}
					placeholder="6281234567890"
				/>
			</div>

			<label class="flex items-center gap-2 text-sm text-foreground">
				<input type="checkbox" name="enableCod" checked={data.storeSettings.enableCod} />
				Aktifkan Bayar di Tempat (COD)
			</label>

			<Button type="submit" class="w-full" disabled={saving}>
				{saving ? 'Menyimpan...' : 'Simpan Pengaturan Toko'}
			</Button>
		</div>
	</form>
</div>
