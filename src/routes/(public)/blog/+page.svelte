<script lang="ts">
	import { page } from '$app/state';
	import { Search } from 'lucide-svelte';
	import AdSlot from '#lib/components/shared/ad-slot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let siteName = $derived(page.data.settings?.siteName ?? 'KarsaBuilder');

	let searchQuery = $state('');
	let selectedTaxonomy = $state('');
	let selectedTerm = $state('');

	$effect(() => {
		selectedTaxonomy = data.activeTaxonomy ?? '';
		selectedTerm = data.activeTerm ?? '';
	});

	let usedTermsByTaxonomy = $derived.by(() => {
		const usedIds = new Set<string>();
		for (const post of data.posts) {
			for (const term of post.terms ?? []) {
				usedIds.add(term.id);
			}
		}
		return data.taxonomies
			.map((tax) => ({
				taxonomy: tax,
				terms: data.terms.filter((t) => t.taxonomySlug === tax.slug && usedIds.has(t.id))
			}))
			.filter((group) => group.terms.length > 0);
	});

	let filteredPosts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.posts.filter((post) => {
			if (selectedTerm) {
				const matchesTerm = (post.terms ?? []).some(
					(t) =>
						t.slug === selectedTerm &&
						(!selectedTaxonomy || t.taxonomySlug === selectedTaxonomy)
				);
				if (!matchesTerm) return false;
			}
			if (!q) return true;
			return (
				post.title.toLowerCase().includes(q) ||
				post.excerpt.toLowerCase().includes(q) ||
				post.authorName.toLowerCase().includes(q)
			);
		});
	});

	let leadPost = $derived(
		!searchQuery.trim() && !selectedTerm ? filteredPosts[0] : undefined
	);
	let restPosts = $derived(
		!searchQuery.trim() && !selectedTerm ? filteredPosts.slice(1) : filteredPosts
	);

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
</script>

<svelte:head>
	<title>Blog — {siteName}</title>
</svelte:head>

<section class="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
	<header
		class="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between"
	>
		<div class="max-w-xl space-y-2">
			<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Blog</h1>
			<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">
				Artikel, catatan rilis, dan pembaruan terbaru dari {siteName}.
			</p>
		</div>

		{#if data.posts.length > 0}
			<div class="relative w-full sm:w-64">
				<Search
					class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					aria-label="Cari artikel blog"
					placeholder="Cari artikel..."
					class="h-9 pl-8 text-xs"
					bind:value={searchQuery}
				/>
			</div>
		{/if}
	</header>

	{#if usedTermsByTaxonomy.length > 0}
		<div class="mt-6 flex flex-wrap items-center gap-2 border-b border-border pb-5">
			<button
				type="button"
				onclick={() => {
					selectedTaxonomy = '';
					selectedTerm = '';
				}}
				class={`rounded-full border px-3 py-1 text-xs transition-colors ${
					!selectedTerm
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-border bg-card text-muted-foreground hover:text-foreground'
				}`}
			>
				Semua
			</button>
			{#each usedTermsByTaxonomy as group (group.taxonomy.id)}
				{#each group.terms as term (term.id)}
					{@const active = selectedTerm === term.slug && selectedTaxonomy === group.taxonomy.slug}
					<button
						type="button"
						onclick={() => {
							if (active) {
								selectedTaxonomy = '';
								selectedTerm = '';
							} else {
								selectedTaxonomy = group.taxonomy.slug;
								selectedTerm = term.slug;
							}
						}}
						class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
							active
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-muted-foreground hover:text-foreground'
						}`}
					>
						{#if term.color}
							<span
								class="inline-block size-2 rounded-full"
								style={`background-color: ${term.color}`}
							></span>
						{/if}
						<span>{term.name}</span>
					</button>
				{/each}
			{/each}
		</div>
	{/if}

	{#if data.posts.length === 0}
		<div class="py-16 text-center">
			<p class="text-sm font-medium text-foreground">Belum ada artikel yang dipublikasikan</p>
			<p class="mt-1 text-xs text-muted-foreground">
				Artikel terbaru akan tampil di sini setelah diterbitkan.
			</p>
		</div>
	{:else if filteredPosts.length === 0}
		<div class="flex flex-col items-center gap-3 py-16 text-center">
			<p class="text-sm font-medium text-foreground">Tidak ada artikel yang cocok</p>
			<p class="text-xs text-muted-foreground">
				Coba gunakan kata kunci lain untuk pencarian Anda.
			</p>
			<Button type="button" variant="outline" size="sm" onclick={() => (searchQuery = '')}>
				Reset Pencarian
			</Button>
		</div>
	{:else}
		{#if leadPost}
			<article class="border-b border-border py-10">
				<div
					class={leadPost.coverImageUrl
						? 'grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8'
						: 'max-w-2xl'}
				>
					{#if leadPost.coverImageUrl}
						<a
							href={`/blog/${leadPost.slug}`}
							class="group block aspect-video overflow-hidden rounded-lg border border-border bg-muted"
						>
							<img
								src={leadPost.coverImageUrl}
								alt={leadPost.title}
								fetchpriority="high"
								class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
							/>
						</a>
					{/if}

					<div class="space-y-3">
						<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
							<span class="font-medium text-foreground">{leadPost.authorName}</span>
							{#if leadPost.publishedAt}
								<span aria-hidden="true">·</span>
								<time datetime={leadPost.publishedAt} class="tabular-nums">
									{formatDate(leadPost.publishedAt)}
								</time>
							{/if}
							<span aria-hidden="true">·</span>
							<span class="tabular-nums">{leadPost.readingTimeMinutes} menit baca</span>
						</div>

						<h2 class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
							<a href={`/blog/${leadPost.slug}`} class="underline-offset-4 hover:underline">
								{leadPost.title}
							</a>
						</h2>

						{#if leadPost.excerpt}
							<p class="line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
								{leadPost.excerpt}
							</p>
						{/if}

						{#if leadPost.terms && leadPost.terms.length > 0}
							<div class="flex flex-wrap gap-1.5 pt-1">
								{#each leadPost.terms as term (term.id)}
									<button
										type="button"
										onclick={() => {
											selectedTaxonomy = term.taxonomySlug;
											selectedTerm = term.slug;
										}}
										class="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground hover:border-foreground/40 hover:text-foreground"
									>
										{#if term.color}
											<span
												class="inline-block size-1.5 rounded-full"
												style={`background-color: ${term.color}`}
											></span>
										{/if}
										<span>{term.name}</span>
									</button>
								{/each}
							</div>
						{/if}
					</div>
				</div>
			</article>
		{/if}

		<AdSlot
			clientId={page.data.analytics?.googleAdsenseClientId}
			slotId={page.data.analytics?.adSlotBlogList}
			preview={page.data.analytics?.adPreviewEnabled}
			label="Iklan Daftar Blog (Bawah Artikel Utama)"
			class="my-6"
		/>

		{#if restPosts.length > 0}
			<div class="divide-y divide-border">
				{#each restPosts as post (post.id)}
					<article class="py-8 first:pt-8 last:pb-0">
						<div class="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
							<div class="min-w-0 flex-1 space-y-2">
								<div
									class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"
								>
									<span class="font-medium text-foreground/90">{post.authorName}</span>
									{#if post.publishedAt}
										<span aria-hidden="true">·</span>
										<time datetime={post.publishedAt} class="tabular-nums">
											{formatDate(post.publishedAt)}
										</time>
									{/if}
									<span aria-hidden="true">·</span>
									<span class="tabular-nums">{post.readingTimeMinutes} menit baca</span>
								</div>

								<h2 class="text-lg font-semibold tracking-tight text-balance sm:text-xl">
									<a href={`/blog/${post.slug}`} class="underline-offset-4 hover:underline">
										{post.title}
									</a>
								</h2>

								{#if post.excerpt}
									<p class="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
										{post.excerpt}
									</p>
								{/if}

								{#if post.terms && post.terms.length > 0}
									<div class="flex flex-wrap gap-1.5 pt-1">
										{#each post.terms as term (term.id)}
											<button
												type="button"
												onclick={() => {
													selectedTaxonomy = term.taxonomySlug;
													selectedTerm = term.slug;
												}}
												class="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground hover:border-foreground/40 hover:text-foreground"
											>
												{#if term.color}
													<span
														class="inline-block size-1.5 rounded-full"
														style={`background-color: ${term.color}`}
													></span>
												{/if}
												<span>{term.name}</span>
											</button>
										{/each}
									</div>
								{/if}
							</div>

							{#if post.coverImageUrl}
								<a
									href={`/blog/${post.slug}`}
									class="group block aspect-video w-full shrink-0 overflow-hidden rounded-md border border-border bg-muted sm:w-44"
								>
									<img
										src={post.coverImageUrl}
										alt={post.title}
										loading="lazy"
										class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
									/>
								</a>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{/if}
	{/if}
</section>
