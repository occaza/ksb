<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function formatTime(iso: string): string {
		try {
			return new Date(iso).toLocaleString('id-ID', {
				dateStyle: 'medium',
				timeStyle: 'short'
			});
		} catch {
			return iso;
		}
	}
</script>

<svelte:head>
	<title>System — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">System</h1>
		<p class="text-sm text-muted-foreground">
			Status runtime aplikasi dan catatan aktivitas administratif.
		</p>
	</div>

	<Card class="[--card-spacing:--spacing(6)]">
		<CardHeader class="border-b border-border pb-4">
			<CardTitle>Status Sistem</CardTitle>
			<CardDescription>Informasi runtime server saat ini.</CardDescription>
		</CardHeader>

		<CardContent>
			<dl class="grid gap-4 sm:grid-cols-3">
				<div class="space-y-1">
					<dt class="text-xs text-muted-foreground">Koneksi Supabase</dt>
					<dd class="text-sm font-medium text-foreground">
						<Badge variant={data.systemInfo.supabaseConfigured ? 'default' : 'outline'}>
							{data.systemInfo.supabaseConfigured ? 'Terhubung' : 'Mode Lokal (Dev)'}
						</Badge>
					</dd>
				</div>

				<div class="space-y-1">
					<dt class="text-xs text-muted-foreground">Modul Aktif</dt>
					<dd class="text-sm font-medium text-foreground tabular-nums">
						{data.systemInfo.activeModules} / {data.systemInfo.totalModules}
					</dd>
				</div>

				<div class="space-y-1">
					<dt class="text-xs text-muted-foreground">Runtime Node.js</dt>
					<dd class="text-sm font-medium text-foreground tabular-nums">
						{data.systemInfo.nodeVersion}
					</dd>
				</div>
			</dl>
		</CardContent>
	</Card>

	<Card class="[--card-spacing:--spacing(6)]">
		<CardHeader class="border-b border-border pb-4">
			<CardTitle>Audit Log</CardTitle>
			<CardDescription>30 aktivitas administratif terakhir.</CardDescription>
		</CardHeader>

		<CardContent>
			{#if data.auditLogs.length === 0}
				<p class="text-sm text-muted-foreground">Belum ada catatan aktivitas.</p>
			{:else}
				<div class="divide-y divide-border">
					{#each data.auditLogs as log (log.id)}
						<div
							class="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
						>
							<div class="min-w-0 space-y-0.5">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant="outline">{log.action}</Badge>
									<span class="text-xs text-foreground">{log.targetType}</span>
									{#if log.targetId}
										<code class="truncate text-xs text-muted-foreground">{log.targetId}</code>
									{/if}
								</div>
								<p class="text-xs text-muted-foreground">{log.actorEmail ?? 'system'}</p>
							</div>
							<span class="shrink-0 text-xs text-muted-foreground tabular-nums">
								{formatTime(log.createdAt)}
							</span>
						</div>
					{/each}
				</div>
			{/if}
		</CardContent>
	</Card>
</div>
