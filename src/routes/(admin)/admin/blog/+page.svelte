<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, FileText, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'published' | 'draft'>('all');
	let confirmingDeleteId = $state<string | null>(null);
	let deletingId = $state<string | null>(null);

	let counts = $derived.by(() => {
		let published = 0;
		let draft = 0;
		for (const post of data.posts) {
			if (post.status === 'published') published += 1;
			else draft += 1;
		}
		return { all: data.posts.length, published, draft };
	});

	let filteredPosts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.posts.filter((post) => {
			if (statusFilter !== 'all' && post.status !== statusFilter) return false;
			if (!q) return true;
			return (
				post.title.toLowerCase().includes(q) ||
				post.slug.toLowerCase().includes(q) ||
				post.excerpt.toLowerCase().includes(q)
			);
		});
	});

	function formatDate(iso: string | null): string {
		if (!iso) return 'Belum terbit';
		try {
			return new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' });
		} catch {
			return iso;
		}
	}

	const filterTabs: Array<{ key: 'all' | 'published' | 'draft'; label: string }> = [
		{ key: 'all', label: 'Semua' },
		{ key: 'published', label: 'Published' },
		{ key: 'draft', label: 'Draft' }
	];
</script>

<svelte:head>
	<title>Blog — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-wrap items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight">Blog</h1>
			<p class="text-sm text-muted-foreground">
				Kelola artikel publik untuk rute <code class="text-foreground">/blog</code>.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button href="/admin/blog/taxonomies" variant="outline">
				<Tag class="size-4" aria-hidden="true" />
				<span>Taksonomi</span>
			</Button>
			<Button href="/admin/blog/new">
				<Plus class="size-4" aria-hidden="true" />
				<span>Buat Postingan</span>
			</Button>
		</div>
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

	<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div
			role="tablist"
			aria-label="Filter status artikel"
			class="inline-flex w-fit items-center rounded-lg border border-border bg-muted/40 p-0.5"
		>
			{#each filterTabs as tab (tab.key)}
				{@const active = statusFilter === tab.key}
				<button
					type="button"
					role="tab"
					aria-selected={active}
					onclick={() => (statusFilter = tab.key)}
					class={cn(
						'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
						active
							? 'bg-background text-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					<span>{tab.label}</span>
					<span class="text-[11px] text-muted-foreground tabular-nums">
						{counts[tab.key]}
					</span>
				</button>
			{/each}
		</div>

		<div class="relative w-full sm:max-w-xs">
			<Search
				class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				type="search"
				aria-label="Cari artikel"
				placeholder="Cari judul atau slug..."
				class="h-8 pl-8 text-xs"
				bind:value={searchQuery}
			/>
		</div>
	</div>

	<section
		aria-label="Daftar Artikel"
		class="overflow-hidden rounded-lg border border-border bg-card"
	>
		{#if data.posts.length === 0}
			<div class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
				<div
					class="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground"
				>
					<FileText class="size-5" aria-hidden="true" />
				</div>
				<div class="space-y-1">
					<p class="text-sm font-medium text-foreground">Belum ada artikel blog</p>
					<p class="text-xs text-muted-foreground">
						Tulis artikel pertama untuk ditampilkan di halaman publik blog.
					</p>
				</div>
				<Button size="sm" href="/admin/blog/new">Buat Postingan Pertama</Button>
			</div>
		{:else if filteredPosts.length === 0}
			<div class="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
				<p class="text-sm font-medium text-foreground">Tidak ada artikel yang cocok</p>
				<p class="text-xs text-muted-foreground">Coba ubah kata kunci atau filter status.</p>
				<Button
					variant="outline"
					size="sm"
					onclick={() => {
						searchQuery = '';
						statusFilter = 'all';
					}}
				>
					Reset Filter
				</Button>
			</div>
		{:else}
			<ul class="divide-y divide-border">
				{#each filteredPosts as post (post.id)}
					{@const isConfirming = confirmingDeleteId === post.id}
					{@const isDeleting = deletingId === post.id}
					<li
						class="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="flex min-w-0 items-start gap-3">
							{#if post.coverImageUrl}
								<img
									src={post.coverImageUrl}
									alt=""
									class="hidden aspect-video w-16 shrink-0 rounded border border-border bg-muted object-cover sm:block"
								/>
							{/if}

							<div class="min-w-0 space-y-1">
								<div class="flex flex-wrap items-center gap-2">
									<a
										href={`/admin/blog/new?edit=${post.id}`}
										class="truncate text-sm font-medium text-foreground hover:underline"
									>
										{post.title}
									</a>
									<Badge variant={post.status === 'published' ? 'default' : 'outline'}>
										{post.status === 'published' ? 'Published' : 'Draft'}
									</Badge>
								</div>
								<div
									class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground"
								>
									<span>{post.authorName}</span>
									<span aria-hidden="true">·</span>
									<span class="truncate font-mono text-[11px]">/blog/{post.slug}</span>
									<span aria-hidden="true">·</span>
									<time class="tabular-nums">{formatDate(post.publishedAt)}</time>
									<span aria-hidden="true">·</span>
									<span class="tabular-nums">{post.readingTimeMinutes} menit baca</span>
								</div>
								{#if post.excerpt}
									<p class="line-clamp-1 text-xs text-muted-foreground">{post.excerpt}</p>
								{/if}
								{#if post.terms && post.terms.length > 0}
									<div class="flex flex-wrap gap-1 pt-0.5">
										{#each post.terms as term (term.id)}
											<Badge variant="outline" class="text-[10px]">
												{#if term.color}
													<span
														class="mr-1 inline-block size-1.5 rounded-full"
														style={`background-color: ${term.color}`}
													></span>
												{/if}
												{term.name}
											</Badge>
										{/each}
									</div>
								{/if}
							</div>
						</div>

						<div class="flex shrink-0 items-center justify-end gap-1">
							{#if isConfirming}
								<form
									method="POST"
									action="?/delete"
									use:enhance={() => {
										deletingId = post.id;
										return async ({ update }) => {
											await update();
											deletingId = null;
											confirmingDeleteId = null;
										};
									}}
									class="flex items-center gap-1.5"
								>
									<input type="hidden" name="id" value={post.id} />
									<Button type="submit" variant="destructive" size="sm" disabled={isDeleting}>
										{isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										disabled={isDeleting}
										onclick={() => (confirmingDeleteId = null)}
									>
										Batal
									</Button>
								</form>
							{:else}
								{#if post.status === 'published'}
									<Button
										variant="ghost"
										size="icon-sm"
										href={`/blog/${post.slug}`}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`Buka /blog/${post.slug}`}
										title="Lihat di halaman publik (tab baru)"
									>
										<ExternalLink class="size-3.5" aria-hidden="true" />
									</Button>
								{/if}
								<Button
									variant="ghost"
									size="icon-sm"
									href={`/admin/blog/new?edit=${post.id}`}
									aria-label={`Edit ${post.title}`}
									title="Edit artikel"
								>
									<Pencil class="size-3.5" aria-hidden="true" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={`Hapus ${post.title}`}
									title="Hapus artikel"
									onclick={() => (confirmingDeleteId = post.id)}
								>
									<Trash2
										class="size-3.5 text-muted-foreground hover:text-destructive"
										aria-hidden="true"
									/>
								</Button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
