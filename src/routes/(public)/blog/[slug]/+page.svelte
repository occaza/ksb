<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { ArrowLeft, Check, ChevronDown, ChevronRight, Link2 } from 'lucide-svelte';
	import BlogComments from '#lib/components/blog/BlogComments.svelte';
	import AdSlot from '#lib/components/shared/ad-slot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');

	let copied = $state(false);
	let coverFailed = $state(false);
	let readProgress = $state(0);
	let activeHeadingId = $state('');
	let articleEl: HTMLElement | undefined = $state();

	let showToc = $derived(data.headings.length >= 2);
	let adsenseClientId = $derived(page.data.analytics?.googleAdsenseClientId ?? '');
	let adPreview = $derived(Boolean(page.data.analytics?.adPreviewEnabled));
	let hasSidebarAd = $derived(
		Boolean((adsenseClientId && page.data.analytics?.adSlotPostSidebar) || adPreview)
	);
	let showSidebar = $derived(showToc || hasSidebarAd);

	function formatDate(iso: string | null): string {
		if (!iso) return '';
		try {
			return new Date(iso).toLocaleDateString('id-ID', {
				dateStyle: 'long'
			});
		} catch {
			return iso;
		}
	}

	function formatAuthorDisplay(raw: string): string {
		const trimmed = raw.trim();
		if (!trimmed) return 'Admin';
		if (trimmed.includes('@')) {
			return trimmed.split('@')[0];
		}
		return trimmed;
	}

	function getInitial(name: string): string {
		const display = formatAuthorDisplay(name);
		return display.charAt(0).toUpperCase() || 'A';
	}

	async function shareOrCopyLink() {
		const url = window.location.href;
		if (typeof navigator.share === 'function') {
			try {
				await navigator.share({ title: data.post.title, url });
				return;
			} catch {
				// Fall back to clipboard copy if user cancels or share fails
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => {
				copied = false;
			}, 1800);
		} catch {
			// Ignore clipboard permission errors
		}
	}

	function handleScroll() {
		if (!articleEl) return;
		const rect = articleEl.getBoundingClientRect();
		const total = articleEl.offsetHeight - window.innerHeight;
		if (total <= 0) {
			readProgress = 100;
			return;
		}
		const passed = Math.max(0, -rect.top);
		readProgress = Math.min(100, Math.round((passed / total) * 100));
	}

	onMount(() => {
		if (!showToc || !articleEl) return;

		activeHeadingId = data.headings[0]?.id ?? '';
		const headingEls = data.headings
			.map((h) => document.getElementById(h.id))
			.filter((el): el is HTMLElement => el !== null);

		if (headingEls.length === 0) return;

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						activeHeadingId = entry.target.id;
						break;
					}
				}
			},
			{ rootMargin: '-15% 0px -70% 0px' }
		);

		for (const el of headingEls) {
			observer.observe(el);
		}

		return () => observer.disconnect();
	});
</script>

<svelte:window onscroll={handleScroll} />

<svelte:head>
	<title>{data.post.title} — Blog {siteName}</title>
	<meta property="og:type" content="article" />
	<meta property="og:title" content={data.post.title} />
	{#if data.post.excerpt}
		<meta name="description" content={data.post.excerpt} />
		<meta property="og:description" content={data.post.excerpt} />
	{/if}
	{#if data.post.coverImageUrl}
		<meta property="og:image" content={data.post.coverImageUrl} />
		<meta name="twitter:image" content={data.post.coverImageUrl} />
	{/if}
	{#if page.data.seoSettings?.enableJsonLd ?? true}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<script type="application/ld+json">${JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Article',
			headline: data.post.title,
			description: data.post.excerpt || undefined,
			image: data.post.coverImageUrl || undefined,
			datePublished: data.post.publishedAt || undefined,
			dateModified: data.post.updatedAt || undefined,
			author: { '@type': 'Person', name: data.post.authorName }
		})}<\/script>`}
	{/if}
</svelte:head>

<div
	aria-hidden="true"
	class="pointer-events-none fixed top-0 left-0 z-30 h-0.5 bg-primary transition-[width] duration-75"
	style={`width: ${readProgress}%`}
></div>

<article
	bind:this={articleEl}
	class={cn('mx-auto px-5 py-8 sm:px-6 sm:py-14', showSidebar ? 'max-w-247' : 'max-w-180')}
>
	<div class="max-w-180">
		<nav aria-label="Breadcrumb" class="flex items-center gap-1.5 text-xs text-muted-foreground">
			<a href="/" class="shrink-0 transition-colors hover:text-foreground">Beranda</a>
			<ChevronRight class="size-3 shrink-0" aria-hidden="true" />
			<a href="/blog" class="shrink-0 transition-colors hover:text-foreground">Blog</a>
			<ChevronRight class="size-3 shrink-0" aria-hidden="true" />
			<span class="truncate text-foreground/80" aria-current="page">{data.post.title}</span>
		</nav>

		<header class="mt-6 space-y-4">
			<div class="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
				{#if data.post.publishedAt}
					<time datetime={data.post.publishedAt} class="tabular-nums">
						{formatDate(data.post.publishedAt)}
					</time>
					<span aria-hidden="true">·</span>
				{/if}
				<span class="tabular-nums">{data.post.readingTimeMinutes} menit baca</span>
			</div>

			<h1
				class="text-3xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-[2.5rem]"
			>
				{data.post.title}
			</h1>

			{#if data.post.excerpt}
				<p class="text-base leading-relaxed text-muted-foreground sm:text-lg">
					{data.post.excerpt}
				</p>
			{/if}

			{#if data.post.terms && data.post.terms.length > 0}
				<div class="flex flex-wrap gap-1.5">
					{#each data.post.terms as term (term.id)}
						<a
							href={`/blog?taxonomy=${encodeURIComponent(term.taxonomySlug)}&term=${encodeURIComponent(term.slug)}`}
							class="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
						>
							{#if term.color}
								<span
									class="inline-block size-2 rounded-full"
									style={`background-color: ${term.color}`}
								></span>
							{/if}
							<span>{term.name}</span>
						</a>
					{/each}
				</div>
			{/if}

			<div class="flex flex-wrap items-center justify-between gap-4 pt-2">
				<div class="flex items-center gap-2.5">
					<span
						aria-hidden="true"
						class="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
					>
						{getInitial(data.post.authorName)}
					</span>
					<span class="text-sm font-medium text-foreground">
						{formatAuthorDisplay(data.post.authorName)}
					</span>
				</div>

				<Button
					type="button"
					variant="outline"
					size="sm"
					class="h-8 gap-1.5 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
					onclick={shareOrCopyLink}
				>
					{#if copied}
						<Check class="size-3.5" aria-hidden="true" />
						<span>Tautan tersalin</span>
					{:else}
						<Link2 class="size-3.5" aria-hidden="true" />
						<span>Bagikan</span>
					{/if}
				</Button>
			</div>
		</header>

		{#if data.post.coverImageUrl && !coverFailed}
			<figure
				class="mt-8 aspect-video w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border/60"
			>
				<img
					src={data.post.coverImageUrl}
					alt={data.post.title}
					fetchpriority="high"
					onerror={() => (coverFailed = true)}
					class="h-full w-full object-cover"
				/>
			</figure>
		{/if}
	</div>

	<div
		class={cn(
			'mt-10',
			showSidebar
				? 'grid gap-12 lg:grid-cols-[minmax(0,720px)_220px] lg:items-start lg:justify-between'
				: 'max-w-180'
		)}
	>
		<div class="min-w-0">
			{#if showToc}
				<details class="mb-8 rounded-lg border border-border bg-card lg:hidden">
					<summary
						class="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold tracking-wide text-foreground"
					>
						<span>Daftar Isi</span>
						<ChevronDown class="size-4 text-muted-foreground" aria-hidden="true" />
					</summary>
					<nav aria-label="Daftar isi artikel" class="border-t border-border px-4 py-3">
						<ul class="space-y-2 text-xs">
							{#each data.headings as heading (heading.id)}
								<li class={heading.level === 3 ? 'pl-3' : ''}>
									<a
										href={`#${heading.id}`}
										class="block py-0.5 text-muted-foreground transition-colors hover:text-foreground"
									>
										{heading.text}
									</a>
								</li>
							{/each}
						</ul>
					</nav>
				</details>
			{/if}

			<AdSlot
				clientId={adsenseClientId}
				slotId={page.data.analytics?.adSlotPostTop}
				preview={adPreview}
				label="Iklan Atas Konten"
				class="mb-8 max-w-170"
			/>

			<div class="kb-prose max-w-170 text-[17px] leading-[1.75] text-foreground/90">
				<!-- Safe: sanitized via sanitizeBlogHtml on save and load, with deterministic heading IDs -->
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html data.post.content}
			</div>

			<footer class="mt-14 max-w-170 space-y-10 border-t border-border pt-8">
				<div class="flex flex-wrap items-center justify-between gap-4">
					<div class="flex items-center gap-2.5 text-xs text-muted-foreground">
						<span
							aria-hidden="true"
							class="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-foreground"
						>
							{getInitial(data.post.authorName)}
						</span>
						<span>
							Ditulis oleh
							<strong class="font-medium text-foreground">
								{formatAuthorDisplay(data.post.authorName)}
							</strong>
						</span>
					</div>

					<div class="flex items-center gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							class="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
							onclick={shareOrCopyLink}
						>
							{#if copied}
								<Check class="size-3.5" aria-hidden="true" />
								<span>Tersalin</span>
							{:else}
								<Link2 class="size-3.5" aria-hidden="true" />
								<span>Bagikan</span>
							{/if}
						</Button>

						<Button variant="outline" size="sm" href="/blog" class="text-xs">
							<ArrowLeft class="size-3.5" aria-hidden="true" />
							<span>Semua Artikel</span>
						</Button>
					</div>
				</div>

				<AdSlot
					clientId={adsenseClientId}
					slotId={page.data.analytics?.adSlotPostBottom}
					preview={adPreview}
					label="Iklan Akhir Artikel"
				/>

				{#if data.relatedPosts.length > 0}
					<section aria-label="Artikel Lainnya" class="space-y-4 border-t border-border pt-8">
						<h2 class="text-sm font-semibold tracking-tight text-foreground">Artikel Lainnya</h2>
						<div class="grid gap-6 sm:grid-cols-2">
							{#each data.relatedPosts as rel (rel.id)}
								<a
									href={`/blog/${rel.slug}`}
									class="group block space-y-1.5 rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/30"
								>
									<div
										class="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums"
									>
										{#if rel.publishedAt}
											<time datetime={rel.publishedAt}>{formatDate(rel.publishedAt)}</time>
											<span aria-hidden="true">·</span>
										{/if}
										<span>{rel.readingTimeMinutes} menit baca</span>
									</div>
									<h3
										class="text-sm font-semibold tracking-tight text-foreground group-hover:underline"
									>
										{rel.title}
									</h3>
									{#if rel.excerpt}
										<p class="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
											{rel.excerpt}
										</p>
									{/if}
								</a>
							{/each}
						</div>
					</section>
				{/if}

				<BlogComments
					postId={data.post.id}
					postSlug={data.post.slug}
					settings={data.commentSettings}
					turnstileSiteKey={data.turnstileSiteKey}
					comments={data.comments}
					formState={form}
				/>
			</footer>
		</div>

		{#if showSidebar}
			<aside
				aria-label="Navigasi dan info tambahan"
				class="hidden space-y-6 lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
			>
				{#if showToc}
					<div>
						<p class="text-xs font-semibold tracking-tight text-foreground">Daftar Isi</p>
						<nav aria-label="Navigasi bagian artikel" class="mt-3 border-l border-border">
							<ul class="space-y-1.5 text-xs">
								{#each data.headings as heading (heading.id)}
									{@const active = activeHeadingId === heading.id}
									<li>
										<a
											href={`#${heading.id}`}
											class={cn(
												'-ml-px block border-l-2 py-1 transition-colors',
												heading.level === 3 ? 'pl-5' : 'pl-3',
												active
													? 'border-foreground font-medium text-foreground'
													: 'border-transparent text-muted-foreground hover:text-foreground'
											)}
										>
											{heading.text}
										</a>
									</li>
								{/each}
							</ul>
						</nav>
					</div>
				{/if}

				<AdSlot
					clientId={adsenseClientId}
					slotId={page.data.analytics?.adSlotPostSidebar}
					preview={adPreview}
					label="Iklan Sidebar"
					variant="sidebar"
				/>
			</aside>
		{/if}
	</div>
</article>
