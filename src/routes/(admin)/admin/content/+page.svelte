<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowLeft,
		ExternalLink,
		FileText,
		Link2,
		Pencil,
		Plus,
		Search,
		Trash2,
		ShieldCheck
	} from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageRecord } from '#lib/schemas/content.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let activeTab = $state<'pages' | 'nav'>('pages');
	let viewMode = $state<'list' | 'editor'>('list');

	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'published' | 'draft'>('all');
	let navLocationFilter = $state<'all' | 'header' | 'footer'>('all');

	let editId = $state('');
	let editSlug = $state('');
	let editTitle = $state('');
	let editSeo = $state('');
	let editContent = $state('');
	let editStatus = $state<'draft' | 'published'>('published');
	let editEditorMode = $state<'classic' | 'builder'>('classic');
	let slugTouched = $state(false);

	let savingPage = $state(false);
	let addingNav = $state(false);
	let confirmDeletePageId = $state<string | null>(null);
	let deletingPageId = $state<string | null>(null);
	let confirmDeleteNavId = $state<string | null>(null);
	let deletingNavId = $state<string | null>(null);

	let pageCounts = $derived.by(() => {
		let published = 0;
		let draft = 0;
		for (const p of data.pages) {
			if (p.status === 'published') published += 1;
			else draft += 1;
		}
		return { all: data.pages.length, published, draft };
	});

	let filteredPages = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.pages.filter((p) => {
			if (statusFilter !== 'all' && p.status !== statusFilter) return false;
			if (!q) return true;
			return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
		});
	});

	let filteredNav = $derived.by(() => {
		return data.navigationItems.filter((item) => {
			if (navLocationFilter !== 'all' && item.location !== navLocationFilter) return false;
			return true;
		});
	});

	function slugify(value: string): string {
		return value
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-')
			.replace(/^-|-$/g, '');
	}

	function handleTitleInput(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		editTitle = target.value;
		if (!slugTouched) {
			editSlug = slugify(editTitle);
		}
	}

	function openNewPage() {
		editId = '';
		editSlug = '';
		editTitle = '';
		editSeo = '';
		editContent = '';
		editStatus = 'published';
		editEditorMode = 'classic';
		slugTouched = false;
		viewMode = 'editor';
	}

	function openEditPage(item: PageRecord) {
		editId = item.id;
		editSlug = item.slug;
		editTitle = item.title;
		editSeo = item.seoDescription;
		editContent = item.content;
		editStatus = item.status;
		editEditorMode = item.editorMode ?? 'classic';
		slugTouched = true;
		viewMode = 'editor';
	}

	function backToList() {
		viewMode = 'list';
	}

	const pageStatusTabs: Array<{ key: 'all' | 'published' | 'draft'; label: string }> = [
		{ key: 'all', label: 'Semua' },
		{ key: 'published', label: 'Published' },
		{ key: 'draft', label: 'Draft' }
	];
</script>

<svelte:head>
	<title>Content — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	{#if activeTab === 'pages' && viewMode === 'editor'}
		<form
			method="POST"
			action="?/savePage"
			class="space-y-6"
			use:enhance={() => {
				savingPage = true;
				return async ({ result, update }) => {
					await update();
					savingPage = false;
					if (result.type === 'success') {
						viewMode = 'list';
					}
				};
			}}
		>
			<input type="hidden" name="id" value={editId} />

			<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
				<div class="flex items-center gap-3">
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						onclick={backToList}
						aria-label="Kembali ke Daftar Halaman"
					>
						<ArrowLeft class="size-4" aria-hidden="true" />
					</Button>
					<div class="flex flex-wrap items-center gap-2.5">
						<h1 class="text-xl font-semibold tracking-tight">
							{editId ? 'Edit Halaman' : 'Buat Halaman'}
						</h1>
						<Badge variant={editStatus === 'published' ? 'default' : 'outline'}>
							{editStatus === 'published' ? 'Published' : 'Draft'}
						</Badge>
					</div>
				</div>

				<div class="flex items-center gap-2">
					<Button type="button" variant="ghost" size="sm" onclick={backToList}>Batal</Button>
					<Button type="submit" size="sm" disabled={savingPage}>
						{savingPage ? 'Menyimpan...' : editId ? 'Perbarui Halaman' : 'Simpan Halaman'}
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
			{/if}

			<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
				<div class="space-y-4 rounded-lg border border-border bg-card p-4">
					<div class="space-y-1.5">
						<Label for="page-title">Judul Halaman</Label>
						<Input
							id="page-title"
							name="title"
							required
							value={editTitle}
							oninput={handleTitleInput}
							placeholder="Tentang Kami"
						/>
					</div>

					<div class="space-y-1.5">
						<Label for="page-slug">Slug URL</Label>
						<div class="flex items-center gap-1.5">
							<span class="font-mono text-xs text-muted-foreground">/</span>
							<Input
								id="page-slug"
								name="slug"
								required
								value={editSlug}
								oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
									slugTouched = true;
									editSlug = e.currentTarget.value;
								}}
								placeholder="tentang-kami"
								class="font-mono text-xs"
							/>
						</div>
					</div>

					<div class="space-y-2">
						<Label>Mode Editor Halaman</Label>
						<div class="grid gap-2 sm:grid-cols-2">
							<label
								class={cn(
									'flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-sm transition-colors',
									editEditorMode === 'classic'
										? 'border-foreground bg-muted/50'
										: 'border-border hover:bg-muted/30'
								)}
							>
								<input
									type="radio"
									name="editorMode"
									value="classic"
									bind:group={editEditorMode}
									class="mt-1"
								/>
								<span>
									<span class="block font-medium text-foreground">Editor Teks Biasa</span>
									<span class="block text-xs text-muted-foreground">
										Tulis konten langsung seperti membuat artikel blog.
									</span>
								</span>
							</label>
							<label
								class={cn(
									'flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-sm transition-colors',
									editEditorMode === 'builder'
										? 'border-foreground bg-muted/50'
										: 'border-border hover:bg-muted/30'
								)}
							>
								<input
									type="radio"
									name="editorMode"
									value="builder"
									bind:group={editEditorMode}
									class="mt-1"
								/>
								<span>
									<span class="block font-medium text-foreground">Visual Page Builder</span>
									<span class="block text-xs text-muted-foreground">
										Susun container bersarang, widget, dan preset desain secara visual.
									</span>
								</span>
							</label>
						</div>
					</div>

					{#if editEditorMode === 'classic'}
						<div class="space-y-1.5">
							<Label for="page-content">Isi Halaman</Label>
							<textarea
								id="page-content"
								name="content"
								rows={10}
								bind:value={editContent}
								placeholder="Tulis isi halaman di sini..."
								class="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
							></textarea>
						</div>
					{:else}
						<input type="hidden" name="content" value={editContent} />
						<div class="space-y-3 rounded-lg border border-dashed border-border bg-muted/20 p-5">
							<p class="text-sm font-medium text-foreground">
								Halaman ini menggunakan Visual Page Builder
							</p>
							<p class="text-xs text-muted-foreground">
								Simpan judul &amp; slug terlebih dahulu, lalu buka editor visual untuk menyusun
								container dan widget halaman ini.
							</p>
							<Button
								type="submit"
								formaction="?/saveAndOpenBuilder"
								size="sm"
								disabled={savingPage}
							>
								{savingPage ? 'Membuka...' : 'Simpan & Buka Visual Page Builder'}
							</Button>
						</div>
					{/if}
				</div>

				<aside
					aria-label="Pengaturan Halaman"
					class="space-y-4 rounded-lg border border-border bg-card p-4"
				>
					<div class="space-y-1.5">
						<Label for="page-status">Status Publikasi</Label>
						<select
							id="page-status"
							name="status"
							bind:value={editStatus}
							class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						>
							<option value="published">Published — Tampil di /{editSlug || 'slug'}</option>
							<option value="draft">Draft — Hanya di admin</option>
						</select>
					</div>

					<div class="space-y-1.5">
						<div class="flex items-center justify-between">
							<Label for="page-seo">Deskripsi SEO</Label>
							<span class="text-[11px] text-muted-foreground tabular-nums">
								{editSeo.length}/160
							</span>
						</div>
						<textarea
							id="page-seo"
							name="seoDescription"
							rows={3}
							maxlength={160}
							bind:value={editSeo}
							placeholder="Ringkasan singkat untuk meta description..."
							class="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						></textarea>
					</div>
				</aside>
			</div>
		</form>
	{:else}
		<header class="flex flex-wrap items-center justify-between gap-4">
			<div class="space-y-1">
				<h1 class="text-2xl font-semibold tracking-tight">Content</h1>
				<p class="text-sm text-muted-foreground">
					Kelola halaman statis (<code class="text-foreground">/[slug]</code>) dan tautan menu
					website.
				</p>
			</div>
			{#if activeTab === 'pages'}
				<div class="flex flex-wrap items-center gap-2">
					<form method="POST" action="?/generateLegalPages" use:enhance>
						<Button type="submit" variant="outline">
							<ShieldCheck class="size-4" aria-hidden="true" />
							<span>Buat Halaman Legal</span>
						</Button>
					</form>
					<Button type="button" onclick={openNewPage}>
						<Plus class="size-4" aria-hidden="true" />
						<span>Buat Halaman</span>
					</Button>
				</div>
			{/if}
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

		<div
			role="tablist"
			aria-label="Bagian konten"
			class="flex items-center gap-1 border-b border-border"
		>
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'pages'}
				onclick={() => (activeTab = 'pages')}
				class={cn(
					'-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
					activeTab === 'pages'
						? 'border-foreground text-foreground'
						: 'border-transparent text-muted-foreground hover:text-foreground'
				)}
			>
				<FileText class="size-4" aria-hidden="true" />
				<span>Halaman</span>
				<span class="text-xs text-muted-foreground tabular-nums">{data.pages.length}</span>
			</button>

			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'nav'}
				onclick={() => (activeTab = 'nav')}
				class={cn(
					'-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
					activeTab === 'nav'
						? 'border-foreground text-foreground'
						: 'border-transparent text-muted-foreground hover:text-foreground'
				)}
			>
				<Link2 class="size-4" aria-hidden="true" />
				<span>Menu Navigasi</span>
				<span class="text-xs text-muted-foreground tabular-nums">
					{data.navigationItems.length}
				</span>
			</button>
		</div>

		{#if activeTab === 'pages'}
			<div class="space-y-4">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div
						role="tablist"
						aria-label="Filter status halaman"
						class="inline-flex w-fit items-center rounded-lg border border-border bg-muted/40 p-0.5"
					>
						{#each pageStatusTabs as tab (tab.key)}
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
									{pageCounts[tab.key]}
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
							aria-label="Cari halaman"
							placeholder="Cari judul atau slug..."
							class="h-8 pl-8 text-xs"
							bind:value={searchQuery}
						/>
					</div>
				</div>

				<section
					aria-label="Daftar Halaman"
					class="overflow-hidden rounded-lg border border-border bg-card"
				>
					{#if data.pages.length === 0}
						<div class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
							<div
								class="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground"
							>
								<FileText class="size-5" aria-hidden="true" />
							</div>
							<div class="space-y-1">
								<p class="text-sm font-medium text-foreground">Belum ada halaman</p>
								<p class="text-xs text-muted-foreground">
									Buat halaman statis seperti Tentang atau Kontak untuk website publik.
								</p>
							</div>
							<Button type="button" size="sm" onclick={openNewPage}>Buat Halaman Pertama</Button>
						</div>
					{:else if filteredPages.length === 0}
						<div class="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
							<p class="text-sm font-medium text-foreground">Tidak ada halaman yang cocok</p>
							<p class="text-xs text-muted-foreground">Coba ubah kata kunci atau filter status.</p>
							<Button
								type="button"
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
							{#each filteredPages as item (item.id)}
								{@const isConfirming = confirmDeletePageId === item.id}
								{@const isDeleting = deletingPageId === item.id}
								<li
									class="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
								>
									<div class="min-w-0 space-y-1">
										<div class="flex flex-wrap items-center gap-2">
											<button
												type="button"
												onclick={() => openEditPage(item)}
												class="truncate text-left text-sm font-medium text-foreground hover:underline"
											>
												{item.title}
											</button>
											<Badge variant={item.status === 'published' ? 'default' : 'outline'}>
												{item.status === 'published' ? 'Published' : 'Draft'}
											</Badge>
											{#if item.editorMode === 'builder'}
												<Badge variant="outline">Page Builder</Badge>
											{/if}
										</div>
										<p class="truncate font-mono text-[11px] text-muted-foreground">/{item.slug}</p>
										{#if item.seoDescription}
											<p class="line-clamp-1 text-xs text-muted-foreground">
												{item.seoDescription}
											</p>
										{/if}
									</div>

									<div class="flex shrink-0 items-center justify-end gap-1">
										{#if !isConfirming && item.editorMode === 'builder'}
											<Button
												variant="outline"
												size="sm"
												href="/admin/builder?doc=page:{item.slug}"
											>
												Builder
											</Button>
										{/if}
										{#if isConfirming}
											<form
												method="POST"
												action="?/deletePage"
												use:enhance={() => {
													deletingPageId = item.id;
													return async ({ update }) => {
														await update();
														deletingPageId = null;
														confirmDeletePageId = null;
													};
												}}
												class="flex items-center gap-1.5"
											>
												<input type="hidden" name="id" value={item.id} />
												<Button type="submit" variant="destructive" size="sm" disabled={isDeleting}>
													{isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													disabled={isDeleting}
													onclick={() => (confirmDeletePageId = null)}
												>
													Batal
												</Button>
											</form>
										{:else}
											{#if item.status === 'published'}
												<Button
													variant="ghost"
													size="icon-sm"
													href={`/${item.slug}`}
													target="_blank"
													rel="noopener noreferrer"
													aria-label={`Buka /${item.slug}`}
													title="Lihat di halaman publik (tab baru)"
												>
													<ExternalLink class="size-3.5" aria-hidden="true" />
												</Button>
											{/if}
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												onclick={() => openEditPage(item)}
												aria-label={`Edit ${item.title}`}
												title="Edit halaman"
											>
												<Pencil class="size-3.5" aria-hidden="true" />
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												aria-label={`Hapus ${item.title}`}
												title="Hapus halaman"
												onclick={() => (confirmDeletePageId = item.id)}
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
		{:else}
			<div class="space-y-4">
				<form
					method="POST"
					action="?/addNav"
					use:enhance={() => {
						addingNav = true;
						return async ({ update }) => {
							await update();
							addingNav = false;
						};
					}}
					class="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-6 sm:items-end"
				>
					<div class="space-y-1.5">
						<Label for="nav-location">Lokasi</Label>
						<select
							id="nav-location"
							name="location"
							class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						>
							<option value="header">Header (atas)</option>
							<option value="footer">Footer (bawah)</option>
						</select>
					</div>

					<div class="space-y-1.5">
						<Label for="nav-label">Label Menu</Label>
						<Input id="nav-label" name="label" required placeholder="Tentang" />
					</div>

					<div class="space-y-1.5 sm:col-span-2">
						<Label for="nav-href">URL Tujuan</Label>
						<Input
							id="nav-href"
							name="href"
							required
							placeholder="/tentang atau https://..."
							class="font-mono text-xs"
						/>
					</div>

					<div class="space-y-1.5">
						<Label for="nav-order">Urutan</Label>
						<Input
							id="nav-order"
							name="sortOrder"
							type="number"
							min="0"
							value="1"
							class="tabular-nums"
						/>
					</div>

					<Button type="submit" disabled={addingNav} class="w-full">
						{addingNav ? 'Menambah...' : 'Tambah Menu'}
					</Button>
				</form>

				<div
					role="tablist"
					aria-label="Filter lokasi menu"
					class="inline-flex w-fit items-center rounded-lg border border-border bg-muted/40 p-0.5"
				>
					{#each [{ key: 'all', label: 'Semua' }, { key: 'header', label: 'Header' }, { key: 'footer', label: 'Footer' }] as const as tab (tab.key)}
						{@const active = navLocationFilter === tab.key}
						<button
							type="button"
							role="tab"
							aria-selected={active}
							onclick={() => (navLocationFilter = tab.key)}
							class={cn(
								'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
								active
									? 'bg-background text-foreground shadow-xs'
									: 'text-muted-foreground hover:text-foreground'
							)}
						>
							{tab.label}
						</button>
					{/each}
				</div>

				<section
					aria-label="Daftar Menu Navigasi"
					class="overflow-hidden rounded-lg border border-border bg-card"
				>
					{#if filteredNav.length === 0}
						<p class="px-4 py-10 text-center text-sm text-muted-foreground">
							Belum ada item navigasi pada lokasi ini.
						</p>
					{:else}
						<ul class="divide-y divide-border">
							{#each filteredNav as nav (nav.id)}
								{@const isConfirmingNav = confirmDeleteNavId === nav.id}
								{@const isDeletingNav = deletingNavId === nav.id}
								<li
									class="flex items-center justify-between gap-4 px-4 py-3 text-sm transition-colors hover:bg-muted/30"
								>
									<div class="flex min-w-0 flex-wrap items-center gap-2.5">
										<Badge variant="outline" class="uppercase">{nav.location}</Badge>
										<span class="truncate font-medium text-foreground">{nav.label}</span>
										<span class="truncate font-mono text-[11px] text-muted-foreground">
											{nav.href}
										</span>
										<span class="text-[11px] text-muted-foreground tabular-nums">
											Urutan #{nav.sortOrder}
										</span>
									</div>

									<div class="flex shrink-0 items-center gap-1">
										{#if isConfirmingNav}
											<form
												method="POST"
												action="?/deleteNav"
												use:enhance={() => {
													deletingNavId = nav.id;
													return async ({ update }) => {
														await update();
														deletingNavId = null;
														confirmDeleteNavId = null;
													};
												}}
												class="flex items-center gap-1.5"
											>
												<input type="hidden" name="id" value={nav.id} />
												<Button
													type="submit"
													variant="destructive"
													size="sm"
													disabled={isDeletingNav}
												>
													{isDeletingNav ? 'Menghapus...' : 'Ya, Hapus'}
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													disabled={isDeletingNav}
													onclick={() => (confirmDeleteNavId = null)}
												>
													Batal
												</Button>
											</form>
										{:else}
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												aria-label={`Hapus navigasi ${nav.label}`}
												title="Hapus menu"
												onclick={() => (confirmDeleteNavId = nav.id)}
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
		{/if}
	{/if}
</div>
