<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let saving = $state(false);

	let values = $derived(form?.values ?? data.analytics);
</script>

<svelte:head>
	<title>Analytics & Ads — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<header class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Analytics & Ads</h1>
		<p class="text-sm text-muted-foreground">
			Pasang ID tracking dan monetisasi iklan untuk halaman publik. Kosongkan field yang tidak
			digunakan.
		</p>
	</header>

	{#if form?.error}
		<p
			role="alert"
			class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
		>
			{form.error}
		</p>
	{:else if form?.success}
		<p
			role="status"
			class="rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground"
		>
			{form.success}
		</p>
	{/if}

	<form
		method="POST"
		use:enhance={() => {
			saving = true;
			return async ({ update }) => {
				await update();
				saving = false;
			};
		}}
		class="space-y-6 rounded-lg border border-border bg-card p-5"
	>
		<div class="space-y-4">
			<div class="border-b border-border pb-3">
				<h2 class="text-sm font-semibold tracking-tight">Google Ecosystem</h2>
				<p class="text-xs text-muted-foreground">
					Tag dimuat otomatis di halaman publik saja, tidak di dashboard admin.
				</p>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="ga-id">Google Analytics 4 (Measurement ID)</Label>
					<Input
						id="ga-id"
						name="gaMeasurementId"
						value={values.gaMeasurementId}
						placeholder="G-XXXXXXXXXX"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="gads-id">Google Ads (Conversion ID)</Label>
					<Input
						id="gads-id"
						name="googleAdsId"
						value={values.googleAdsId}
						placeholder="AW-123456789"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="adsense-id">Google AdSense (Publisher ID)</Label>
					<Input
						id="adsense-id"
						name="googleAdsenseClientId"
						value={values.googleAdsenseClientId}
						placeholder="ca-pub-1234567890123456"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="gtm-id">Google Tag Manager (Container ID)</Label>
					<Input
						id="gtm-id"
						name="gtmContainerId"
						value={values.gtmContainerId}
						placeholder="GTM-XXXXXXX"
						class="font-mono text-xs"
					/>
				</div>
			</div>
		</div>

		<div class="space-y-4 border-t border-border pt-5">
			<div>
				<h2 class="text-sm font-semibold tracking-tight">Slot Iklan Manual (AdSense)</h2>
				<p class="text-xs text-muted-foreground">
					Opsional. Isi dengan 10 digit Ad Unit Slot ID jika ingin menempatkan iklan manual di luar
					Auto Ads. Kosongkan jika belum ada.
				</p>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="slot-blog-list">Daftar Blog (Bawah Artikel Utama)</Label>
					<Input
						id="slot-blog-list"
						name="adSlotBlogList"
						value={values.adSlotBlogList}
						placeholder="1234567890"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="slot-post-top">Single Post (Atas Konten)</Label>
					<Input
						id="slot-post-top"
						name="adSlotPostTop"
						value={values.adSlotPostTop}
						placeholder="1234567890"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="slot-post-sidebar">Single Post (Sidebar Desktop)</Label>
					<Input
						id="slot-post-sidebar"
						name="adSlotPostSidebar"
						value={values.adSlotPostSidebar}
						placeholder="1234567890"
						class="font-mono text-xs"
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="slot-post-bottom">Single Post (Akhir Artikel)</Label>
					<Input
						id="slot-post-bottom"
						name="adSlotPostBottom"
						value={values.adSlotPostBottom}
						placeholder="1234567890"
						class="font-mono text-xs"
					/>
				</div>
			</div>

			<label class="flex items-center gap-2.5 pt-1 text-xs text-foreground">
				<input
					type="checkbox"
					name="adPreviewEnabled"
					checked={values.adPreviewEnabled}
					class="size-4 rounded border-input accent-primary"
				/>
				<span>
					Tampilkan kotak pratinjau slot iklan di halaman publik (untuk cek layout sebelum AdSense
					aktif)
				</span>
			</label>
		</div>

		<div class="space-y-4 border-t border-border pt-5">
			<div>
				<h2 class="text-sm font-semibold tracking-tight">Meta / Social</h2>
				<p class="text-xs text-muted-foreground">
					Lacak konversi dan audiens untuk Facebook & Instagram Ads.
				</p>
			</div>

			<div class="max-w-sm space-y-1.5">
				<Label for="meta-pixel-id">Meta (Facebook) Pixel ID</Label>
				<Input
					id="meta-pixel-id"
					name="metaPixelId"
					value={values.metaPixelId}
					placeholder="123456789012345"
					class="font-mono text-xs"
				/>
			</div>
		</div>

		<div class="flex justify-end border-t border-border pt-4">
			<Button type="submit" size="sm" disabled={saving}>
				{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
			</Button>
		</div>
	</form>
</div>
