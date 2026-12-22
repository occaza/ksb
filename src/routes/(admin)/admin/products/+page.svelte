<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, Package, Pencil, Plus, Search, Trash2 } from 'lucide-svelte';
	import { formatStorePrice, getEffectiveProductPrice, hasActiveDiscount } from '#lib/schemas/store.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'published' | 'draft'>('all');
	let confirmingId = $state<string | null>(null);

	let filteredProducts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.products.filter((p) => {
			if (statusFilter !== 'all' && p.status !== statusFilter) return false;
			if (!q) return true;
			return (
				p.title.toLowerCase().includes(q) ||
				p.sku.toLowerCase().includes(q) ||
				p.category.toLowerCase().includes(q)
			);
		});
	});
</script>

<svelte:head>
	<title>Products | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Products</h1>
			<p class="text-sm text-muted-foreground">
				Kelola katalog produk, harga, stok, dan status publikasi toko.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" href="/shop" target="_blank" rel="noopener noreferrer">
				Lihat Toko
				<ExternalLink class="size-3.5" aria-hidden="true" />
			</Button>
			<Button size="sm" href="/admin/products/new">
				<Plus class="size-4" aria-hidden="true" />
				Add New
			</Button>
		</div>
	</div>

	{#if form?.success}
		<div class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
			{form.success}
		</div>
	{/if}
	{#if form?.error}
		<div class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
			{form.error}
		</div>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
		<div class="flex items-center gap-2">
			<select
				aria-label="Filter status produk"
				bind:value={statusFilter}
				class="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
			>
				<option value="all">Semua Status ({data.products.length})</option>
				<option value="published">Published</option>
				<option value="draft">Draft</option>
			</select>
		</div>
		<div class="relative w-full sm:w-64">
			<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input
				type="search"
				placeholder="Cari nama, SKU, kategori..."
				bind:value={searchQuery}
				class="h-8 pl-8 text-xs"
			/>
		</div>
	</div>

	{#if filteredProducts.length === 0}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
			<Package class="size-10 text-muted-foreground/60" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">Belum ada produk</p>
			<p class="mt-1 text-xs text-muted-foreground">
				Tambahkan produk pertama untuk mulai mengisi katalog toko online Anda.
			</p>
			<Button size="sm" href="/admin/products/new" class="mt-4">
				<Plus class="size-4" aria-hidden="true" />
				Tambah Produk
			</Button>
		</div>
	{:else}
		<div class="overflow-x-auto rounded-xl border border-border bg-card">
			<table class="w-full text-left text-sm">
				<thead class="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
					<tr>
						<th class="px-4 py-3">Produk</th>
						<th class="px-4 py-3">Jenis</th>
						<th class="px-4 py-3">Kategori</th>
						<th class="px-4 py-3">Harga</th>
						<th class="px-4 py-3">Stok</th>
						<th class="px-4 py-3">Status</th>
						<th class="px-4 py-3 text-right">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each filteredProducts as product (product.id)}
						<tr class="hover:bg-muted/20">
							<td class="px-4 py-3">
								<div class="flex items-center gap-3">
									{#if product.imageUrl}
										<img
											src={product.imageUrl}
											alt={product.title}
											class="size-10 shrink-0 rounded-md border border-border object-cover"
										/>
									{:else}
										<div class="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
											<Package class="size-4 text-muted-foreground" />
										</div>
									{/if}
									<div class="min-w-0">
										<p class="truncate font-medium text-foreground">{product.title}</p>
										<p class="truncate text-xs text-muted-foreground">
											/{product.slug}{product.sku ? ` · SKU: ${product.sku}` : ''}
										</p>
									</div>
								</div>
							</td>
							<td class="px-4 py-3 text-xs">
								<Badge variant="outline">
									{product.productType === 'digital'
										? 'Digital'
										: product.productType === 'affiliate'
											? 'Afiliasi'
											: product.productType === 'service'
												? 'Jasa'
												: 'Fisik'}
								</Badge>
							</td>
							<td class="px-4 py-3 text-xs text-muted-foreground">{product.category}</td>
							<td class="px-4 py-3 text-xs">
								<span class="font-medium text-foreground tabular-nums">
									{formatStorePrice(getEffectiveProductPrice(product), data.storeSettings)}
								</span>
								{#if hasActiveDiscount(product)}
									<span class="ml-1 text-muted-foreground line-through tabular-nums">
										{formatStorePrice(product.price, data.storeSettings)}
									</span>
								{/if}
							</td>
							<td class="px-4 py-3 text-xs text-foreground tabular-nums">
								{product.productType === 'physical' ? product.stock : '—'}
							</td>
							<td class="px-4 py-3">
								<Badge variant={product.status === 'published' ? 'default' : 'secondary'}>
									{product.status}
								</Badge>
							</td>
							<td class="px-4 py-3 text-right">
								<div class="inline-flex items-center gap-1.5">
									<Button
										variant="ghost"
										size="icon-xs"
										href="/admin/products/new?edit={product.id}"
										title="Edit produk"
										aria-label="Edit {product.title}"
									>
										<Pencil class="size-3.5" />
									</Button>
									{#if confirmingId === product.id}
										<form method="POST" action="?/delete" use:enhance class="inline-flex items-center gap-1">
											<input type="hidden" name="id" value={product.id} />
											<Button type="submit" variant="destructive" size="xs">Hapus</Button>
											<Button type="button" variant="ghost" size="xs" onclick={() => (confirmingId = null)}>
												Batal
											</Button>
										</form>
									{:else}
										<Button
											type="button"
											variant="ghost"
											size="icon-xs"
											onclick={() => (confirmingId = product.id)}
											title="Hapus produk"
											aria-label="Hapus {product.title}"
											class="text-destructive hover:text-destructive"
										>
											<Trash2 class="size-3.5" />
										</Button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
