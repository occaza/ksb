<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Modules — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Modules</h1>
		<p class="text-sm text-muted-foreground">
			Registry modul statis. Menonaktifkan modul menolak akses di server tanpa menghapus datanya.
		</p>
	</div>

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

	<Card class="[--card-spacing:--spacing(6)]">
		<CardHeader class="border-b border-border pb-4">
			<CardTitle>Module Registry</CardTitle>
			<CardDescription>
				{data.modules.filter((m) => m.enabled).length} dari {data.modules.length} modul aktif.
			</CardDescription>
		</CardHeader>

		<CardContent>
			<div class="divide-y divide-border">
				{#each data.modules as mod (mod.id)}
					<div
						class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 space-y-1">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-sm font-medium text-foreground">{mod.name}</span>
								<Badge variant={mod.enabled ? 'default' : 'outline'}>
									{mod.enabled ? 'Aktif' : 'Nonaktif'}
								</Badge>
								<span class="text-xs text-muted-foreground tabular-nums">v{mod.version}</span>
							</div>
							<p class="text-xs text-muted-foreground">{mod.description}</p>
							<p class="text-xs text-muted-foreground">
								Permission: <code class="text-foreground">{mod.permissions.join(', ')}</code>
							</p>
						</div>

						<div class="shrink-0">
							{#if mod.canDisable}
								<form method="POST" action="?/toggle" use:enhance>
									<input type="hidden" name="moduleId" value={mod.id} />
									<input type="hidden" name="enabled" value={mod.enabled ? 'false' : 'true'} />
									<Button type="submit" variant="outline" size="sm">
										{mod.enabled ? 'Nonaktifkan' : 'Aktifkan'}
									</Button>
								</form>
							{:else}
								<Badge variant="secondary">Core</Badge>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</CardContent>
	</Card>
</div>
