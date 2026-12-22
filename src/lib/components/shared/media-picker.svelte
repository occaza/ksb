<script lang="ts">
	import { Image as ImageIcon, Link2, Search, Upload, X } from 'lucide-svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { cn } from '#lib/utils.js';

	interface MediaItem {
		id: string;
		fileName: string;
		publicUrl: string;
		mimeType: string;
		sizeBytes: number;
		altText: string;
	}

	let {
		open = $bindable(false),
		onselect
	}: {
		open?: boolean;
		onselect: (media: { url: string; alt: string }) => void;
	} = $props();

	let dialogEl: HTMLDialogElement | undefined = $state();
	let activeTab = $state<'library' | 'upload' | 'url'>('library');
	let items = $state<MediaItem[]>([]);
	let loading = $state(false);
	let loadError = $state('');
	let searchQuery = $state('');

	let uploading = $state(false);
	let uploadError = $state('');
	let uploadAlt = $state('');

	let externalUrl = $state('');
	let externalAlt = $state('');
	let urlError = $state('');

	$effect(() => {
		if (!dialogEl) return;
		if (open && !dialogEl.open) {
			dialogEl.showModal();
			void fetchMedia();
		} else if (!open && dialogEl.open) {
			dialogEl.close();
		}
	});

	async function fetchMedia() {
		loading = true;
		loadError = '';
		try {
			const res = await fetch('/api/media?type=image');
			const data = (await res.json()) as { items?: MediaItem[]; error?: string };
			if (!res.ok) {
				loadError = data.error ?? 'Gagal memuat daftar media.';
				return;
			}
			items = data.items ?? [];
		} catch {
			loadError = 'Tidak dapat terhubung ke server media.';
		} finally {
			loading = false;
		}
	}

	let filteredItems = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return items;
		return items.filter(
			(item) => item.fileName.toLowerCase().includes(q) || item.altText.toLowerCase().includes(q)
		);
	});

	function selectAndClose(url: string, alt: string) {
		onselect({ url, alt });
		open = false;
	}

	async function handleFileUpload(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		uploading = true;
		uploadError = '';
		try {
			const body = new FormData();
			body.append('file', file);
			body.append('alt', uploadAlt.trim());

			const res = await fetch('/api/media/upload', { method: 'POST', body });
			const data = (await res.json()) as { url?: string; alt?: string; error?: string };
			if (!res.ok || !data.url) {
				uploadError = data.error ?? 'Gagal mengunggah gambar.';
				return;
			}
			uploadAlt = '';
			selectAndClose(data.url, data.alt || file.name);
		} catch {
			uploadError = 'Terjadi kesalahan saat mengunggah gambar.';
		} finally {
			uploading = false;
			input.value = '';
		}
	}

	function handleExternalSubmit() {
		const trimmed = externalUrl.trim();
		if (
			!trimmed ||
			(!trimmed.startsWith('/') &&
				!trimmed.startsWith('http://') &&
				!trimmed.startsWith('https://'))
		) {
			urlError = 'URL harus diawali /, http://, atau https://';
			return;
		}
		urlError = '';
		const alt = externalAlt.trim();
		externalUrl = '';
		externalAlt = '';
		selectAndClose(trimmed, alt);
	}
</script>

<dialog
	bind:this={dialogEl}
	onclose={() => (open = false)}
	aria-label="Pilih Media"
	class="m-auto w-[min(92vw,680px)] rounded-lg border border-border bg-background p-0 text-foreground shadow-lg backdrop:bg-foreground/30"
>
	<div class="flex items-center justify-between border-b border-border px-4 py-3">
		<h2 class="text-sm font-semibold tracking-tight">Pilih Gambar</h2>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Tutup dialog media"
			onclick={() => (open = false)}
		>
			<X class="size-4" aria-hidden="true" />
		</Button>
	</div>

	<div
		role="tablist"
		aria-label="Sumber media"
		class="flex items-center gap-1 border-b border-border px-4"
	>
		{#each [{ key: 'library', label: 'Media Tersimpan', icon: ImageIcon }, { key: 'upload', label: 'Unggah Baru', icon: Upload }, { key: 'url', label: 'URL Eksternal', icon: Link2 }] as const as tab (tab.key)}
			{@const active = activeTab === tab.key}
			{@const Icon = tab.icon}
			<button
				type="button"
				role="tab"
				aria-selected={active}
				onclick={() => (activeTab = tab.key)}
				class={cn(
					'-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors',
					active
						? 'border-foreground text-foreground'
						: 'border-transparent text-muted-foreground hover:text-foreground'
				)}
			>
				<Icon class="size-3.5" aria-hidden="true" />
				<span>{tab.label}</span>
			</button>
		{/each}
	</div>

	<div class="max-h-[65vh] overflow-y-auto p-4">
		{#if activeTab === 'library'}
			<div class="space-y-4">
				<div class="relative">
					<Search
						class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						aria-label="Cari gambar tersimpan"
						placeholder="Cari nama file atau alt text..."
						class="h-8 pl-8 text-xs"
						bind:value={searchQuery}
					/>
				</div>

				{#if loading}
					<p class="py-10 text-center text-xs text-muted-foreground">Memuat daftar media...</p>
				{:else if loadError}
					<p
						role="alert"
						class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
					>
						{loadError}
					</p>
				{:else if filteredItems.length === 0}
					<div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
						<p class="text-sm font-medium">Belum ada gambar yang cocok</p>
						<p class="text-xs text-muted-foreground">
							Unggah gambar baru atau tempel URL dari sumber lain.
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => (activeTab = 'upload')}
						>
							Unggah Gambar
						</Button>
					</div>
				{:else}
					<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
						{#each filteredItems as item (item.id)}
							<button
								type="button"
								onclick={() => selectAndClose(item.publicUrl, item.altText || item.fileName)}
								class="group flex flex-col overflow-hidden rounded-md border border-border bg-card text-left transition-colors hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<div class="aspect-video w-full overflow-hidden bg-muted">
									<img
										src={item.publicUrl}
										alt={item.altText || item.fileName}
										loading="lazy"
										class="h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.03]"
									/>
								</div>
								<span class="truncate px-2 py-1.5 text-[11px] font-medium text-foreground">
									{item.fileName}
								</span>
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{:else if activeTab === 'upload'}
			<div class="space-y-4">
				<div class="space-y-1.5">
					<Label for="picker-alt">Alt Text (opsional)</Label>
					<Input id="picker-alt" bind:value={uploadAlt} placeholder="Deskripsi singkat gambar" />
				</div>

				<label
					class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center transition-colors hover:bg-muted/50"
				>
					<Upload class="size-5 text-muted-foreground" aria-hidden="true" />
					<span class="text-xs font-medium text-foreground">
						{uploading
							? 'Mengunggah gambar...'
							: 'Klik untuk memilih file (PNG, JPEG, WebP, maks 5 MB)'}
					</span>
					<input
						type="file"
						accept="image/png,image/jpeg,image/webp"
						onchange={handleFileUpload}
						disabled={uploading}
						class="sr-only"
					/>
				</label>

				{#if uploadError}
					<p role="alert" class="text-xs text-destructive">{uploadError}</p>
				{/if}
			</div>
		{:else}
			<div class="space-y-4">
				<div class="space-y-1.5">
					<Label for="picker-url">URL Gambar</Label>
					<Input
						id="picker-url"
						type="url"
						bind:value={externalUrl}
						placeholder="https://... atau /api/media/..."
					/>
				</div>

				<div class="space-y-1.5">
					<Label for="picker-url-alt">Alt Text (opsional)</Label>
					<Input id="picker-url-alt" bind:value={externalAlt} placeholder="Deskripsi gambar" />
				</div>

				{#if urlError}
					<p role="alert" class="text-xs text-destructive">{urlError}</p>
				{/if}

				<div class="flex justify-end">
					<Button type="button" size="sm" onclick={handleExternalSubmit}>Gunakan Gambar</Button>
				</div>
			</div>
		{/if}
	</div>
</dialog>
