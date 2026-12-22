<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';

	let isAdminRoute = $derived(page.url.pathname.startsWith('/admin'));
</script>

<svelte:head>
	<title>{page.status} — KarsaBuilder</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center bg-background px-4 py-16 text-foreground">
	<div class="w-full max-w-md space-y-4">
		<p class="text-xs font-medium text-muted-foreground tabular-nums">
			Error {page.status}
		</p>
		<h1 class="text-2xl font-semibold tracking-tight">
			{page.status === 404 ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'}
		</h1>
		<p class="text-sm leading-relaxed text-muted-foreground">
			{page.error?.message || 'Halaman yang Anda cari tidak tersedia atau telah dipindahkan.'}
		</p>
		<div class="flex flex-wrap items-center gap-3 pt-2">
			<Button href={isAdminRoute ? '/admin' : '/'}>
				{isAdminRoute ? 'Kembali ke Dashboard' : 'Kembali ke Beranda'}
			</Button>
			{#if isAdminRoute}
				<Button variant="outline" href="/">Public Website</Button>
			{/if}
		</div>
	</div>
</main>
