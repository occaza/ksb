<script lang="ts">
	import { Menu, X } from 'lucide-svelte';
	import { page } from '$app/state';
	import { buildTreeResponsiveCss } from '#lib/builder/styles.js';
	import BuilderNodeRenderer from '#lib/components/builder/BuilderNodeRenderer.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import ThemeToggle from '#lib/components/shared/theme-toggle.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');
	let siteDescription = $derived(page.data.settings?.seoDescription ?? '');
	let seo = $derived(page.data.seoSettings);
	let originUrl = $derived((seo?.canonicalBaseUrl || page.url.origin).replace(/\/+$/, ''));
	let canonicalUrl = $derived(`${originUrl}${page.url.pathname}`);
	let absoluteOgImage = $derived.by(() => {
		const raw = seo?.defaultOgImageUrl ?? '';
		if (!raw) return '';
		return raw.startsWith('/') ? `${originUrl}${raw}` : raw;
	});
	let websiteJsonLd = $derived.by(() => {
		if (!(seo?.enableJsonLd ?? true)) return '';
		const payload = {
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			name: seo?.organizationName || siteName,
			url: originUrl
		};
		return `<script type="application/ld+json">${JSON.stringify(payload)}<\/script>`;
	});
	let mobileMenuOpen = $state(false);
	let themeBuilderCss = $derived.by(() => {
		const parts: string[] = [];
		if (data.customHeaderTree) parts.push(buildTreeResponsiveCss(data.customHeaderTree));
		if (data.customFooterTree) parts.push(buildTreeResponsiveCss(data.customFooterTree));
		return parts.filter(Boolean).join('\n');
	});

	function closeMobileMenu() {
		mobileMenuOpen = false;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && mobileMenuOpen) {
			mobileMenuOpen = false;
		}
	}

	let analyticsHeadTags = $derived.by(() => {
		const a = data.analytics;
		if (!a) return '';
		const tags: string[] = [];

		if (a.gtmContainerId) {
			tags.push(
				`<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${a.gtmContainerId}');<\/script>`
			);
		}

		const primaryGtagId = a.gaMeasurementId || a.googleAdsId;
		if (primaryGtagId) {
			const configs = [a.gaMeasurementId, a.googleAdsId]
				.filter(Boolean)
				.map((id) => `gtag('config','${id}');`)
				.join('');
			tags.push(
				`<script async src="https://www.googletagmanager.com/gtag/js?id=${primaryGtagId}"><\/script>` +
					`<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${configs}<\/script>`
			);
		}

		if (a.googleAdsenseClientId) {
			tags.push(
				`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${a.googleAdsenseClientId}" crossorigin="anonymous"><\/script>`
			);
		}

		if (a.metaPixelId) {
			tags.push(
				`<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${a.metaPixelId}');fbq('track','PageView');<\/script>`
			);
		}

		return tags.join('\n');
	});
</script>

<svelte:head>
	<link rel="canonical" href={canonicalUrl} />
	<meta name="robots" content={seo?.robotsIndex === false ? 'noindex, nofollow' : 'index, follow'} />
	{#if seo?.googleSiteVerification}
		<meta name="google-site-verification" content={seo.googleSiteVerification} />
	{/if}
	<meta property="og:site_name" content={siteName} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:description" content={siteDescription} />
	{#if absoluteOgImage}
		<meta property="og:image" content={absoluteOgImage} />
		<meta name="twitter:image" content={absoluteOgImage} />
	{/if}
	<meta name="twitter:card" content={absoluteOgImage ? 'summary_large_image' : 'summary'} />
	{#if seo?.twitterHandle}
		<meta
			name="twitter:site"
			content={seo.twitterHandle.startsWith('@') ? seo.twitterHandle : `@${seo.twitterHandle}`}
		/>
	{/if}
	{#if websiteJsonLd}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html websiteJsonLd}
	{/if}
	{#if analyticsHeadTags}
		<!-- Safe: all IDs strictly validated by analyticsSettingsSchema regexes -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html analyticsHeadTags}
	{/if}
	{#if themeBuilderCss}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>${themeBuilderCss}</style>`}
	{/if}
</svelte:head>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="flex min-h-dvh flex-col bg-background text-foreground">
	{#if data.customHeaderTree}
		<header class="contents">
			{#each data.customHeaderTree as headerNode (headerNode.id)}
				<BuilderNodeRenderer node={headerNode} editable={false} />
			{/each}
		</header>
	{:else}
		<header class="sticky top-0 z-30 border-b border-border bg-background">
		<div
			class="mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-6"
			style:max-width="var(--kb-container-max, 72rem)"
		>
			<a
				href="/"
				class="inline-flex min-h-11 items-center text-sm font-semibold tracking-tight text-foreground sm:min-h-0"
			>
				{siteName}
			</a>

			<nav aria-label="Navigasi utama" class="hidden items-center gap-2 sm:flex">
				{#if page.data.moduleStates?.blog ?? true}
					<Button variant="ghost" size="sm" href="/blog">Blog</Button>
				{/if}
				{#each data.headerNav as item (item.id)}
					<Button variant="ghost" size="sm" href={item.href}>{item.label}</Button>
				{/each}
				{#if page.data.settings?.showAdminLinkInHeader ?? true}
					<Button variant="ghost" size="sm" href="/admin">Dashboard</Button>
					<Button variant="outline" size="sm" href="/login">Masuk</Button>
				{/if}
				<ThemeToggle />
			</nav>

			<div class="flex items-center gap-1.5 sm:hidden">
				<ThemeToggle />
				<button
					type="button"
					class="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
					aria-expanded={mobileMenuOpen}
					aria-controls="public-mobile-nav"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
				>
					{#if mobileMenuOpen}
						<X class="size-5" aria-hidden="true" />
					{:else}
						<Menu class="size-5" aria-hidden="true" />
					{/if}
				</button>
			</div>
		</div>

		{#if mobileMenuOpen}
			<nav
				id="public-mobile-nav"
				aria-label="Navigasi mobile"
				class="border-t border-border bg-background px-4 py-3 sm:hidden"
			>
				<div class="flex flex-col gap-1">
					{#if page.data.moduleStates?.blog ?? true}
						<a
							href="/blog"
							onclick={closeMobileMenu}
							class="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
						>
							Blog
						</a>
					{/if}
					{#each data.headerNav as item (item.id)}
						<a
							href={item.href}
							onclick={closeMobileMenu}
							class="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
						>
							{item.label}
						</a>
					{/each}
					{#if page.data.settings?.showAdminLinkInHeader ?? true}
						<a
							href="/admin"
							onclick={closeMobileMenu}
							class="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
						>
							Dashboard
						</a>
						<a
							href="/login"
							onclick={closeMobileMenu}
							class="mt-1 flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
						>
							Masuk
						</a>
					{/if}
				</div>
			</nav>
		{/if}
		</header>
	{/if}

	<main class="flex-1">
		{@render children()}
	</main>

	{#if data.customFooterTree}
		<footer class="border-t border-border bg-background">
			{#each data.customFooterTree as footerNode (footerNode.id)}
				<BuilderNodeRenderer node={footerNode} editable={false} />
			{/each}
		</footer>
	{:else}
		<footer class="border-t border-border bg-background">
			<div
				class="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6"
			>
				<p>{siteName}, Universal Web Foundation</p>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
					{#each data.footerNav as item (item.id)}
						<a
							href={item.href}
							class="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline sm:min-h-0"
						>
							{item.label}
						</a>
					{/each}
					<a
						href="/admin"
						class="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline sm:min-h-0"
					>
						Admin
					</a>
				</div>
			</div>
		</footer>
	{/if}
</div>
