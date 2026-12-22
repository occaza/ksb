<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { ArrowLeft, FolderTree, Pencil, Plus, Tag, Trash2 } from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { TaxonomyRecord, TermRecord } from '#lib/schemas/taxonomy.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let selectedTaxonomySlug = $state('category');

	$effect(() => {
		const taxParam = page.url.searchParams.get('tax');
		if (taxParam && data.taxonomies.some((t) => t.slug === taxParam)) {
			selectedTaxonomySlug = taxParam;
		}
	});
	let showTaxonomyForm = $state(false);
	let editingTaxonomyId = $state<string | null>(null);
	let taxName = $state('');
	let taxSlug = $state('');
	let taxSlugTouched = $state(false);
	let taxDescription = $state('');
	let taxHierarchical = $state(false);
	let taxObjectTypes = $state<string[]>(['post']);
	let taxEditingSystem = $state(false);

	let editingTermId = $state<string | null>(null);
	let termName = $state('');
	let termSlug = $state('');
	let termSlugTouched = $state(false);
	let termDescription = $state('');
	let termParentId = $state('');
	let termColor = $state('');

	let activeTaxonomy = $derived(
		data.taxonomies.find((t) => t.slug === selectedTaxonomySlug) ?? data.taxonomies[0] ?? null
	);

	let activeTerms = $derived(
		activeTaxonomy ? data.terms.filter((t) => t.taxonomySlug === activeTaxonomy.slug) : []
	);

	let termCountByTaxonomy = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const term of data.terms) {
			counts[term.taxonomySlug] = (counts[term.taxonomySlug] ?? 0) + 1;
		}
		return counts;
	});

	function slugify(value: string, separator: '-' | '_' = '-'): string {
		return value
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s_-]/g, '')
			.replace(/[\s_-]+/g, separator)
			.replace(/^[-_]|[-_]$/g, '');
	}

	function startNewTaxonomy() {
		editingTaxonomyId = null;
		taxName = '';
		taxSlug = '';
		taxSlugTouched = false;
		taxDescription = '';
		taxHierarchical = false;
		taxObjectTypes = ['post'];
		taxEditingSystem = false;
		showTaxonomyForm = true;
	}

	function startEditTaxonomy(tax: TaxonomyRecord) {
		editingTaxonomyId = tax.id;
		taxName = tax.name;
		taxSlug = tax.slug;
		taxSlugTouched = true;
		taxDescription = tax.description;
		taxHierarchical = tax.hierarchical;
		taxObjectTypes = [...tax.objectTypes];
		taxEditingSystem = tax.isSystem;
		showTaxonomyForm = true;
	}

	function toggleObjectType(type: string) {
		if (taxObjectTypes.includes(type)) {
			if (taxObjectTypes.length > 1) {
				taxObjectTypes = taxObjectTypes.filter((item) => item !== type);
			}
		} else {
			taxObjectTypes = [...taxObjectTypes, type];
		}
	}

	function resetTermForm() {
		editingTermId = null;
		termName = '';
		termSlug = '';
		termSlugTouched = false;
		termDescription = '';
		termParentId = '';
		termColor = '';
	}

	function startEditTerm(term: TermRecord) {
		editingTermId = term.id;
		termName = term.name;
		termSlug = term.slug;
		termSlugTouched = true;
		termDescription = term.description;
		termParentId = term.parentId ?? '';
		termColor = term.color;
	}

	function getParentName(parentId: string | null): string {
		if (!parentId) return '';
		return activeTerms.find((t) => t.id === parentId)?.name ?? '';
	}
</script>

<svelte:head>
	<title>Taksonomi & Kategori — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-wrap items-center justify-between gap-4">
		<div class="space-y-1">
			<div class="flex items-center gap-2">
				<Button href="/admin/blog" variant="ghost" size="sm" class="h-8 px-2 text-xs">
					<ArrowLeft class="size-3.5" />
					<span>Blog</span>
				</Button>
			</div>
			<h1 class="text-2xl font-semibold tracking-tight">Taksonomi Modular</h1>
			<p class="text-sm text-muted-foreground">
				Kelola Kategori, Tag, serta taksonomi kustom untuk mengelompokkan artikel dan halaman.
			</p>
		</div>
		<Button type="button" onclick={startNewTaxonomy}>
			<Plus class="size-4" />
			<span>Tambah Taksonomi Kustom</span>
		</Button>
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

	{#if showTaxonomyForm}
		<section class="rounded-lg border border-border bg-card p-4">
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-sm font-semibold">
					{editingTaxonomyId ? 'Edit Taksonomi' : 'Buat Taksonomi Kustom Baru'}
				</h2>
				<Button type="button" variant="ghost" size="sm" onclick={() => (showTaxonomyForm = false)}>
					Tutup
				</Button>
			</div>
			<form
				method="POST"
				action="?/saveTaxonomy"
				use:enhance={() => {
					return async ({ update, result }) => {
						await update();
						if (result.type === 'success') {
							showTaxonomyForm = false;
						}
					};
				}}
				class="grid gap-4 md:grid-cols-2"
			>
				{#if editingTaxonomyId}
					<input type="hidden" name="id" value={editingTaxonomyId} />
				{/if}

				<div class="space-y-1.5">
					<Label for="tax-name" class="text-xs">Nama Taksonomi</Label>
					<Input
						id="tax-name"
						name="name"
						required
						placeholder="Contoh: Seri Artikel / Topik"
						value={taxName}
						oninput={(e) => {
							taxName = (e.currentTarget as HTMLInputElement).value;
							if (!taxSlugTouched && !taxEditingSystem) {
								taxSlug = slugify(taxName, '_');
							}
						}}
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="tax-slug" class="text-xs">Slug</Label>
					<Input
						id="tax-slug"
						name="slug"
						required
						readonly={taxEditingSystem}
						placeholder="contoh: seri_artikel"
						value={taxSlug}
						oninput={(e) => {
							taxSlugTouched = true;
							taxSlug = slugify((e.currentTarget as HTMLInputElement).value, '_');
						}}
						class={taxEditingSystem ? 'bg-muted text-muted-foreground' : ''}
					/>
				</div>

				<div class="space-y-1.5 md:col-span-2">
					<Label for="tax-desc" class="text-xs">Deskripsi (opsional)</Label>
					<Input
						id="tax-desc"
						name="description"
						placeholder="Fungsi pengelompokan taksonomi ini"
						bind:value={taxDescription}
					/>
				</div>

				<div class="space-y-2">
					<span class="text-xs font-medium">Struktur</span>
					<label class="flex items-center gap-2 text-xs text-muted-foreground">
						<input
							type="checkbox"
							name="hierarchical"
							bind:checked={taxHierarchical}
							class="rounded border-border"
						/>
						<span>Hierarkis (mendukung Induk/Sub-item seperti Kategori)</span>
					</label>
				</div>

				<div class="space-y-2">
					<span class="text-xs font-medium">Dipakai pada Tipe Konten</span>
					<div class="flex flex-wrap gap-3">
						{#each [{ key: 'post', label: 'Blog Post' }, { key: 'page', label: 'Static Page' }] as target (target.key)}
							<label class="flex items-center gap-1.5 text-xs text-muted-foreground">
								<input
									type="checkbox"
									name="objectTypes"
									value={target.key}
									checked={taxObjectTypes.includes(target.key)}
									onchange={() => toggleObjectType(target.key)}
									class="rounded border-border"
								/>
								<span>{target.label}</span>
							</label>
						{/each}
					</div>
				</div>

				<div class="flex justify-end gap-2 md:col-span-2">
					<Button type="button" variant="outline" size="sm" onclick={() => (showTaxonomyForm = false)}>
						Batal
					</Button>
					<Button type="submit" size="sm">Simpan Taksonomi</Button>
				</div>
			</form>
		</section>
	{/if}

	<div class="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
		<aside class="space-y-2">
			<h2 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				Daftar Taksonomi
			</h2>
			<div class="space-y-1.5">
				{#each data.taxonomies as tax (tax.id)}
					{@const active = activeTaxonomy?.slug === tax.slug}
					<div
						class={cn(
							'rounded-lg border p-3 transition-colors',
							active ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/40'
						)}
					>
						<div class="flex items-start justify-between gap-2">
							<button
								type="button"
								class="flex-1 text-left"
								onclick={() => {
									selectedTaxonomySlug = tax.slug;
									resetTermForm();
								}}
							>
								<div class="flex items-center gap-1.5">
									{#if tax.hierarchical}
										<FolderTree class="size-3.5 text-muted-foreground" />
									{:else}
										<Tag class="size-3.5 text-muted-foreground" />
									{/if}
									<span class="text-sm font-medium">{tax.name}</span>
								</div>
								<p class="mt-0.5 text-[11px] text-muted-foreground">
									<code>{tax.slug}</code> · {termCountByTaxonomy[tax.slug] ?? 0} term
								</p>
							</button>
							<div class="flex items-center gap-1">
								<button
									type="button"
									title="Edit taksonomi"
									onclick={() => startEditTaxonomy(tax)}
									class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
								>
									<Pencil class="size-3.5" />
								</button>
								{#if !tax.isSystem}
									<form method="POST" action="?/deleteTaxonomy" use:enhance>
										<input type="hidden" name="id" value={tax.id} />
										<button
											type="submit"
											title="Hapus taksonomi"
											class="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
										>
											<Trash2 class="size-3.5" />
										</button>
									</form>
								{/if}
							</div>
						</div>
						<div class="mt-2 flex flex-wrap gap-1">
							{#each tax.objectTypes as obj (obj)}
								<Badge variant="outline" class="text-[10px]">{obj}</Badge>
							{/each}
							{#if tax.isSystem}
								<Badge variant="secondary" class="text-[10px]">Bawaan</Badge>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</aside>

		{#if activeTaxonomy}
			<div class="space-y-5">
				<section class="rounded-lg border border-border bg-card p-4">
					<div class="mb-3 flex items-center justify-between">
						<div>
							<h2 class="text-sm font-semibold">
								{editingTermId ? 'Edit Term' : `Tambah ${activeTaxonomy.name}`}
							</h2>
							<p class="text-xs text-muted-foreground">
								{activeTaxonomy.description || `Kelola item untuk taksonomi ${activeTaxonomy.name}.`}
							</p>
						</div>
						{#if editingTermId}
							<Button type="button" variant="ghost" size="sm" onclick={resetTermForm}>
								Batal Edit
							</Button>
						{/if}
					</div>

					<form
						method="POST"
						action="?/saveTerm"
						use:enhance={() => {
							return async ({ update, result }) => {
								await update();
								if (result.type === 'success') {
									resetTermForm();
								}
							};
						}}
						class="grid gap-3 sm:grid-cols-2"
					>
						{#if editingTermId}
							<input type="hidden" name="id" value={editingTermId} />
						{/if}
						<input type="hidden" name="taxonomySlug" value={activeTaxonomy.slug} />

						<div class="space-y-1.5">
							<Label for="term-name" class="text-xs">Nama</Label>
							<Input
								id="term-name"
								name="name"
								required
								placeholder={`Nama ${activeTaxonomy.name.toLowerCase()}`}
								value={termName}
								oninput={(e) => {
									termName = (e.currentTarget as HTMLInputElement).value;
									if (!termSlugTouched) {
										termSlug = slugify(termName, '-');
									}
								}}
							/>
						</div>

						<div class="space-y-1.5">
							<Label for="term-slug" class="text-xs">Slug</Label>
							<Input
								id="term-slug"
								name="slug"
								required
								placeholder="contoh-slug"
								value={termSlug}
								oninput={(e) => {
									termSlugTouched = true;
									termSlug = slugify((e.currentTarget as HTMLInputElement).value, '-');
								}}
							/>
						</div>

						{#if activeTaxonomy.hierarchical}
							<div class="space-y-1.5">
								<Label for="term-parent" class="text-xs">Induk (Opsional)</Label>
								<select
									id="term-parent"
									name="parentId"
									bind:value={termParentId}
									class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
								>
									<option value="">Tanpa induk</option>
									{#each activeTerms.filter((t) => t.id !== editingTermId) as candidate (candidate.id)}
										<option value={candidate.id}>{candidate.name}</option>
									{/each}
								</select>
							</div>
						{/if}

						<div class="space-y-1.5">
							<Label for="term-color" class="text-xs">Warna Badge (Opsional)</Label>
							<div class="flex items-center gap-2">
								<Input
									id="term-color"
									name="color"
									placeholder="#2563eb"
									bind:value={termColor}
									class="font-mono text-xs"
								/>
								<input
									type="color"
									aria-label="Pilih warna badge"
									value={termColor || '#3b82f6'}
									oninput={(e) => (termColor = (e.currentTarget as HTMLInputElement).value)}
									class="h-9 w-10 cursor-pointer rounded border border-border bg-background p-0.5"
								/>
							</div>
						</div>

						<div class="space-y-1.5 sm:col-span-2">
							<Label for="term-desc" class="text-xs">Deskripsi (Opsional)</Label>
							<Input
								id="term-desc"
								name="description"
								placeholder="Keterangan singkat..."
								bind:value={termDescription}
							/>
						</div>

						<div class="flex justify-end sm:col-span-2">
							<Button type="submit" size="sm">
								{editingTermId ? 'Simpan Perubahan' : `Tambah ${activeTaxonomy.name}`}
							</Button>
						</div>
					</form>
				</section>

				<section class="rounded-lg border border-border bg-card">
					<div class="border-b border-border px-4 py-3">
						<h3 class="text-sm font-medium">
							Daftar {activeTaxonomy.name} ({activeTerms.length})
						</h3>
					</div>
					{#if activeTerms.length === 0}
						<div class="px-4 py-10 text-center text-xs text-muted-foreground">
							Belum ada item pada taksonomi ini. Tambahkan melalui formulir di atas.
						</div>
					{:else}
						<ul class="divide-y divide-border">
							{#each activeTerms as term (term.id)}
								{@const parentLabel = getParentName(term.parentId)}
								<li class="flex items-center justify-between gap-3 px-4 py-3">
									<div class="min-w-0 space-y-0.5">
										<div class="flex items-center gap-2">
											{#if term.color}
												<span
													class="inline-block size-2.5 shrink-0 rounded-full"
													style={`background-color: ${term.color}`}
												></span>
											{/if}
											<span class="text-sm font-medium">{term.name}</span>
											<code class="text-[11px] text-muted-foreground">/{term.slug}</code>
											{#if parentLabel}
												<Badge variant="outline" class="text-[10px]">Induk: {parentLabel}</Badge>
											{/if}
										</div>
										{#if term.description}
											<p class="truncate text-xs text-muted-foreground">{term.description}</p>
										{/if}
									</div>
									<div class="flex shrink-0 items-center gap-1">
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onclick={() => startEditTerm(term)}
										>
											<Pencil class="size-3.5" />
										</Button>
										<form method="POST" action="?/deleteTerm" use:enhance>
											<input type="hidden" name="id" value={term.id} />
											<Button
												type="submit"
												variant="ghost"
												size="sm"
												class="text-muted-foreground hover:text-destructive"
											>
												<Trash2 class="size-3.5" />
											</Button>
										</form>
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</div>
		{/if}
	</div>
</div>
