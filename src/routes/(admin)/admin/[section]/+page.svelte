<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardFooter } from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.section.label} — Admin KarsaBuilder</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight">{data.section.label}</h1>
			<p class="text-sm text-muted-foreground">{data.section.description}</p>
		</div>
		<Badge variant="outline" class="tabular-nums">{data.section.milestone}</Badge>
	</div>

	<Card>
		<CardContent>
			<p class="text-sm text-muted-foreground">
				Bagian <strong class="font-medium text-foreground">{data.section.label}</strong> belum
				memiliki implementasi fungsional dan dijadwalkan pada
				<strong class="font-medium text-foreground">{data.section.milestone}</strong>.
			</p>
		</CardContent>
		<CardFooter>
			<Button variant="outline" size="sm" href="/admin">Kembali ke Overview</Button>
		</CardFooter>
	</Card>
</div>
