<script lang="ts">
	import { page } from '$app/state';
	import ThemeToggle from '#lib/components/shared/theme-toggle.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');
</script>

<div class="flex min-h-dvh flex-col bg-background text-foreground">
	<header class="flex h-14 items-center justify-between px-4 sm:px-6">
		<a href="/" class="text-sm font-semibold tracking-tight text-foreground"> {siteName} </a>
		<ThemeToggle />
	</header>

	<main class="flex flex-1 items-center justify-center px-4 py-12">
		<div class="w-full max-w-sm">
			{@render children()}
		</div>
	</main>
</div>
