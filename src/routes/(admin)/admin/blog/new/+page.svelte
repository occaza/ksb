<script lang="ts">
	import { enhance, deserialize } from '$app/forms';
	import { ArrowLeft, Image as ImageIcon, ImageOff, Pencil, Plus } from 'lucide-svelte';
	import MediaPicker from '#lib/components/shared/media-picker.svelte';
	import RichTextEditor from '#lib/components/shared/rich-text-editor.svelte';
	import { calculateReadingTimeMinutes } from '#lib/schemas/blog.js';
	import type { TermRecord } from '#lib/schemas/taxonomy.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let saving = $state(false);
	let slugTouched = $state(false);
	let editingSlug = $state(false);
	let mediaPickerOpen = $state(false);

	let title = $state('');
	let slug = $state('');
	let authorName = $state('');
	let status = $state<'draft' | 'published'>('published');
	let publishedAtLocal = $state('');
	let coverImageUrl = $state('');
	let excerpt = $state('');
	let editorContent = $state('');
	let coverPreviewFailed = $state(false);
	let selectedTermIds = $state<string[]>([]);
	let availableTerms = $state<TermRecord[]>([]);
	let quickTermInputs = $state<Record<string, string>>({});
	let quickTermLoading = $state<string | null>(null);
	let quickTermError = $state('');

	function toDatetimeLocal(iso: string | null | undefined): string {
		if (!iso) return '';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}

	$effect(() => {
		availableTerms = data.terms ?? [];
		if (form?.values) {
			title = form.values.title;
			slug = form.values.slug;
			authorName = form.values.authorName;
			status = form.values.status === 'draft' ? 'draft' : 'published';
			publishedAtLocal = form.values.publishedAt ?? '';
			coverImageUrl = form.values.coverImageUrl;
			excerpt = form.values.excerpt;
			editorContent = form.values.content;
			selectedTermIds = Array.isArray(form.values.termIds) ? [...form.values.termIds] : [];
		} else if (data.post) {
			title = data.post.title;
			slug = data.post.slug;
			authorName = data.post.authorName;
			status = data.post.status;
			publishedAtLocal = toDatetimeLocal(data.post.publishedAt);
			coverImageUrl = data.post.coverImageUrl;
			excerpt = data.post.excerpt;
			editorContent = data.post.content;
			selectedTermIds = (data.post.terms ?? []).map((t) => t.id);
			slugTouched = true;
		} else {
			authorName = data.defaultAuthorName;
		}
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
		title = target.value;
		if (!slugTouched) {
			slug = slugify(title);
		}
	}

	let wordCount = $derived.by(() => {
		const plain = editorContent
			.replace(/<[^>]+>/g, ' ')
			.replace(/&nbsp;/g, ' ')
			.trim();
		if (!plain) return 0;
		return plain.split(/\s+/).length;
	});

	let readingTimeMinutes = $derived(calculateReadingTimeMinutes(editorContent));

	function toggleTerm(termId: string) {
		if (selectedTermIds.includes(termId)) {
			selectedTermIds = selectedTermIds.filter((id) => id !== termId);
		} else {
			selectedTermIds = [...selectedTermIds, termId];
		}
	}

	async function quickAddTerm(taxonomySlug: string) {
		const rawInput = (quickTermInputs[taxonomySlug] ?? '').trim();
		if (!rawInput || quickTermLoading) return;

		const parts = Array.from(
			new Set(
				rawInput
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean)
			)
		);
		if (parts.length === 0) return;

		quickTermLoading = taxonomySlug;
		quickTermError = '';
		try {
			for (const name of parts) {
				const generatedSlug = slugify(name);
				if (!generatedSlug) continue;

				const existing = availableTerms.find(
					(t) => t.taxonomySlug === taxonomySlug && t.slug === generatedSlug
				);
				if (existing) {
					if (!selectedTermIds.includes(existing.id)) {
						selectedTermIds = [...selectedTermIds, existing.id];
					}
					continue;
				}

				const fd = new FormData();
				fd.set('taxonomySlug', taxonomySlug);
				fd.set('name', name);
				fd.set('slug', generatedSlug);

				const res = await fetch('/admin/blog/taxonomies?/saveTerm', {
					method: 'POST',
					body: fd
				});
				const text = await res.text();
				const result = deserialize<{ term?: TermRecord; error?: string }>(text);
				if (result.type === 'success' && result.data?.term) {
					const created = result.data.term;
					if (!availableTerms.some((t) => t.id === created.id)) {
						availableTerms = [...availableTerms, created];
					}
					if (!selectedTermIds.includes(created.id)) {
						selectedTermIds = [...selectedTermIds, created.id];
					}
				} else if (result.type === 'failure') {
					quickTermError = result.data?.error ?? `Gagal menambahkan "${name}".`;
					break;
				}
			}

			if (!quickTermError) {
				quickTermInputs = { ...quickTermInputs, [taxonomySlug]: '' };
			}
		} catch {
			quickTermError = 'Gagal menghubungi server saat menambah term.';
		} finally {
			quickTermLoading = null;
		}
	}
</script>

<svelte:head>
	<title>{data.post ? 'Edit Postingan' : 'Buat Postingan'} — Admin {data.settings.siteName}</title>
</svelte:head>

<form
	method="POST"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update();
			saving = false;
		};
	}}
	class="space-y-6"
>
	<input type="hidden" name="id" value={form?.values?.id ?? data.post?.id ?? ''} />

	<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
		<div class="flex items-center gap-3">
			<Button variant="ghost" size="icon-sm" href="/admin/blog" aria-label="Kembali ke Blog">
				<ArrowLeft class="size-4" aria-hidden="true" />
			</Button>
			<div class="flex flex-wrap items-center gap-2.5">
				<h1 class="text-xl font-semibold tracking-tight">
					{data.post ? 'Edit Postingan' : 'Buat Postingan'}
				</h1>
				<Badge variant={status === 'published' ? 'default' : 'outline'}>
					{status === 'published' ? 'Published' : 'Draft'}
				</Badge>
			</div>
		</div>

		<div class="flex items-center gap-2">
			<Button variant="ghost" size="sm" href="/admin/blog">Batal</Button>
			<Button type="submit" size="sm" disabled={saving}>
				{saving ? 'Menyimpan...' : data.post ? 'Perbarui Postingan' : 'Simpan Postingan'}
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
		<div class="min-w-0 space-y-4">
			<div class="space-y-2 rounded-lg border border-border bg-card p-4">
				<Label for="post-title" class="sr-only">Judul Artikel</Label>
				<input
					id="post-title"
					name="title"
					type="text"
					required
					value={title}
					oninput={handleTitleInput}
					placeholder="Judul artikel..."
					class="w-full bg-transparent text-xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/60 focus:outline-none sm:text-2xl"
				/>

				<div class="flex flex-wrap items-center gap-2 border-t border-border pt-2.5 text-xs">
					<span class="text-muted-foreground">URL:</span>
					{#if editingSlug}
						<div class="flex min-w-0 flex-1 items-center gap-1.5">
							<span class="shrink-0 font-mono text-muted-foreground">/blog/</span>
							<Input
								id="post-slug"
								name="slug"
								required
								value={slug}
								oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
									slugTouched = true;
									slug = e.currentTarget.value;
								}}
								placeholder="cara-memulai-karsabuilder"
								class="h-7 font-mono text-xs"
							/>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								class="h-7 px-2 text-xs"
								onclick={() => (editingSlug = false)}
							>
								Selesai
							</Button>
						</div>
					{:else}
						<input type="hidden" name="slug" value={slug} />
						<code class="truncate font-mono text-foreground">/blog/{slug || '...'}</code>
						<button
							type="button"
							onclick={() => (editingSlug = true)}
							class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
						>
							<Pencil class="size-3" aria-hidden="true" />
							<span>Ubah slug</span>
						</button>
					{/if}
				</div>
			</div>

			<div class="space-y-1.5">
				<span class="sr-only">Isi Artikel</span>
				<RichTextEditor name="content" bind:value={editorContent} />
				<div
					class="flex items-center justify-between px-1 text-xs text-muted-foreground tabular-nums"
				>
					<span>Gunakan toolbar di atas untuk heading, tautan, dan gambar.</span>
					<span>{wordCount} kata · {readingTimeMinutes} menit baca</span>
				</div>
			</div>
		</div>

		<aside
			aria-label="Pengaturan Publikasi"
			class="space-y-5 rounded-lg border border-border bg-card p-4"
		>
			<div class="space-y-1.5">
				<Label for="post-status">Status Publikasi</Label>
				<select
					id="post-status"
					name="status"
					bind:value={status}
					class="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
				>
					<option value="published">Published — Tampil di /blog</option>
					<option value="draft">Draft — Hanya di admin</option>
				</select>
			</div>

			<div class="space-y-1.5">
				<Label for="post-author">Penulis (Author)</Label>
				<Input
					id="post-author"
					name="authorName"
					bind:value={authorName}
					placeholder="Nama penulis artikel"
				/>
			</div>

			<div class="space-y-1.5">
				<Label for="post-published-at">Waktu Publikasi</Label>
				<Input
					id="post-published-at"
					name="publishedAt"
					type="datetime-local"
					bind:value={publishedAtLocal}
					class="text-xs tabular-nums"
				/>
				<p class="text-[11px] text-muted-foreground">
					Kosongkan untuk menggunakan waktu saat artikel diterbitkan.
				</p>
			</div>

			<div class="space-y-1.5">
				<div class="flex items-center justify-between">
					<Label for="post-excerpt">Ringkasan</Label>
					<span class="text-[11px] text-muted-foreground tabular-nums">
						{excerpt.length}/300
					</span>
				</div>
				<textarea
					id="post-excerpt"
					name="excerpt"
					rows={3}
					maxlength={300}
					bind:value={excerpt}
					placeholder="Ringkasan singkat yang tampil di daftar blog..."
					class="flex w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
				></textarea>
			</div>

			<div class="space-y-2">
				<div class="flex items-center justify-between">
					<Label for="post-cover">Gambar Sampul</Label>
					{#if coverImageUrl}
						<button
							type="button"
							onclick={() => {
								coverImageUrl = '';
								coverPreviewFailed = false;
							}}
							class="text-[11px] text-muted-foreground hover:text-foreground"
						>
							Hapus
						</button>
					{/if}
				</div>

				<input type="hidden" name="coverImageUrl" value={coverImageUrl} />

				{#if coverImageUrl.trim()}
					{#if coverPreviewFailed}
						<div
							class="flex aspect-video flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-muted/40 p-3 text-center text-xs text-muted-foreground"
						>
							<ImageOff class="size-4" aria-hidden="true" />
							<span>Pratinjau gambar gagal dimuat</span>
						</div>
					{:else}
						<div class="overflow-hidden rounded-md border border-border bg-muted">
							<img
								src={coverImageUrl.trim()}
								alt="Pratinjau sampul artikel"
								onerror={() => (coverPreviewFailed = true)}
								class="aspect-video w-full object-cover"
							/>
						</div>
					{/if}
				{/if}

				<Button
					type="button"
					variant="outline"
					size="sm"
					class="w-full"
					onclick={() => (mediaPickerOpen = true)}
				>
					<ImageIcon class="size-4" aria-hidden="true" />
					<span>{coverImageUrl ? 'Ganti Gambar Sampul' : 'Pilih atau Unggah Gambar'}</span>
				</Button>
			</div>

			{#if data.taxonomies.length > 0}
				<div class="space-y-4 border-t border-border pt-4">
					<div class="flex items-center justify-between">
						<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
							Taksonomi
						</span>
						<a
							href="/admin/blog/taxonomies"
							class="text-[11px] text-primary hover:underline"
						>
							Kelola
						</a>
					</div>

					{#if quickTermError}
						<p class="text-[11px] text-destructive">{quickTermError}</p>
					{/if}

					{#each data.taxonomies as tax (tax.id)}
						{@const taxTerms = availableTerms.filter((t) => t.taxonomySlug === tax.slug)}
						<div class="space-y-2">
							<Label class="text-xs">{tax.name}</Label>

							{#if taxTerms.length > 0}
								<div class="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-border bg-background p-2">
									{#each taxTerms as term (term.id)}
										{@const checked = selectedTermIds.includes(term.id)}
										<label
											class={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors ${
												checked
													? 'border-primary bg-primary/10 font-medium text-foreground'
													: 'border-border bg-card text-muted-foreground hover:text-foreground'
											}`}
										>
											<input
												type="checkbox"
												name="termIds"
												value={term.id}
												{checked}
												onchange={() => toggleTerm(term.id)}
												class="sr-only"
											/>
											{#if term.color}
												<span
													class="inline-block size-2 rounded-full"
													style={`background-color: ${term.color}`}
												></span>
											{/if}
											<span>{term.name}</span>
										</label>
									{/each}
								</div>
							{:else}
								<p class="text-[11px] text-muted-foreground">Belum ada {tax.name.toLowerCase()}.</p>
							{/if}

							<div class="flex items-center gap-1.5">
								<Input
									type="text"
									placeholder={`Tambah ${tax.name.toLowerCase()} (pisahkan koma)...`}
									value={quickTermInputs[tax.slug] ?? ''}
									oninput={(e) => {
										quickTermInputs = {
											...quickTermInputs,
											[tax.slug]: (e.currentTarget as HTMLInputElement).value
										};
									}}
									onkeydown={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault();
											quickAddTerm(tax.slug);
										}
									}}
									class="h-8 text-xs"
								/>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={quickTermLoading === tax.slug}
									onclick={() => quickAddTerm(tax.slug)}
									class="h-8 shrink-0 px-2"
								>
									<Plus class="size-3.5" />
								</Button>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</aside>
	</div>
</form>

<MediaPicker
	bind:open={mediaPickerOpen}
	onselect={(media) => {
		coverImageUrl = media.url;
		coverPreviewFailed = false;
	}}
/>
