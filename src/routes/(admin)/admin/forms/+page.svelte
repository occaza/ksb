<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { Archive, Check, Download, Inbox, MailOpen, Trash2 } from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function formatDate(iso: string): string {
		if (!iso) return '-';
		try {
			return new Intl.DateTimeFormat('id-ID', {
				day: '2-digit',
				month: 'short',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit'
			}).format(new Date(iso));
		} catch {
			return iso;
		}
	}

	function buildUrl(status: string, formId: string): string {
		const params = new URLSearchParams();
		if (status && status !== 'all') params.set('status', status);
		if (formId && formId !== 'all') params.set('form', formId);
		const qs = params.toString();
		return qs ? `/admin/forms?${qs}` : '/admin/forms';
	}

	function exportCsv() {
		if (data.submissions.length === 0) return;
		const allLabels: string[] = [];
		for (const sub of data.submissions) {
			for (const entry of sub.entries) {
				if (!allLabels.includes(entry.label)) allLabels.push(entry.label);
			}
		}
		const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
		const header = ['Waktu', 'Formulir', 'Halaman', 'Status', ...allLabels].map(escapeCsv).join(',');
		const rows = data.submissions.map((sub) => {
			const map = new Map(sub.entries.map((e) => [e.label, e.value]));
			return [
				formatDate(sub.createdAt),
				sub.formTitle,
				sub.pagePath,
				sub.status,
				...allLabels.map((lbl) => map.get(lbl) ?? '')
			]
				.map(escapeCsv)
				.join(',');
		});
		const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `form-submissions-${new Date().toISOString().slice(0, 10)}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head>
	<title>Forms Inbox | Admin</title>
</svelte:head>

<section class="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
	<header class="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
				Kotak Masuk Formulir
			</h1>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Semua isian formulir dinamis dari Page Builder tersimpan otomatis di sini ({data.unreadCount} belum dibaca).
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" onclick={exportCsv} disabled={data.submissions.length === 0}>
				<Download class="size-3.5" aria-hidden="true" />
				<span>Export CSV</span>
			</Button>
			<Button variant="outline" size="sm" href="/admin/builder">
				Buka Page Builder
			</Button>
		</div>
	</header>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-1.5">
			{#each [
				{ id: 'all', label: `Semua (${data.totalCount})` },
				{ id: 'unread', label: `Belum Dibaca (${data.unreadCount})` },
				{ id: 'read', label: 'Sudah Dibaca' },
				{ id: 'archived', label: 'Diarsipkan' }
			] as tab (tab.id)}
				<Button
					size="xs"
					variant={data.filters.status === tab.id ? 'default' : 'outline'}
					href={buildUrl(tab.id, data.filters.formId)}
				>
					{tab.label}
				</Button>
			{/each}
		</div>

		{#if data.forms.length > 0}
			<select
				aria-label="Filter berdasarkan formulir"
				value={data.filters.formId}
				onchange={(e) => void goto(buildUrl(data.filters.status, e.currentTarget.value))}
				class="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
			>
				<option value="all">Semua Formulir</option>
				{#each data.forms as f (f.id)}
					<option value={f.id}>{f.title}</option>
				{/each}
			</select>
		{/if}
	</div>

	{#if data.submissions.length === 0}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
			<Inbox class="size-9 text-muted-foreground/50" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">Belum ada isian formulir</p>
			<p class="mt-1 max-w-md text-xs text-muted-foreground">
				Tambahkan widget <strong>Forms</strong> di Page Builder dan pilih tujuan <strong>Simpan ke Database</strong> agar hasil isian pengunjung masuk ke sini.
			</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each data.submissions as sub (sub.id)}
				<article
					class="rounded-xl border bg-card p-4 transition-colors {sub.status === 'unread'
						? 'border-primary/40'
						: 'border-border'}"
				>
					<div class="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
						<div class="space-y-0.5">
							<div class="flex flex-wrap items-center gap-2">
								<h2 class="text-sm font-semibold text-foreground">{sub.formTitle}</h2>
								<Badge variant={sub.status === 'unread' ? 'default' : 'secondary'} class="text-[10px]">
									{sub.status === 'unread' ? 'Baru' : sub.status === 'read' ? 'Dibaca' : 'Arsip'}
								</Badge>
							</div>
							<p class="text-[11px] text-muted-foreground">
								{formatDate(sub.createdAt)} · Halaman <code>{sub.pagePath}</code>
							</p>
						</div>

						<div class="flex items-center gap-1">
							{#if sub.status !== 'read'}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={sub.id} />
									<input type="hidden" name="status" value="read" />
									<Button type="submit" variant="ghost" size="icon-xs" title="Tandai sudah dibaca">
										<Check class="size-3.5" aria-hidden="true" />
									</Button>
								</form>
							{:else}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={sub.id} />
									<input type="hidden" name="status" value="unread" />
									<Button type="submit" variant="ghost" size="icon-xs" title="Tandai belum dibaca">
										<MailOpen class="size-3.5" aria-hidden="true" />
									</Button>
								</form>
							{/if}
							{#if sub.status !== 'archived'}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={sub.id} />
									<input type="hidden" name="status" value="archived" />
									<Button type="submit" variant="ghost" size="icon-xs" title="Arsipkan">
										<Archive class="size-3.5" aria-hidden="true" />
									</Button>
								</form>
							{/if}
							<form method="POST" action="?/deleteSubmission" use:enhance>
								<input type="hidden" name="id" value={sub.id} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-xs"
									class="text-destructive hover:text-destructive"
									title="Hapus"
								>
									<Trash2 class="size-3.5" aria-hidden="true" />
								</Button>
							</form>
						</div>
					</div>

					<dl class="mt-3 grid gap-2.5 sm:grid-cols-2">
						{#each sub.entries as entry (entry.key + entry.label)}
							<div class="rounded-lg bg-muted/30 px-3 py-2">
								<dt class="text-[11px] font-medium text-muted-foreground">{entry.label}</dt>
								<dd class="mt-0.5 text-xs whitespace-pre-wrap text-foreground">
									{entry.value || '-'}
								</dd>
							</div>
						{/each}
					</dl>
				</article>
			{/each}
		</div>
	{/if}
</section>
