<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { ADMIN_NAV_ITEMS } from '#lib/core/admin-nav.js';
</script>

<svelte:head>
	<title>Overview — Admin KarsaBuilder</title>
</svelte:head>

<div class="space-y-8">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Overview</h1>
		<p class="text-sm text-muted-foreground">
			Shell admin aktif. Setiap area akan diisi bertahap sesuai roadmap.
		</p>
	</div>

	<section aria-labelledby="modules-heading" class="space-y-3">
		<h2 id="modules-heading" class="text-sm font-medium text-foreground">Area Administrasi</h2>
		<div class="divide-y divide-border rounded-lg border border-border bg-card">
			{#each ADMIN_NAV_ITEMS.filter((item) => item.slug !== '') as item (item.href)}
				<a
					href={item.href}
					class="flex items-center justify-between gap-4 px-4 py-3 text-sm transition-colors hover:bg-muted/50"
				>
					<div class="min-w-0">
						<div class="font-medium text-card-foreground">{item.label}</div>
						<p class="truncate text-xs text-muted-foreground">{item.description}</p>
					</div>
					<Badge variant="outline" class="shrink-0 tabular-nums">{item.milestone}</Badge>
				</a>
			{/each}
		</div>
	</section>
</div>
