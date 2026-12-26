<script lang="ts">
	import { page } from '$app/state';
	import { buildTreeResponsiveCss, extractFirstLcpImageUrl } from '#lib/builder/styles.js';
	import BuilderNodeRenderer from '#lib/components/builder/BuilderNodeRenderer.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');
	let siteTagline = $derived(
		page.data.settings?.siteTagline ?? 'Fondasi web modular untuk proyek independen.'
	);
	let responsiveCss = $derived(
		data.builderTree?.length ? buildTreeResponsiveCss(data.builderTree) : ''
	);
	let lcpImageUrl = $derived(
		data.builderTree?.length ? extractFirstLcpImageUrl(data.builderTree) : null
	);

	function formatShortDate(iso: string | null): string {
		if (!iso) return '-';
		try {
			return new Intl.DateTimeFormat('id-ID', {
				day: '2-digit',
				month: 'short',
				year: 'numeric'
			}).format(new Date(iso));
		} catch {
			return '-';
		}
	}
</script>

<svelte:head>
	<title>{siteName} | {siteTagline}</title>
	{#if lcpImageUrl}
		<link rel="preload" as="image" href={lcpImageUrl} fetchpriority="high" />
	{/if}
	{#if responsiveCss}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>${responsiveCss}</style>`}
	{/if}
</svelte:head>

{#if data.homepageMode === 'static_page' && data.staticPage?.editorMode === 'builder'}
	<div class="w-full">
		{#each data.builderTree as node (node.id)}
			<BuilderNodeRenderer {node} />
		{/each}
	</div>
{:else if data.homepageMode === 'sections' && data.builderTree.length > 0}
	<div class="w-full">
		{#each data.builderTree as node (node.id)}
			<BuilderNodeRenderer {node} />
		{/each}
	</div>
{:else}
<div
	class="mx-auto px-4 py-10 sm:px-6 sm:py-14"
	style:max-width="var(--kb-container-max, 72rem)"
>
	{#if data.homepageMode === 'static_page'}
		{#if data.staticPage}
			<article class="mx-auto max-w-3xl space-y-6">
					<header class="border-b border-border pb-6">
						<h1
							class="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
						>
							{data.staticPage.title}
						</h1>
						{#if data.staticPage.seoDescription}
							<p class="mt-3 text-base leading-relaxed text-muted-foreground">
								{data.staticPage.seoDescription}
							</p>
						{/if}
					</header>
					<div class="kb-prose text-foreground">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						{@html data.staticPage.content}
					</div>
				</article>
		{:else}
			<section class="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
				Halaman statis untuk halaman depan belum tersedia atau masih berstatus draft. Periksa
				pengaturan di
				<a href="/admin/builder" class="font-medium text-foreground underline underline-offset-4">
					Page Builder
				</a>.
			</section>
		{/if}
	{:else if data.homepageMode === 'blog_feed'}
		<section class="space-y-8">
			<div class="border-b border-border pb-6">
				<h1 class="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
					{siteName}
				</h1>
				<p class="mt-2 max-w-[65ch] text-base leading-relaxed text-muted-foreground">
					{siteTagline}
				</p>
			</div>

			{#if !data.blogEnabled}
				<p class="text-sm text-muted-foreground">
					Modul Blog sedang dinonaktifkan. Aktifkan modul Blog atau ubah mode halaman depan di
					Admin.
				</p>
			{:else if data.recentPosts.length === 0}
				<div class="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
					Belum ada artikel yang dipublikasikan.
				</div>
			{:else}
				<ul class="divide-y divide-border">
					{#each data.recentPosts as post (post.id)}
						<li class="py-5">
							<a href="/blog/{post.slug}" class="group block space-y-2">
								<div class="flex items-baseline justify-between gap-4">
									<h2
										class="text-lg font-semibold text-foreground transition-colors group-hover:text-primary"
									>
										{post.title}
									</h2>
									<time
										datetime={post.publishedAt ?? undefined}
										class="shrink-0 text-xs text-muted-foreground tabular-nums"
									>
										{formatShortDate(post.publishedAt)}
									</time>
								</div>
								{#if post.excerpt}
									<p class="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
										{post.excerpt}
									</p>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{:else}
		<section class="rounded-lg border border-border bg-card p-8 text-center">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">{siteName}</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				Halaman depan belum memiliki elemen. Mulai susun tata letak, container, dan widget di
				<a href="/admin/builder" class="font-medium text-foreground underline underline-offset-4">
					Visual Page Builder
				</a>.
			</p>
		</section>
	{/if}
</div>
{/if}
