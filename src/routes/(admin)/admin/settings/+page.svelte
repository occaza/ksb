<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, Globe, Image as ImageIcon } from 'lucide-svelte';
	import MediaPicker from '#lib/components/shared/media-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let saving = $state(false);
	let mediaPickerOpen = $state(false);
	let siteNameInput = $state('');
	let siteTaglineInput = $state('');
	let seoDescInput = $state('');
	let ogImageInput = $state('');
	let canonicalInput = $state('');

	$effect(() => {
		siteNameInput = form?.values?.siteName ?? data.settings.siteName;
		siteTaglineInput = form?.values?.siteTagline ?? data.settings.siteTagline;
		seoDescInput = form?.values?.seoDescription ?? data.settings.seoDescription;
		ogImageInput = form?.values?.defaultOgImageUrl ?? data.seo.defaultOgImageUrl;
		canonicalInput = form?.values?.canonicalBaseUrl ?? data.seo.canonicalBaseUrl;
	});

	let values = $derived({
		locale: form?.values?.locale ?? data.settings.locale,
		timezone: form?.values?.timezone ?? data.settings.timezone,
		twitterHandle: form?.values?.twitterHandle ?? data.seo.twitterHandle,
		robotsIndex: form?.values?.robotsIndex ?? data.seo.robotsIndex,
		googleSiteVerification:
			form?.values?.googleSiteVerification ?? data.seo.googleSiteVerification,
		organizationName: form?.values?.organizationName ?? data.seo.organizationName,
		enableJsonLd: form?.values?.enableJsonLd ?? data.seo.enableJsonLd,
		customRobotsTxt: form?.values?.customRobotsTxt ?? data.seo.customRobotsTxt
	});

	const timezones = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'UTC'];
</script>

<svelte:head>
	<title>Settings — Admin {data.settings.siteName}</title>
</svelte:head>

<MediaPicker
	bind:open={mediaPickerOpen}
	onselect={(media) => {
		ogImageInput = media.url;
	}}
/>

<form
	method="POST"
	class="space-y-8"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update({ reset: false });
			saving = false;
		};
	}}
>
	<header class="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
			<p class="text-sm text-muted-foreground">
				Identitas situs, lokalisasi, dan pengaturan visibilitas mesin pencari.
			</p>
		</div>
		<Button type="submit" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
		</Button>
	</header>

	{#if form?.seoError}
		<p
			role="alert"
			class="rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
		>
			{form.seoError}
		</p>
	{:else if form?.success}
		<p
			role="status"
			class="rounded-md border border-border bg-muted/60 px-3.5 py-2.5 text-xs text-foreground"
		>
			Pengaturan aplikasi dan SEO berhasil disimpan.
		</p>
	{/if}

	<div class="divide-y divide-border">
		<!-- Section 1: Identitas & Lokalisasi -->
		<section class="grid gap-6 pb-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-1.5">
				<h2 class="text-sm font-semibold text-foreground">Identitas &amp; Lokalisasi</h2>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Nama situs, tagline, bahasa utama, dan zona waktu yang dipakai di header, footer, serta
					format tanggal.
				</p>
			</div>

			<div class="space-y-4 rounded-lg border border-border bg-card p-5">
				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="siteName">Nama Situs</Label>
						<Input
							id="siteName"
							name="siteName"
							required
							maxlength={80}
							bind:value={siteNameInput}
							placeholder="Nama aplikasi Anda"
						/>
						{#if form?.errors?.siteName?.[0]}
							<p class="text-xs text-destructive">{form.errors.siteName[0]}</p>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="siteTagline">Tagline</Label>
						<Input
							id="siteTagline"
							name="siteTagline"
							maxlength={160}
							bind:value={siteTaglineInput}
							placeholder="Ringkasan singkat produk"
						/>
						{#if form?.errors?.siteTagline?.[0]}
							<p class="text-xs text-destructive">{form.errors.siteTagline[0]}</p>
						{/if}
					</div>
				</div>

				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<Label for="seoDescription">Deskripsi Meta Default</Label>
						<span class="text-[11px] text-muted-foreground tabular-nums">
							{seoDescInput.length}/160
						</span>
					</div>
					<Input
						id="seoDescription"
						name="seoDescription"
						maxlength={160}
						bind:value={seoDescInput}
						placeholder="Ringkasan situs yang tampil di hasil pencarian Google"
					/>
					{#if form?.errors?.seoDescription?.[0]}
						<p class="text-xs text-destructive">{form.errors.seoDescription[0]}</p>
					{/if}
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="locale">Bahasa</Label>
						<select
							id="locale"
							name="locale"
							value={values.locale}
							class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						>
							<option value="id">Indonesia (id)</option>
							<option value="en">English (en)</option>
						</select>
					</div>

					<div class="space-y-1.5">
						<Label for="timezone">Zona Waktu</Label>
						<select
							id="timezone"
							name="timezone"
							value={values.timezone}
							class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						>
							{#each timezones as tz (tz)}
								<option value={tz}>{tz}</option>
							{/each}
						</select>
					</div>
				</div>
			</div>
		</section>

		<!-- Section 2: SEO & Metadata Publik -->
		<section class="grid gap-6 py-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-3">
				<div class="space-y-1.5">
					<h2 class="text-sm font-semibold text-foreground">SEO &amp; Metadata</h2>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Atur URL kanonik, gambar pratinjau OpenGraph, verifikasi Search Console, dan data
						terstruktur Schema.org.
					</p>
				</div>
				<div class="flex flex-col gap-1.5 text-xs">
					<a
						href="/sitemap.xml"
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex w-fit items-center gap-1.5 text-muted-foreground hover:text-foreground"
					>
						<ExternalLink class="size-3.5" aria-hidden="true" />
						<span>Buka /sitemap.xml</span>
					</a>
					<a
						href="/robots.txt"
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex w-fit items-center gap-1.5 text-muted-foreground hover:text-foreground"
					>
						<ExternalLink class="size-3.5" aria-hidden="true" />
						<span>Buka /robots.txt</span>
					</a>
				</div>
			</div>

			<div class="space-y-5 rounded-lg border border-border bg-card p-5">
				<!-- Live Google SERP Preview -->
				<div class="space-y-1 rounded-md border border-border bg-background p-3.5">
					<div class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
						<Globe class="size-3" aria-hidden="true" />
						<span class="truncate">{canonicalInput || 'https://domainanda.com'}</span>
					</div>
					<p class="truncate text-sm font-medium text-blue-600 dark:text-blue-400">
						{siteNameInput || 'KarsaBuilder'}{siteTaglineInput ? ` | ${siteTaglineInput}` : ''}
					</p>
					<p class="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
						{seoDescInput || 'Deskripsi situs akan tampil di hasil pencarian Google.'}
					</p>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="canonicalBaseUrl">Canonical Base URL</Label>
						<Input
							id="canonicalBaseUrl"
							name="canonicalBaseUrl"
							placeholder="https://domainanda.com"
							bind:value={canonicalInput}
						/>
					</div>

					<div class="space-y-1.5">
						<Label for="googleSiteVerification">Google Site Verification</Label>
						<Input
							id="googleSiteVerification"
							name="googleSiteVerification"
							placeholder="Kode verifikasi Search Console"
							value={values.googleSiteVerification}
						/>
					</div>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="defaultOgImageUrl">Gambar Share Default (OG Image)</Label>
						<div class="flex gap-2">
							<Input
								id="defaultOgImageUrl"
								name="defaultOgImageUrl"
								placeholder="https://... atau /..."
								bind:value={ogImageInput}
							/>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onclick={() => (mediaPickerOpen = true)}
							>
								<ImageIcon class="size-3.5" aria-hidden="true" />
								<span>Pilih</span>
							</Button>
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="twitterHandle">Twitter / X Handle</Label>
						<Input
							id="twitterHandle"
							name="twitterHandle"
							placeholder="@akunanda"
							value={values.twitterHandle}
						/>
					</div>
				</div>

				<div class="space-y-1.5">
					<Label for="organizationName">Nama Organisasi / Brand (JSON-LD)</Label>
					<Input
						id="organizationName"
						name="organizationName"
						placeholder={siteNameInput || 'Nama Perusahaan / Brand'}
						value={values.organizationName}
					/>
				</div>

				<div class="space-y-2.5 border-t border-border pt-4 text-xs">
					<label class="flex cursor-pointer items-center gap-2.5 text-foreground">
						<input
							type="checkbox"
							name="robotsIndex"
							checked={values.robotsIndex}
							class="rounded border-border"
						/>
						<span>
							Izinkan mesin pencari mengindeks situs (<code class="text-muted-foreground">index, follow</code>)
						</span>
					</label>
					<label class="flex cursor-pointer items-center gap-2.5 text-foreground">
						<input
							type="checkbox"
							name="enableJsonLd"
							checked={values.enableJsonLd}
							class="rounded border-border"
						/>
						<span>Aktifkan Structured Data Schema.org (JSON-LD) untuk Website &amp; Artikel</span>
					</label>
				</div>
			</div>
		</section>

		<!-- Section 3: Kontrol Crawler (robots.txt) -->
		<section class="grid gap-6 pt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-1.5">
				<h2 class="text-sm font-semibold text-foreground">Aturan Crawler (robots.txt)</h2>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Kosongkan untuk memakai aturan bawaan otomatis beserta tautan Sitemap, atau tulis aturan
					kustom Anda sendiri.
				</p>
			</div>

			<div class="space-y-2 rounded-lg border border-border bg-card p-5">
				<Label for="customRobotsTxt">Isi Custom robots.txt (Opsional)</Label>
				<textarea
					id="customRobotsTxt"
					name="customRobotsTxt"
					rows={5}
					placeholder={`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: https://domainanda.com/sitemap.xml`}
					value={values.customRobotsTxt}
					class="w-full rounded-md border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
				></textarea>
			</div>
		</section>
	</div>

	<div class="flex justify-end border-t border-border pt-5">
		<Button type="submit" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
		</Button>
	</div>
</form>
