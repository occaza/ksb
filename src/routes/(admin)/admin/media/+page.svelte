<script lang="ts">
	import { deserialize, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import {
		Check,
		Copy,
		FileText,
		LayoutGrid,
		List,
		Plus,
		Search,
		Trash2,
		Upload,
		X
	} from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { MediaRecord } from '#lib/server/media-store.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let showUploadPanel = $state(false);
	let uploading = $state(false);
	let dragActive = $state(false);
	let uploadAltText = $state('');
	let dropError = $state('');
	let dropSuccess = $state('');
	let searchQuery = $state('');
	let typeFilter = $state<'all' | 'image' | 'pdf'>('all');
	let dateFilter = $state('all');
	let viewMode = $state<'grid' | 'list'>('grid');

	let bulkMode = $state(false);
	let selectedBulkIds = $state<string[]>([]);
	let confirmingBulkDelete = $state(false);
	let bulkDeleting = $state(false);

	let activeMediaId = $state<string | null>(null);
	let editFileName = $state('');
	let editAltText = $state('');
	let savingMeta = $state(false);
	let confirmingDeleteId = $state<string | null>(null);
	let deletingId = $state<string | null>(null);
	let copiedUrl = $state(false);

	$effect(() => {
		if (page.url.searchParams.get('action') === 'new') {
			showUploadPanel = true;
		}
	});

	let activeMedia = $derived(
		activeMediaId ? (data.items.find((item) => item.id === activeMediaId) ?? null) : null
	);

	let dateOptions = $derived.by(() => {
		const map = new Map<string, string>();
		for (const item of data.items) {
			const d = new Date(item.createdAt);
			if (Number.isNaN(d.getTime())) continue;
			const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
			if (!map.has(key)) {
				map.set(
					key,
					d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
				);
			}
		}
		return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
	});

	let filteredItems = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.items.filter((item) => {
			const isImage = item.mimeType.startsWith('image/');
			if (typeFilter === 'image' && !isImage) return false;
			if (typeFilter === 'pdf' && isImage) return false;
			if (dateFilter !== 'all') {
				const d = new Date(item.createdAt);
				const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
				if (key !== dateFilter) return false;
			}
			if (!q) return true;
			return item.fileName.toLowerCase().includes(q) || item.altText.toLowerCase().includes(q);
		});
	});

	function openMediaDetail(item: MediaRecord) {
		if (bulkMode) {
			toggleBulkSelect(item.id);
			return;
		}
		activeMediaId = item.id;
		editFileName = item.fileName;
		editAltText = item.altText;
		confirmingDeleteId = null;
		copiedUrl = false;
	}

	function closeMediaDetail() {
		activeMediaId = null;
		confirmingDeleteId = null;
	}

	function toggleBulkSelect(id: string) {
		if (selectedBulkIds.includes(id)) {
			selectedBulkIds = selectedBulkIds.filter((item) => item !== id);
		} else {
			selectedBulkIds = [...selectedBulkIds, id];
		}
	}

	function formatSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function formatDate(iso: string): string {
		try {
			return new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' });
		} catch {
			return iso;
		}
	}

	async function copyUrl(url: string) {
		try {
			const fullUrl = url.startsWith('/') ? `${window.location.origin}${url}` : url;
			await navigator.clipboard.writeText(fullUrl);
			copiedUrl = true;
			setTimeout(() => {
				copiedUrl = false;
			}, 1800);
		} catch {
			// Ignore clipboard errors
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && activeMediaId) {
			closeMediaDetail();
		}
	}

	async function uploadDroppedFiles(fileList: FileList | null) {
		if (!fileList || fileList.length === 0 || uploading) return;
		uploading = true;
		dropError = '';
		dropSuccess = '';
		try {
			const fd = new FormData();
			for (const file of Array.from(fileList)) {
				fd.append('files', file);
			}
			if (uploadAltText.trim()) {
				fd.set('altText', uploadAltText.trim());
			}
			const res = await fetch('?/upload', { method: 'POST', body: fd });
			const text = await res.text();
			const result = deserialize(text);
			if (result.type === 'success') {
				const msg = result.data?.success;
				dropSuccess = typeof msg === 'string' ? msg : 'File berhasil diunggah.';
				uploadAltText = '';
				showUploadPanel = false;
				await invalidateAll();
			} else if (result.type === 'failure') {
				const err = result.data?.error;
				dropError = typeof err === 'string' ? err : 'Gagal mengunggah file.';
			}
		} catch {
			dropError = 'Gagal mengunggah file ke server.';
		} finally {
			uploading = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>Media Library — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-5">
	<header class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Media Library</h1>
			<Button
				type="button"
				variant={showUploadPanel ? 'secondary' : 'outline'}
				size="sm"
				onclick={() => (showUploadPanel = !showUploadPanel)}
			>
				<Plus class="size-3.5" aria-hidden="true" />
				<span>Add New</span>
			</Button>
		</div>
		<span class="text-xs text-muted-foreground tabular-nums">{data.items.length} item</span>
	</header>

	{#if dropError || form?.error}
		<p
			role="alert"
			class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
		>
			{dropError || form?.error}
		</p>
	{:else if dropSuccess || form?.success}
		<p
			role="status"
			class="rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground"
		>
			{dropSuccess || form?.success}
		</p>
	{/if}

	{#if showUploadPanel}
		<form
			method="POST"
			action="?/upload"
			enctype="multipart/form-data"
			class={cn(
				'space-y-4 rounded-lg border-2 border-dashed p-5 transition-colors',
				dragActive ? 'border-primary bg-primary/5' : 'border-border bg-card'
			)}
			ondragover={(e) => {
				e.preventDefault();
				dragActive = true;
			}}
			ondragleave={() => (dragActive = false)}
			ondrop={(e) => {
				e.preventDefault();
				dragActive = false;
				uploadDroppedFiles(e.dataTransfer?.files ?? null);
			}}
			use:enhance={() => {
				uploading = true;
				dropError = '';
				dropSuccess = '';
				return async ({ update, result }) => {
					await update();
					uploading = false;
					if (result.type === 'success') {
						showUploadPanel = false;
					}
				};
			}}
		>
			<div class="flex items-start justify-between gap-2">
				<div>
					<p class="text-sm font-medium text-foreground">
						{dragActive ? 'Lepaskan file untuk langsung mengunggah...' : 'Tarik & Lepas File ke Sini'}
					</p>
					<p class="text-xs text-muted-foreground">
						Atau pilih file dari komputer. Mendukung banyak file sekaligus (PNG, JPEG, WebP, PDF maks 5 MB).
					</p>
				</div>
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					aria-label="Tutup panel unggah"
					onclick={() => (showUploadPanel = false)}
				>
					<X class="size-4" aria-hidden="true" />
				</Button>
			</div>

			<div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
				<div class="space-y-1.5">
					<Label for="media-file">Pilih File (Bisa Banyak)</Label>
					<Input
						id="media-file"
						name="files"
						type="file"
						multiple
						accept="image/png,image/jpeg,image/webp,application/pdf"
						required
						class="h-9 text-xs"
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="media-alt">Alt Text Default (Opsional)</Label>
					<Input
						id="media-alt"
						name="altText"
						bind:value={uploadAltText}
						placeholder="Deskripsi singkat gambar untuk SEO & aksesibilitas"
						maxlength={240}
						class="h-9 text-xs"
					/>
				</div>
				<Button type="submit" size="sm" disabled={uploading} class="h-9">
					<Upload class="size-3.5" aria-hidden="true" />
					<span>{uploading ? 'Mengunggah...' : 'Unggah'}</span>
				</Button>
			</div>
		</form>
	{/if}

	<!-- WordPress-style Media Toolbar -->
	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
	>
		<div class="flex flex-wrap items-center gap-2">
			<div class="inline-flex items-center rounded-md border border-border bg-background p-0.5">
				<button
					type="button"
					aria-label="Tampilan Grid"
					onclick={() => (viewMode = 'grid')}
					class={cn(
						'rounded-sm p-1.5 transition-colors',
						viewMode === 'grid'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					<LayoutGrid class="size-3.5" aria-hidden="true" />
				</button>
				<button
					type="button"
					aria-label="Tampilan Daftar"
					onclick={() => (viewMode = 'list')}
					class={cn(
						'rounded-sm p-1.5 transition-colors',
						viewMode === 'list'
							? 'bg-muted text-foreground'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					<List class="size-3.5" aria-hidden="true" />
				</button>
			</div>

			<select
				aria-label="Filter tipe media"
				bind:value={typeFilter}
				class="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
			>
				<option value="all">Semua media ({data.items.length})</option>
				<option value="image">Gambar</option>
				<option value="pdf">Dokumen PDF</option>
			</select>

			<select
				aria-label="Filter tanggal"
				bind:value={dateFilter}
				class="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
			>
				<option value="all">Semua tanggal</option>
				{#each dateOptions as opt (opt.value)}
					<option value={opt.value}>{opt.label}</option>
				{/each}
			</select>

			{#if bulkMode}
				<Button
					type="button"
					variant="outline"
					size="xs"
					onclick={() => {
						bulkMode = false;
						selectedBulkIds = [];
						confirmingBulkDelete = false;
					}}
				>
					Batal Pilih
				</Button>
				{#if selectedBulkIds.length > 0}
					{#if confirmingBulkDelete}
						<form
							method="POST"
							action="?/bulkDelete"
							use:enhance={() => {
								bulkDeleting = true;
								return async ({ update }) => {
									await update();
									bulkDeleting = false;
									bulkMode = false;
									selectedBulkIds = [];
									confirmingBulkDelete = false;
								};
							}}
							class="flex items-center gap-1.5"
						>
							{#each selectedBulkIds as id (id)}
								<input type="hidden" name="ids" value={id} />
							{/each}
							<Button type="submit" variant="destructive" size="xs" disabled={bulkDeleting}>
								{bulkDeleting ? 'Menghapus...' : `Ya, Hapus (${selectedBulkIds.length})`}
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="xs"
								onclick={() => (confirmingBulkDelete = false)}
							>
								Batal
							</Button>
						</form>
					{:else}
						<Button
							type="button"
							variant="destructive"
							size="xs"
							onclick={() => (confirmingBulkDelete = true)}
						>
							<Trash2 class="size-3" aria-hidden="true" />
							<span>Hapus ({selectedBulkIds.length})</span>
						</Button>
					{/if}
				{/if}
			{:else}
				<Button
					type="button"
					variant="outline"
					size="xs"
					onclick={() => {
						bulkMode = true;
						selectedBulkIds = [];
					}}
				>
					Bulk Select
				</Button>
			{/if}
		</div>

		<div class="relative w-full sm:w-60">
			<Search
				class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				type="search"
				aria-label="Cari media"
				placeholder="Cari nama file atau alt text..."
				bind:value={searchQuery}
				class="h-8 pl-8 text-xs"
			/>
		</div>
	</div>

	<!-- Media Items Area -->
	{#if data.items.length === 0}
		<div class="rounded-lg border border-dashed border-border bg-card py-16 text-center">
			<p class="text-sm font-medium text-foreground">Belum ada file di Media Library</p>
			<p class="mt-1 text-xs text-muted-foreground">
				Klik <strong>Add New</strong> untuk mengunggah gambar atau PDF pertama Anda.
			</p>
		</div>
	{:else if filteredItems.length === 0}
		<div class="rounded-lg border border-border bg-card py-14 text-center">
			<p class="text-sm font-medium text-foreground">Tidak ada media yang cocok</p>
			<Button
				type="button"
				variant="outline"
				size="xs"
				class="mt-3"
				onclick={() => {
					searchQuery = '';
					typeFilter = 'all';
					dateFilter = 'all';
				}}
			>
				Reset Filter
			</Button>
		</div>
	{:else if viewMode === 'grid'}
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
			{#each filteredItems as item (item.id)}
				{@const isImage = item.mimeType.startsWith('image/')}
				{@const isSelectedBulk = selectedBulkIds.includes(item.id)}
				{@const isActive = activeMediaId === item.id}
				<button
					type="button"
					onclick={() => openMediaDetail(item)}
					class={cn(
						'group relative aspect-square overflow-hidden rounded-md border bg-muted text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
						isSelectedBulk || isActive
							? 'border-primary ring-2 ring-primary ring-offset-1'
							: 'border-border hover:border-foreground/50'
					)}
				>
					{#if isImage}
						<img
							src={item.publicUrl}
							alt={item.altText || item.fileName}
							loading="lazy"
							class="h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.03]"
						/>
					{:else}
						<div class="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-center">
							<FileText class="size-7 text-muted-foreground" aria-hidden="true" />
							<span class="line-clamp-2 text-[11px] font-medium text-foreground">{item.fileName}</span>
						</div>
					{/if}

					{#if bulkMode}
						<span
							class={cn(
								'absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded border shadow-xs',
								isSelectedBulk
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-border bg-background/90 text-transparent'
							)}
						>
							<Check class="size-3" aria-hidden="true" />
						</span>
					{/if}

					<div
						class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-2 py-1.5 opacity-0 transition-opacity group-hover:opacity-100"
					>
						<p class="truncate text-[10px] font-medium text-white">{item.fileName}</p>
					</div>
				</button>
			{/each}
		</div>
	{:else}
		<div class="overflow-hidden rounded-lg border border-border bg-card">
			<ul class="divide-y divide-border">
				{#each filteredItems as item (item.id)}
					{@const isImage = item.mimeType.startsWith('image/')}
					{@const isSelectedBulk = selectedBulkIds.includes(item.id)}
					<li>
						<button
							type="button"
							onclick={() => openMediaDetail(item)}
							class="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left transition-colors hover:bg-muted/40"
						>
							<div class="flex min-w-0 items-center gap-3">
								{#if bulkMode}
									<span
										class={cn(
											'flex size-4 shrink-0 items-center justify-center rounded border',
											isSelectedBulk
												? 'border-primary bg-primary text-primary-foreground'
												: 'border-border bg-background text-transparent'
										)}
									>
										<Check class="size-3" aria-hidden="true" />
									</span>
								{/if}
								<div class="size-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
									{#if isImage}
										<img
											src={item.publicUrl}
											alt={item.altText || item.fileName}
											class="h-full w-full object-cover"
										/>
									{:else}
										<div class="flex h-full w-full items-center justify-center">
											<FileText class="size-4 text-muted-foreground" />
										</div>
									{/if}
								</div>
								<div class="min-w-0">
									<p class="truncate text-xs font-medium text-foreground">{item.fileName}</p>
									<p class="truncate text-[11px] text-muted-foreground">
										{item.altText ? `Alt: ${item.altText}` : 'Belum ada Alt Text'}
									</p>
								</div>
							</div>
							<div class="hidden shrink-0 items-center gap-3 text-xs text-muted-foreground sm:flex">
								<Badge variant="outline" class="text-[10px]">{formatSize(item.sizeBytes)}</Badge>
								<span class="tabular-nums">{formatDate(item.createdAt)}</span>
							</div>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<!-- Attachment Details Modal (WordPress-style Metadata & Preview) -->
{#if activeMedia}
	<div
		role="dialog"
		aria-modal="true"
		aria-label="Detail Lampiran Media"
		class="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
	>
		<div
			class="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl"
		>
			<div class="flex items-center justify-between border-b border-border px-5 py-3.5">
				<h2 class="text-sm font-semibold text-foreground">Attachment Details</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					aria-label="Tutup detail media"
					onclick={closeMediaDetail}
				>
					<X class="size-4" aria-hidden="true" />
				</Button>
			</div>

			<div class="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1.15fr)_340px]">
				<!-- Left Preview -->
				<div class="flex items-center justify-center bg-muted/40 p-6">
					{#if activeMedia.mimeType.startsWith('image/')}
						<img
							src={activeMedia.publicUrl}
							alt={activeMedia.altText || activeMedia.fileName}
							class="max-h-[60dvh] rounded-md object-contain shadow-xs"
						/>
					{:else}
						<div class="flex flex-col items-center gap-2 text-center">
							<FileText class="size-14 text-muted-foreground" aria-hidden="true" />
							<p class="text-sm font-medium text-foreground">{activeMedia.fileName}</p>
							<a
								href={activeMedia.publicUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="text-xs text-primary underline"
							>
								Buka Dokumen PDF
							</a>
						</div>
					{/if}
				</div>

				<!-- Right Metadata Editor -->
				<div class="flex flex-col justify-between gap-5 border-t border-border p-5 md:border-t-0 md:border-l">
					<div class="space-y-4">
						<div class="space-y-1 border-b border-border pb-3 text-xs text-muted-foreground">
							<p>
								<strong class="text-foreground">Diunggah:</strong>
								{formatDate(activeMedia.createdAt)}
							</p>
							<p>
								<strong class="text-foreground">Tipe File:</strong>
								{activeMedia.mimeType}
							</p>
							<p>
								<strong class="text-foreground">Ukuran:</strong>
								{formatSize(activeMedia.sizeBytes)}
							</p>
						</div>

						<form
							method="POST"
							action="?/updateMetadata"
							class="space-y-3"
							use:enhance={() => {
								savingMeta = true;
								return async ({ update }) => {
									await update({ reset: false });
									savingMeta = false;
								};
							}}
						>
							<input type="hidden" name="id" value={activeMedia.id} />

							<div class="space-y-1.5">
								<Label for="meta-filename" class="text-xs">Nama / Judul File</Label>
								<Input
									id="meta-filename"
									name="fileName"
									bind:value={editFileName}
									class="h-8 text-xs"
								/>
							</div>

							<div class="space-y-1.5">
								<Label for="meta-alt" class="text-xs">Alt Text (SEO &amp; Aksesibilitas)</Label>
								<textarea
									id="meta-alt"
									name="altText"
									rows={3}
									maxlength={240}
									placeholder="Jelaskan isi gambar secara singkat..."
									bind:value={editAltText}
									class="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
								></textarea>
							</div>

							<Button type="submit" size="sm" class="w-full" disabled={savingMeta}>
								{savingMeta ? 'Menyimpan...' : 'Simpan Metadata'}
							</Button>
						</form>

						<div class="space-y-1.5 border-t border-border pt-3">
							<Label class="text-xs">File URL</Label>
							<div class="flex gap-1.5">
								<Input
									readonly
									value={activeMedia.publicUrl}
									class="h-8 bg-muted font-mono text-[11px]"
								/>
								<Button
									type="button"
									variant="outline"
									size="sm"
									class="h-8 shrink-0"
									onclick={() => copyUrl(activeMedia.publicUrl)}
								>
									{#if copiedUrl}
										<Check class="size-3.5" aria-hidden="true" />
									{:else}
										<Copy class="size-3.5" aria-hidden="true" />
									{/if}
								</Button>
							</div>
						</div>
					</div>

					<div class="border-t border-border pt-3">
						{#if confirmingDeleteId === activeMedia.id}
							<div class="flex items-center justify-between gap-2">
								<span class="text-xs font-medium text-destructive">Hapus permanen?</span>
								<form
									method="POST"
									action="?/delete"
									use:enhance={() => {
										deletingId = activeMedia.id;
										return async ({ update, result }) => {
											await update();
											deletingId = null;
											if (result.type === 'success') {
												closeMediaDetail();
											}
										};
									}}
									class="flex items-center gap-1.5"
								>
									<input type="hidden" name="id" value={activeMedia.id} />
									<Button
										type="submit"
										variant="destructive"
										size="xs"
										disabled={deletingId === activeMedia.id}
									>
										{deletingId === activeMedia.id ? 'Menghapus...' : 'Ya, Hapus'}
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="xs"
										onclick={() => (confirmingDeleteId = null)}
									>
										Batal
									</Button>
								</form>
							</div>
						{:else}
							<button
								type="button"
								onclick={() => (confirmingDeleteId = activeMedia.id)}
								class="text-xs font-medium text-destructive hover:underline"
							>
								Hapus Permanen File Ini
							</button>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}
