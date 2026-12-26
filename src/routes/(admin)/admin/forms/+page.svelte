<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import {
		Archive,
		ArrowLeft,
		Check,
		Download,
		Inbox,
		Mail,
		MailOpen,
		Search,
		Trash2
	} from 'lucide-svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let searchQuery = $state('');
	let selectedId = $state<string | null>(null);
	let mobileDetailOpen = $state(false);

	let filteredSubmissions = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return data.submissions;
		return data.submissions.filter((sub) => {
			if (sub.formTitle.toLowerCase().includes(q)) return true;
			if (sub.pagePath.toLowerCase().includes(q)) return true;
			return sub.entries.some(
				(e) => e.label.toLowerCase().includes(q) || e.value.toLowerCase().includes(q)
			);
		});
	});

	let activeSubmission = $derived.by(() => {
		if (filteredSubmissions.length === 0) return null;
		return filteredSubmissions.find((s) => s.id === selectedId) ?? filteredSubmissions[0];
	});

	function selectSubmission(id: string) {
		selectedId = id;
		mobileDetailOpen = true;
	}

	function formatShortDate(iso: string): string {
		if (!iso) return '-';
		try {
			return new Intl.DateTimeFormat('id-ID', {
				day: '2-digit',
				month: 'short',
				hour: '2-digit',
				minute: '2-digit'
			}).format(new Date(iso));
		} catch {
			return iso;
		}
	}

	function formatFullDate(iso: string): string {
		if (!iso) return '-';
		try {
			return new Intl.DateTimeFormat('id-ID', {
				weekday: 'short',
				day: '2-digit',
				month: 'long',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit'
			}).format(new Date(iso));
		} catch {
			return iso;
		}
	}

	function primarySummary(sub: (typeof data.submissions)[number]): string {
		const first = sub.entries.find((e) => e.value.trim());
		return first?.value.trim() || sub.formTitle;
	}

	function secondarySummary(sub: (typeof data.submissions)[number]): string {
		const filled = sub.entries.filter((e) => e.value.trim());
		if (filled.length > 1) return filled[1].value.trim();
		return sub.pagePath;
	}

	function buildUrl(status: string, formId: string): string {
		const params = new URLSearchParams();
		if (status && status !== 'all') params.set('status', status);
		if (formId && formId !== 'all') params.set('form', formId);
		const qs = params.toString();
		return qs ? `/admin/forms?${qs}` : '/admin/forms';
	}

	function exportCsv() {
		if (filteredSubmissions.length === 0) return;
		const allLabels: string[] = [];
		for (const sub of filteredSubmissions) {
			for (const entry of sub.entries) {
				if (!allLabels.includes(entry.label)) allLabels.push(entry.label);
			}
		}
		const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
		const header = ['Waktu', 'Formulir', 'Halaman', 'Status', ...allLabels].map(escapeCsv).join(',');
		const rows = filteredSubmissions.map((sub) => {
			const map = new Map(sub.entries.map((e) => [e.label, e.value]));
			return [
				formatFullDate(sub.createdAt),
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

<section class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
	<header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
				Kotak Masuk Formulir
			</h1>
			<p class="mt-0.5 text-xs text-muted-foreground sm:text-sm">
				<span class="tabular-nums font-medium text-foreground">{data.unreadCount}</span> belum dibaca dari total
				<span class="tabular-nums">{data.totalCount}</span> kiriman.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={exportCsv}
				disabled={filteredSubmissions.length === 0}
			>
				<Download class="size-3.5" aria-hidden="true" />
				<span>Export CSV</span>
			</Button>
			<Button variant="outline" size="sm" href="/admin/builder">
				Page Builder
			</Button>
		</div>
	</header>

	<!-- Toolbar Filter -->
	<div class="flex flex-col gap-3 border-y border-border py-3 lg:flex-row lg:items-center lg:justify-between">
		<div class="flex flex-wrap items-center gap-1.5">
			{#each [
				{ id: 'all', label: `Semua (${data.totalCount})` },
				{ id: 'unread', label: `Belum Dibaca (${data.unreadCount})` },
				{ id: 'read', label: 'Dibaca' },
				{ id: 'archived', label: 'Arsip' }
			] as tab (tab.id)}
				<Button
					size="xs"
					variant={data.filters.status === tab.id ? 'default' : 'ghost'}
					href={buildUrl(tab.id, data.filters.formId)}
					class="tabular-nums"
				>
					{tab.label}
				</Button>
			{/each}
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<div class="relative flex-1 sm:w-56 sm:flex-initial">
				<Search
					class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					bind:value={searchQuery}
					placeholder="Cari nama, email, isi..."
					aria-label="Cari kiriman formulir"
					class="h-8 pl-8 text-xs"
				/>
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
	</div>

	{#if filteredSubmissions.length === 0}
		<div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-16 text-center">
			<Inbox class="size-9 text-muted-foreground/50" aria-hidden="true" />
			<p class="mt-3 text-sm font-medium text-foreground">
				{searchQuery.trim() ? 'Tidak ada hasil yang cocok' : 'Belum ada isian formulir'}
			</p>
			<p class="mt-1 max-w-md text-xs text-muted-foreground">
				{searchQuery.trim()
					? 'Coba kata kunci lain atau hapus filter pencarian.'
					: 'Tambahkan widget Forms di Page Builder dengan tujuan Simpan ke Database agar pesan pengunjung masuk ke sini.'}
			</p>
		</div>
	{:else}
		<!-- Split-pane Inbox (Desktop: 2 kolom, Mobile: List -> Detail) -->
		<div class="grid min-h-[460px] overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-[340px_minmax(0,1fr)]">
			<!-- Daftar Kiriman -->
			<div
				class="divide-y divide-border border-border lg:max-h-[640px] lg:overflow-y-auto lg:border-r {mobileDetailOpen
					? 'hidden lg:block'
					: 'block'}"
			>
				{#each filteredSubmissions as sub (sub.id)}
					{@const isSelected = activeSubmission?.id === sub.id}
					<button
						type="button"
						onclick={() => selectSubmission(sub.id)}
						class="flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors {isSelected
							? 'bg-muted/70'
							: 'hover:bg-muted/35'}"
					>
						<span
							aria-hidden="true"
							class="mt-1.5 size-2 shrink-0 rounded-full {sub.status === 'unread'
								? 'bg-primary'
								: 'bg-transparent'}"
						></span>
						<div class="min-w-0 flex-1">
							<div class="flex items-baseline justify-between gap-2">
								<span
									class="truncate text-xs {sub.status === 'unread'
										? 'font-semibold text-foreground'
										: 'font-medium text-foreground/90'}"
								>
									{primarySummary(sub)}
								</span>
								<span class="shrink-0 text-[10px] text-muted-foreground tabular-nums">
									{formatShortDate(sub.createdAt)}
								</span>
							</div>
							<p class="mt-0.5 truncate text-[11px] text-muted-foreground">
								{secondarySummary(sub)}
							</p>
							<div class="mt-1.5 flex items-center gap-1.5">
								<span class="truncate rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
									{sub.formTitle}
								</span>
								{#if sub.status === 'archived'}
									<span class="text-[10px] text-muted-foreground">· Arsip</span>
								{/if}
							</div>
						</div>
					</button>
				{/each}
			</div>

			<!-- Panel Detail -->
			{#if activeSubmission}
				<div class="flex flex-col {mobileDetailOpen ? 'block' : 'hidden lg:flex'}">
					<div class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
						<div class="flex min-w-0 items-center gap-2">
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								class="lg:hidden"
								aria-label="Kembali ke daftar"
								onclick={() => (mobileDetailOpen = false)}
							>
								<ArrowLeft class="size-4" aria-hidden="true" />
							</Button>
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<h2 class="truncate text-sm font-semibold text-foreground">
										{activeSubmission.formTitle}
									</h2>
									<Badge
										variant={activeSubmission.status === 'unread' ? 'default' : 'secondary'}
										class="shrink-0 text-[10px]"
									>
										{activeSubmission.status === 'unread'
											? 'Belum Dibaca'
											: activeSubmission.status === 'read'
												? 'Dibaca'
												: 'Arsip'}
									</Badge>
								</div>
								<p class="mt-0.5 text-[11px] text-muted-foreground">
									{formatFullDate(activeSubmission.createdAt)} ·
									<code class="text-[11px]">{activeSubmission.pagePath}</code>
								</p>
							</div>
						</div>

						<div class="flex items-center gap-1.5">
							{#if activeSubmission.status !== 'read'}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={activeSubmission.id} />
									<input type="hidden" name="status" value="read" />
									<Button type="submit" variant="outline" size="xs">
										<Check class="size-3.5" aria-hidden="true" />
										<span>Tandai Dibaca</span>
									</Button>
								</form>
							{:else}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={activeSubmission.id} />
									<input type="hidden" name="status" value="unread" />
									<Button type="submit" variant="outline" size="xs">
										<MailOpen class="size-3.5" aria-hidden="true" />
										<span>Belum Dibaca</span>
									</Button>
								</form>
							{/if}

							{#if activeSubmission.status !== 'archived'}
								<form method="POST" action="?/setStatus" use:enhance>
									<input type="hidden" name="id" value={activeSubmission.id} />
									<input type="hidden" name="status" value="archived" />
									<Button type="submit" variant="ghost" size="icon-xs" title="Arsipkan">
										<Archive class="size-3.5" aria-hidden="true" />
									</Button>
								</form>
							{/if}

							<form method="POST" action="?/deleteSubmission" use:enhance>
								<input type="hidden" name="id" value={activeSubmission.id} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-xs"
									class="text-destructive hover:text-destructive"
									title="Hapus kiriman"
								>
									<Trash2 class="size-3.5" aria-hidden="true" />
								</Button>
							</form>
						</div>
					</div>

					<dl class="divide-y divide-border px-4 py-2 sm:px-5">
						{#each activeSubmission.entries as entry (entry.key + entry.label)}
							{@const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.value.trim())}
							<div class="grid gap-1 py-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4">
								<dt class="text-xs font-medium text-muted-foreground">{entry.label}</dt>
								<dd class="text-sm whitespace-pre-wrap text-foreground">
									{#if isEmail}
										<a
											href="mailto:{entry.value.trim()}"
											class="inline-flex items-center gap-1.5 text-primary hover:underline"
										>
											<Mail class="size-3.5" aria-hidden="true" />
											<span>{entry.value.trim()}</span>
										</a>
									{:else}
										{entry.value || '-'}
									{/if}
								</dd>
							</div>
						{/each}
					</dl>
				</div>
			{/if}
		</div>
	{/if}
</section>
