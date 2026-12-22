<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft, ExternalLink, Image as ImageIcon, Package, Trash2 } from 'lucide-svelte';
	import MediaPicker from '#lib/components/shared/media-picker.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let title = $state('');
	let slug = $state('');
	let sku = $state('');
	let summary = $state('');
	let description = $state('');
	let price = $state(0);
	let salePrice = $state('');
	let stock = $state(10);
	let weightGrams = $state(500);
	let category = $state('Umum');
	let imageUrl = $state('');
	let productType = $state<'physical' | 'digital' | 'affiliate' | 'service'>('physical');
	let digitalUrl = $state('');
	let digitalDeliveryText = $state('');
	let externalUrl = $state('');
	let externalButtonLabel = $state('');
	let status = $state<'draft' | 'published'>('published');
	let featured = $state(false);
	let slugTouched = $state(false);
	let mediaPickerOpen = $state(false);
	let mediaTarget = $state<'image' | 'digital'>('image');
	let saving = $state(false);

	const PRODUCT_TYPE_OPTIONS: Array<{
		value: 'physical' | 'digital' | 'affiliate' | 'service';
		label: string;
		hint: string;
	}> = [
		{ value: 'physical', label: 'Fisik', hint: 'Perlu alamat & ongkos kirim' },
		{ value: 'digital', label: 'Digital', hint: 'Link download atau teks akses' },
		{ value: 'affiliate', label: 'Afiliasi', hint: 'Tautan keluar ke mitra' },
		{ value: 'service', label: 'Jasa', hint: 'Konsultasi & order via WhatsApp' }
	];

	$effect(() => {
		const p = data.product;
		if (p) {
			title = p.title;
			slug = p.slug;
			sku = p.sku;
			summary = p.summary;
			description = p.description;
			price = p.price;
			salePrice = typeof p.salePrice === 'number' ? String(p.salePrice) : '';
			stock = p.stock;
			weightGrams = p.weightGrams ?? 500;
			category = p.category;
			imageUrl = p.imageUrl;
			productType = p.productType ?? 'physical';
			digitalUrl = p.digitalUrl ?? '';
			digitalDeliveryText = p.digitalDeliveryText ?? '';
			externalUrl = p.externalUrl ?? '';
			externalButtonLabel = p.externalButtonLabel ?? '';
			status = p.status;
			featured = p.featured;
			slugTouched = true;
		}
	});

	let discountPercent = $derived.by(() => {
		const raw = String(salePrice ?? '').trim();
		if (raw === '') return 0;
		const parsedSale = Number(raw);
		if (!Number.isFinite(parsedSale) || parsedSale <= 0 || price <= 0 || parsedSale >= price) {
			return 0;
		}
		return Math.round(((price - parsedSale) / price) * 100);
	});

	function slugify(val: string): string {
		return val
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-');
	}
</script>

<svelte:head>
	<title>{data.product ? 'Edit Produk' : 'Tambah Produk'} | Admin {data.settings.siteName}</title>
</svelte:head>

<MediaPicker
	bind:open={mediaPickerOpen}
	onselect={(media) => {
		if (mediaTarget === 'digital') {
			digitalUrl = media.url;
		} else {
			imageUrl = media.url;
		}
	}}
/>

<div class="flex flex-col gap-4 lg:h-[calc(100dvh-6.5rem)] lg:overflow-hidden">
	<header class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
		<div class="flex items-center gap-3">
			<Button
				variant="outline"
				size="icon-sm"
				href="/admin/products"
				aria-label="Kembali ke daftar produk"
			>
				<ArrowLeft class="size-4" aria-hidden="true" />
			</Button>
			<div>
				<div class="flex items-center gap-2">
					<h1 class="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
						{data.product ? 'Edit Produk' : 'Tambah Produk Baru'}
					</h1>
					{#if data.product}
						<Badge variant={status === 'published' ? 'default' : 'secondary'}>
							{status === 'published' ? 'Published' : 'Draft'}
						</Badge>
					{/if}
				</div>
				<p class="text-xs text-muted-foreground">
					Atur informasi utama, jenis pengiriman, harga, dan media produk.
				</p>
			</div>
		</div>

		<div class="flex items-center gap-2">
			{#if data.product && data.product.status === 'published'}
				<Button
					variant="outline"
					size="sm"
					href="/shop/{data.product.slug}"
					target="_blank"
					rel="noopener noreferrer"
				>
					Lihat Produk
					<ExternalLink class="size-3.5" aria-hidden="true" />
				</Button>
			{/if}
			<Button type="submit" form="product-editor-form" size="sm" disabled={saving}>
				{saving ? 'Menyimpan...' : data.product ? 'Simpan Perubahan' : 'Terbitkan Produk'}
			</Button>
		</div>
	</header>

	{#if form?.error}
		<div
			role="alert"
			class="shrink-0 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
		>
			{form.error}
		</div>
	{/if}

	<form
		id="product-editor-form"
		method="POST"
		action="?/save"
		use:enhance={() => {
			saving = true;
			return async ({ update }) => {
				await update();
				saving = false;
			};
		}}
		class="grid min-h-0 flex-1 gap-5 lg:grid-cols-12"
	>
		<input type="hidden" name="id" value={data.product?.id ?? ''} />

		<!-- Kolom Kiri: Konten & Deskripsi Utama -->
		<section
			aria-label="Informasi dan deskripsi produk"
			class="flex min-h-0 flex-col gap-3.5 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-8"
		>
			<div class="grid shrink-0 gap-3.5 sm:grid-cols-2">
				<div class="space-y-1">
					<Label for="prod-title">Nama Produk</Label>
					<Input
						id="prod-title"
						name="title"
						required
						bind:value={title}
						oninput={() => {
							if (!slugTouched) slug = slugify(title);
						}}
						placeholder="Contoh: Paket Kopi Arabika 250g"
					/>
				</div>
				<div class="space-y-1">
					<Label for="prod-slug">Slug URL</Label>
					<Input
						id="prod-slug"
						name="slug"
						required
						aria-describedby="prod-slug-hint"
						bind:value={slug}
						oninput={() => (slugTouched = true)}
						placeholder="paket-kopi-arabika-250g"
					/>
					<p id="prod-slug-hint" class="truncate text-[11px] text-muted-foreground">
						URL: <span class="font-mono text-foreground">/shop/{slug || 'slug-produk'}</span>
					</p>
				</div>
			</div>

			<div class="shrink-0 space-y-1">
				<div class="flex items-center justify-between">
					<Label for="prod-summary">Ringkasan Singkat</Label>
					<span class="text-[11px] text-muted-foreground">{summary.length}/320</span>
				</div>
				<Input
					id="prod-summary"
					name="summary"
					maxlength={320}
					bind:value={summary}
					placeholder="Satu kalimat keunggulan utama yang tampil di atas tombol beli..."
				/>
			</div>

			<div class="flex min-h-0 flex-1 flex-col space-y-1">
				<div class="flex shrink-0 items-center justify-between">
					<Label for="prod-desc">Deskripsi Lengkap</Label>
					<span class="text-[11px] text-muted-foreground">{description.length} karakter</span>
				</div>
				<textarea
					id="prod-desc"
					name="description"
					aria-describedby="prod-desc-hint"
					bind:value={description}
					placeholder="Tuliskan detail spesifikasi, manfaat, ukuran, cara penggunaan, atau syarat layanan..."
					class="min-h-48 w-full flex-1 resize-none rounded-md border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				></textarea>
				<p id="prod-desc-hint" class="shrink-0 text-[11px] text-muted-foreground">
					Mendukung teks biasa maupun format paragraf HTML dasar yang aman.
				</p>
			</div>
		</section>

		<!-- Kolom Kanan: Panel Pengaturan Scroll Internal + Aksi Publikasi Tersemat -->
		<aside
			aria-label="Pengaturan produk"
			class="flex min-h-0 flex-col justify-between rounded-xl border border-border bg-card p-4 lg:col-span-4"
		>
			<div class="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
				<div class="space-y-3">
					<fieldset class="space-y-2">
						<legend class="text-xs font-semibold text-foreground">Jenis Produk</legend>
						<div class="grid grid-cols-2 gap-2">
							{#each PRODUCT_TYPE_OPTIONS as opt (opt.value)}
								<label
									class="flex cursor-pointer flex-col rounded-lg border px-2.5 py-2 transition-colors focus-within:ring-2 focus-within:ring-ring {productType ===
									opt.value
										? 'border-foreground bg-muted/50'
										: 'border-border bg-background hover:bg-muted/30'}"
								>
									<input
										type="radio"
										name="productType"
										value={opt.value}
										bind:group={productType}
										class="sr-only"
									/>
									<span class="text-xs font-semibold text-foreground">{opt.label}</span>
									<span class="mt-0.5 text-[11px] leading-snug text-muted-foreground">
										{opt.hint}
									</span>
								</label>
							{/each}
						</div>
					</fieldset>

					{#if productType === 'digital'}
						<div class="space-y-2.5 border-t border-border pt-3">
							<div class="space-y-1">
								<Label for="prod-digital-url">Link Download File</Label>
								<div class="flex gap-2">
									<Input
										id="prod-digital-url"
										name="digitalUrl"
										bind:value={digitalUrl}
										placeholder="https://... atau pilih Media"
									/>
									<Button
										type="button"
										variant="outline"
										size="sm"
										onclick={() => {
											mediaTarget = 'digital';
											mediaPickerOpen = true;
										}}
									>
										Pilih
									</Button>
								</div>
							</div>
							<div class="space-y-1">
								<Label for="prod-digital-text">Teks Akses / Kode Lisensi</Label>
								<textarea
									id="prod-digital-text"
									name="digitalDeliveryText"
									rows={3}
									bind:value={digitalDeliveryText}
									placeholder="Kode lisensi atau instruksi akses setelah checkout..."
									class="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								></textarea>
							</div>
						</div>
					{:else if productType === 'affiliate'}
						<div class="space-y-2.5 border-t border-border pt-3">
							<div class="space-y-1">
								<Label for="prod-ext-url">URL Produk Eksternal</Label>
								<Input
									id="prod-ext-url"
									name="externalUrl"
									bind:value={externalUrl}
									placeholder="https://tokopedia.com/..."
								/>
							</div>
							<div class="space-y-1">
								<Label for="prod-ext-label">Label Tombol Beli</Label>
								<Input
									id="prod-ext-label"
									name="externalButtonLabel"
									bind:value={externalButtonLabel}
									placeholder="Beli di Mitra"
								/>
							</div>
						</div>
					{:else if productType === 'service'}
						<div class="space-y-2.5 border-t border-border pt-3">
							<div class="space-y-1">
								<Label for="prod-service-label">Label Tombol WhatsApp</Label>
								<Input
									id="prod-service-label"
									name="externalButtonLabel"
									bind:value={externalButtonLabel}
									placeholder="Konsultasi via WhatsApp"
								/>
							</div>
							<p class="text-[11px] leading-relaxed text-muted-foreground">
								Pembeli akan diarahkan langsung ke WhatsApp toko (diatur di Store Settings) dengan pesan otomatis nama layanan ini.
							</p>
						</div>
					{/if}
				</div>

				<div class="space-y-3 border-t border-border pt-4">
					<div class="flex items-center justify-between">
						<h2 class="text-xs font-semibold text-foreground">Harga &amp; Kategori</h2>
						{#if discountPercent > 0}
							<Badge variant="secondary" class="text-[11px] tabular-nums">
								Diskon {discountPercent}%
							</Badge>
						{/if}
					</div>

					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-1">
							<Label for="prod-price">Harga Normal</Label>
							<Input
								id="prod-price"
								name="price"
								type="number"
								min={0}
								required
								bind:value={price}
								class="tabular-nums"
							/>
						</div>
						<div class="space-y-1">
							<Label for="prod-sale">Harga Diskon</Label>
							<Input
								id="prod-sale"
								name="salePrice"
								type="number"
								min={0}
								bind:value={salePrice}
								placeholder="Opsional"
								class="tabular-nums"
							/>
						</div>
					</div>

					{#if productType === 'physical'}
						<div class="grid grid-cols-3 gap-2.5">
							<div class="space-y-1">
								<Label for="prod-stock">Stok</Label>
								<Input
									id="prod-stock"
									name="stock"
									type="number"
									min={0}
									bind:value={stock}
									class="tabular-nums"
								/>
							</div>
							<div class="space-y-1">
								<Label for="prod-weight">Berat (gram)</Label>
								<Input
									id="prod-weight"
									name="weightGrams"
									type="number"
									min={1}
									bind:value={weightGrams}
									placeholder="500"
									class="tabular-nums"
								/>
							</div>
							<div class="space-y-1">
								<Label for="prod-sku">SKU</Label>
								<Input id="prod-sku" name="sku" bind:value={sku} placeholder="KOP-01" />
							</div>
						</div>
						<p class="text-[11px] text-muted-foreground">
							Contoh berat: 500g = 0,5 kg, 1500g = 1,5 kg (dipakai hitung ongkir otomatis).
						</p>
					{:else}
						<input type="hidden" name="stock" value={999} />
						<input type="hidden" name="weightGrams" value={500} />
						<div class="space-y-1">
							<Label for="prod-sku">Kode / Referensi (Opsional)</Label>
							<Input id="prod-sku" name="sku" bind:value={sku} placeholder="DIG-01" />
						</div>
					{/if}

					<div class="space-y-1">
						<Label for="prod-cat">Kategori</Label>
						<Input id="prod-cat" name="category" bind:value={category} placeholder="Umum" />
					</div>
				</div>

				<div class="space-y-2 border-t border-border pt-4">
					<Label for="prod-img">Gambar Utama</Label>
					<div class="flex gap-2">
						<Input
							id="prod-img"
							name="imageUrl"
							bind:value={imageUrl}
							placeholder="/uploads/... atau https://..."
						/>
						<Button
							type="button"
							variant="outline"
							size="sm"
							aria-label="Pilih gambar dari Media Library"
							onclick={() => {
								mediaTarget = 'image';
								mediaPickerOpen = true;
							}}
						>
							<ImageIcon class="size-4" aria-hidden="true" />
						</Button>
						{#if imageUrl}
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label="Hapus gambar produk"
								onclick={() => (imageUrl = '')}
								class="text-destructive hover:text-destructive"
							>
								<Trash2 class="size-4" aria-hidden="true" />
							</Button>
						{/if}
					</div>
					{#if imageUrl}
						<div class="overflow-hidden rounded-lg border border-border bg-muted">
							<img
								src={imageUrl}
								alt={title ? `Pratinjau foto ${title}` : 'Pratinjau foto produk'}
								class="aspect-16/10 w-full object-cover"
							/>
						</div>
					{:else}
						<div
							class="flex aspect-16/10 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-xs text-muted-foreground"
						>
							<span class="inline-flex items-center gap-1.5">
								<Package class="size-4" aria-hidden="true" />
								Belum ada gambar dipilih
							</span>
						</div>
					{/if}
				</div>
			</div>

			<!-- Status & Tombol Simpan selalu terlihat di bawah -->
			<div class="mt-4 shrink-0 space-y-3 border-t border-border pt-3">
				<div class="space-y-1">
					<Label for="prod-status">Status Publikasi</Label>
					<select
						id="prod-status"
						name="status"
						bind:value={status}
						class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					>
						<option value="published">Published (Tampil di Toko)</option>
						<option value="draft">Draft (Disembunyikan)</option>
					</select>
				</div>

				<label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
					<input type="checkbox" name="featured" bind:checked={featured} class="rounded border-input" />
					Tandai sebagai produk unggulan
				</label>

				<div class="flex items-center gap-2 pt-1">
					<Button variant="outline" href="/admin/products" class="flex-1">Batal</Button>
					<Button type="submit" class="flex-1" disabled={saving}>
						{saving ? 'Menyimpan...' : data.product ? 'Simpan' : 'Terbitkan'}
					</Button>
				</div>
			</div>
		</aside>
	</form>
</div>
