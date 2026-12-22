<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { findAccentPreset } from '#lib/themes/accent-presets.js';
	import {
		CONTAINER_WIDTH_MAP,
		DEFAULT_THEME_TOKENS,
		FONT_PRESET_MAP,
		RADIUS_PRESET_MAP
	} from '#lib/themes/design-tokens.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	let preset = $derived(findAccentPreset(data.settings.accentPreset));
	let tokens = $derived(data.themeTokens ?? DEFAULT_THEME_TOKENS);
	let fontStack = $derived(FONT_PRESET_MAP[tokens.fontPreset]?.stack ?? FONT_PRESET_MAP.sans.stack);
	let radiusVal = $derived(RADIUS_PRESET_MAP[tokens.radiusPreset]?.value ?? '0.5rem');
	let containerMax = $derived(CONTAINER_WIDTH_MAP[tokens.containerWidth]?.value ?? '72rem');

	let themeStyleTag = $derived(
		`<style id="kb-accent-vars">:root{--radius:${radiusVal};--kb-container-max:${containerMax};--primary:${preset.lightPrimary};--primary-foreground:${preset.lightPrimaryForeground};--sidebar-primary:${preset.lightPrimary};--sidebar-primary-foreground:${preset.lightPrimaryForeground};}body{font-family:${fontStack};}.dark{--primary:${preset.darkPrimary};--primary-foreground:${preset.darkPrimaryForeground};--sidebar-primary:${preset.darkPrimary};--sidebar-primary-foreground:${preset.darkPrimaryForeground};}</style>`
	);

	$effect(() => {
		if (typeof document === 'undefined') return;
		try {
			if (localStorage.getItem('theme')) return;
		} catch {
			// Ignore storage errors
		}
		if (data.settings.defaultTheme === 'dark') {
			document.documentElement.classList.add('dark');
		} else if (data.settings.defaultTheme === 'light') {
			document.documentElement.classList.remove('dark');
		} else {
			const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
			document.documentElement.classList.toggle('dark', prefersDark);
		}
	});
</script>

<svelte:head>
	<title>{data.settings.siteName}</title>
	<meta name="description" content={data.settings.seoDescription} />
	<link rel="icon" href={favicon} />
	<!-- Safe: values come strictly from static ACCENT_PRESETS allowlist -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html themeStyleTag}
</svelte:head>

{@render children()}
