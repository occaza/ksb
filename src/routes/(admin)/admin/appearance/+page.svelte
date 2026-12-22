<script lang="ts">
	import { enhance } from '$app/forms';
	import { Check, Monitor, Moon, Sun } from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ACCENT_PRESETS, findAccentPreset } from '#lib/themes/accent-presets.js';
	import {
		CONTAINER_WIDTH_MAP,
		DEFAULT_THEME_TOKENS,
		FONT_PRESET_MAP,
		RADIUS_PRESET_MAP,
		type ThemeTokens
	} from '#lib/themes/design-tokens.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let selectedAccent = $state('');
	let selectedTheme = $state('');
	let selectedFont = $state<ThemeTokens['fontPreset'] | ''>('');
	let selectedRadius = $state<ThemeTokens['radiusPreset'] | ''>('');
	let selectedWidth = $state<ThemeTokens['containerWidth'] | ''>('');
	let saving = $state(false);

	let activeAccent = $derived(selectedAccent || data.settings.accentPreset);
	let activeTheme = $derived(selectedTheme || data.settings.defaultTheme);
	let activeFont = $derived(
		selectedFont || data.themeTokens?.fontPreset || DEFAULT_THEME_TOKENS.fontPreset
	);
	let activeRadius = $derived(
		selectedRadius || data.themeTokens?.radiusPreset || DEFAULT_THEME_TOKENS.radiusPreset
	);
	let activeWidth = $derived(
		selectedWidth || data.themeTokens?.containerWidth || DEFAULT_THEME_TOKENS.containerWidth
	);
	let previewPreset = $derived(findAccentPreset(activeAccent));
	let previewFontStack = $derived(FONT_PRESET_MAP[activeFont]?.stack ?? FONT_PRESET_MAP.sans.stack);
	let previewRadiusVal = $derived(RADIUS_PRESET_MAP[activeRadius]?.value ?? '0.5rem');

	const themeOptions = [
		{
			value: 'system',
			label: 'Ikuti sistem',
			description: 'Sesuai preferensi perangkat',
			icon: Monitor
		},
		{ value: 'light', label: 'Terang', description: 'Latar putih netral', icon: Sun },
		{ value: 'dark', label: 'Gelap', description: 'Latar gelap netral', icon: Moon }
	] as const;
</script>

<svelte:head>
	<title>Appearance — Admin {data.settings.siteName}</title>
</svelte:head>

<form
	method="POST"
	class="space-y-8"
	use:enhance={() => {
		saving = true;
		return async ({ update, result }) => {
			await update({ reset: false });
			saving = false;
			if (result.type === 'success' && typeof document !== 'undefined') {
				try {
					localStorage.removeItem('theme');
				} catch {
					// Ignore storage errors
				}
				if (activeTheme === 'dark') {
					document.documentElement.classList.add('dark');
				} else if (activeTheme === 'light') {
					document.documentElement.classList.remove('dark');
				} else {
					const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
					document.documentElement.classList.toggle('dark', prefersDark);
				}
			}
		};
	}}
>
	<header class="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Appearance</h1>
			<p class="text-sm text-muted-foreground">
				Atur warna aksen, mode tema bawaan, tipografi, radius sudut, dan lebar konten situs.
			</p>
		</div>
		<Button type="submit" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan Perubahan'}
		</Button>
	</header>

	{#if form?.error}
		<p
			role="alert"
			class="rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
		>
			{form.error}
		</p>
	{:else if form?.success}
		<p
			role="status"
			class="rounded-md border border-border bg-muted/60 px-3.5 py-2.5 text-xs text-foreground"
		>
			Pengaturan tampilan disimpan dan langsung diterapkan.
		</p>
	{/if}

	<div class="divide-y divide-border">
		<!-- Section 1: Warna Aksen -->
		<section class="grid gap-6 pb-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-1.5">
				<h2 class="text-sm font-semibold text-foreground">Warna Aksen</h2>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Menentukan warna tombol utama, indikator fokus, dan elemen aktif di seluruh situs.
				</p>
			</div>

			<div class="space-y-4 rounded-lg border border-border bg-card p-5">
				<div
					role="radiogroup"
					aria-label="Preset Warna Aksen"
					class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
				>
					{#each ACCENT_PRESETS as preset (preset.id)}
						{@const checked = activeAccent === preset.id}
						<label
							class={cn(
								'relative flex cursor-pointer items-center justify-between gap-2.5 rounded-md border px-3.5 py-2.5 text-xs transition-colors has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
								checked
									? 'border-foreground bg-muted/60 font-medium text-foreground'
									: 'border-border bg-background text-muted-foreground hover:bg-muted/30 hover:text-foreground'
							)}
						>
							<input
								type="radio"
								name="accentPreset"
								value={preset.id}
								{checked}
								onchange={() => (selectedAccent = preset.id)}
								class="sr-only appearance-none"
							/>
							<span class="flex items-center gap-2.5">
								<span
									class="size-4 shrink-0 rounded-full border border-foreground/20"
									style:background="linear-gradient(135deg, {preset.lightPrimary} 50%, {preset.darkPrimary} 50%)"
									aria-hidden="true"
								></span>
								<span>{preset.label}</span>
							</span>
							{#if checked}
								<Check class="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
							{/if}
						</label>
					{/each}
				</div>

				<div
					class="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-background px-4 py-3"
				>
					<span class="text-xs text-muted-foreground">
						Pratinjau aksen <strong class="font-medium text-foreground">{previewPreset.label}</strong>
					</span>
					<div class="flex flex-wrap items-center gap-2">
						<span
							class="inline-flex h-8 items-center px-3 text-xs font-medium"
							style:border-radius={previewRadiusVal}
							style:background-color={previewPreset.lightPrimary}
							style:color={previewPreset.lightPrimaryForeground}
						>
							Tombol Light
						</span>
						<span
							class="inline-flex h-8 items-center px-3 text-xs font-medium"
							style:border-radius={previewRadiusVal}
							style:background-color={previewPreset.darkPrimary}
							style:color={previewPreset.darkPrimaryForeground}
						>
							Tombol Dark
						</span>
						<Badge variant="outline">Badge</Badge>
					</div>
				</div>
			</div>
		</section>

		<!-- Section 2: Mode Tema Bawaan -->
		<section class="grid gap-6 py-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-1.5">
				<h2 class="text-sm font-semibold text-foreground">Mode Tema Bawaan</h2>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Dipakai saat pengunjung pertama kali membuka situs sebelum memilih tema secara manual.
				</p>
			</div>

			<div class="rounded-lg border border-border bg-card p-5">
				<div
					role="radiogroup"
					aria-label="Mode Tema Bawaan"
					class="grid grid-cols-1 gap-3 sm:grid-cols-3"
				>
					{#each themeOptions as option (option.value)}
						{@const checked = activeTheme === option.value}
						{@const Icon = option.icon}
						<label
							class={cn(
								'flex cursor-pointer items-start justify-between gap-3 rounded-md border px-3.5 py-3 text-xs transition-colors has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
								checked
									? 'border-foreground bg-muted/60 text-foreground'
									: 'border-border bg-background text-muted-foreground hover:bg-muted/30 hover:text-foreground'
							)}
						>
							<input
								type="radio"
								name="defaultTheme"
								value={option.value}
								{checked}
								onchange={() => (selectedTheme = option.value)}
								class="sr-only appearance-none"
							/>
							<span class="flex items-start gap-2.5">
								<Icon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								<span class="space-y-0.5">
									<span class="block font-medium text-foreground">{option.label}</span>
									<span class="block text-[11px] text-muted-foreground">{option.description}</span>
								</span>
							</span>
							{#if checked}
								<Check class="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden="true" />
							{/if}
						</label>
					{/each}
				</div>
			</div>
		</section>

		<!-- Section 3: Tipografi, Sudut & Lebar Konten -->
		<section class="grid gap-6 pt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
			<div class="space-y-1.5">
				<h2 class="text-sm font-semibold text-foreground">Tipografi &amp; Tata Letak</h2>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Token desain global yang mengatur jenis huruf utama, kebulatan sudut kartu/tombol, dan
					batas lebar konten halaman publik.
				</p>
			</div>

			<div class="space-y-5 rounded-lg border border-border bg-card p-5">
				<div class="grid gap-4 sm:grid-cols-3">
					<div class="space-y-1.5">
						<label for="fontPreset" class="text-xs font-medium text-foreground">Tipografi</label>
						<select
							id="fontPreset"
							name="fontPreset"
							value={activeFont}
							onchange={(e) =>
								(selectedFont = e.currentTarget.value as ThemeTokens['fontPreset'])}
							class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
						>
							{#each Object.entries(FONT_PRESET_MAP) as [key, item] (key)}
								<option value={key}>{item.label}</option>
							{/each}
						</select>
					</div>

					<div class="space-y-1.5">
						<label for="radiusPreset" class="text-xs font-medium text-foreground">
							Gaya Sudut (Radius)
						</label>
						<select
							id="radiusPreset"
							name="radiusPreset"
							value={activeRadius}
							onchange={(e) =>
								(selectedRadius = e.currentTarget.value as ThemeTokens['radiusPreset'])}
							class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
						>
							{#each Object.entries(RADIUS_PRESET_MAP) as [key, item] (key)}
								<option value={key}>{item.label}</option>
							{/each}
						</select>
					</div>

					<div class="space-y-1.5">
						<label for="containerWidth" class="text-xs font-medium text-foreground">
							Lebar Konten Publik
						</label>
						<select
							id="containerWidth"
							name="containerWidth"
							value={activeWidth}
							onchange={(e) =>
								(selectedWidth = e.currentTarget.value as ThemeTokens['containerWidth'])}
							class="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
						>
							{#each Object.entries(CONTAINER_WIDTH_MAP) as [key, item] (key)}
								<option value={key}>{item.label}</option>
							{/each}
						</select>
					</div>
				</div>

				<!-- Live Typography & Radius Preview -->
				<div
					class="border border-border bg-background p-4 space-y-1.5"
					style:font-family={previewFontStack}
					style:border-radius={previewRadiusVal}
				>
					<p class="text-sm font-semibold text-foreground">
						Pratinjau Tipografi &amp; Sudut ({data.settings.siteName})
					</p>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Teks paragraf dan lengkungan kontainer akan mengikuti token desain ini di seluruh
						halaman publik.
					</p>
				</div>
			</div>
		</section>
	</div>

	<div class="flex justify-end border-t border-border pt-5">
		<Button type="submit" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan Perubahan'}
		</Button>
	</div>
</form>
