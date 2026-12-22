<script lang="ts">
	import { page } from '$app/state';
	import { buildTreeResponsiveCss } from '#lib/builder/styles.js';
	import BuilderNodeRenderer from '#lib/components/builder/BuilderNodeRenderer.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');
	let responsiveCss = $derived(
		data.pageRecord.editorMode === 'builder' && data.builderTree?.length
			? buildTreeResponsiveCss(data.builderTree)
			: ''
	);
</script>

<svelte:head>
	<title>{data.pageRecord.title} | {siteName}</title>
	<meta property="og:type" content="website" />
	<meta property="og:title" content={`${data.pageRecord.title} | ${siteName}`} />
	{#if data.pageRecord.seoDescription}
		<meta name="description" content={data.pageRecord.seoDescription} />
		<meta property="og:description" content={data.pageRecord.seoDescription} />
	{/if}
	{#if responsiveCss}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>${responsiveCss}</style>`}
	{/if}
</svelte:head>

{#if data.pageRecord.editorMode === 'builder'}
	{#if data.builderTree.length === 0}
		<div
			class="mx-auto px-4 py-10 sm:px-6 sm:py-14"
			style:max-width="var(--kb-container-max, 72rem)"
		>
			<section class="rounded-lg border border-border bg-card p-8 text-center">
				<h1 class="text-2xl font-semibold tracking-tight text-foreground">
					{data.pageRecord.title}
				</h1>
				<p class="mt-2 text-sm text-muted-foreground">
					Halaman ini memakai Visual Page Builder dan belum memiliki elemen.
				</p>
			</section>
		</div>
	{:else}
		<div class="w-full">
			{#each data.builderTree as node (node.id)}
				<BuilderNodeRenderer {node} />
			{/each}
		</div>
	{/if}
{:else}
	<article class="mx-auto max-w-3xl px-4 py-16 sm:px-6">
		<h1 class="text-3xl font-semibold tracking-tight text-balance">
			{data.pageRecord.title}
		</h1>
		<div class="kb-prose mt-6 text-foreground">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html data.pageRecord.content}
		</div>
		<div class="mt-10 border-t border-border pt-6">
			<Button variant="outline" size="sm" href="/">Kembali ke Beranda</Button>
		</div>
	</article>
{/if}
