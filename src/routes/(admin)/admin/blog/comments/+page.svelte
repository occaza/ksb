<script lang="ts">
	import { enhance } from '$app/forms';
	import { Check, MessageSquare, ShieldAlert, Trash2 } from 'lucide-svelte';
	import type { CommentProvider } from '#lib/schemas/comment.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let provider = $state<CommentProvider>('native');
	let requireModeration = $state(true);
	let giscusRepo = $state('');
	let giscusRepoId = $state('');
	let giscusCategory = $state('');
	let giscusCategoryId = $state('');
	let disqusShortname = $state('');
	let savingSettings = $state(false);
	let statusFilter = $state<'all' | 'pending' | 'approved' | 'spam'>('all');

	$effect(() => {
		const s = data.commentSettings;
		provider = s.provider;
		requireModeration = s.requireModeration;
		giscusRepo = s.giscusRepo;
		giscusRepoId = s.giscusRepoId;
		giscusCategory = s.giscusCategory;
		giscusCategoryId = s.giscusCategoryId;
		disqusShortname = s.disqusShortname;
	});

	let filteredComments = $derived(
		statusFilter === 'all'
			? data.comments
			: data.comments.filter((c) => c.status === statusFilter)
	);
</script>

<svelte:head>
	<title>Comments | Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight text-foreground">Comments</h1>
		<p class="text-sm text-muted-foreground">
			Pilih sistem komentar blog (bawaan database atau platform eksternal seperti Giscus / Disqus) serta kelola moderasi.
		</p>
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
	{#if data.tableWarning}
		<div class="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
			Catatan database: {data.tableWarning}. Jalankan migrasi SQL
			<code>20261216112500_blog_comments.sql</code> di Supabase jika ingin memakai komentar bawaan.
		</div>
	{/if}

	<div class="grid items-start gap-6 lg:grid-cols-12">
		<!-- Pengaturan Provider Komentar -->
		<section class="rounded-xl border border-border bg-card p-5 lg:col-span-5">
			<h2 class="text-sm font-semibold text-foreground">Pengaturan Sistem Komentar</h2>
			<form
				method="POST"
				action="?/saveSettings"
				use:enhance={() => {
					savingSettings = true;
					return async ({ update }) => {
						await update({ reset: false });
						savingSettings = false;
					};
				}}
				class="mt-4 space-y-4"
			>
				<div class="space-y-1.5">
					<Label for="cmt-provider">Mode Komentar Blog</Label>
					<select
						id="cmt-provider"
						name="provider"
						bind:value={provider}
						class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
					>
						<option value="native">Komentar Bawaan (Database + Moderasi)</option>
						<option value="giscus">Giscus (GitHub Discussions)</option>
						<option value="disqus">Disqus (Embed Shortname)</option>
						<option value="none">Nonaktif (Sembunyikan Komentar)</option>
					</select>
				</div>

				{#if provider === 'native'}
					<div class="space-y-2 rounded-lg border border-border bg-muted/20 p-3.5 text-xs">
						<label class="flex cursor-pointer items-center gap-2 font-medium text-foreground">
							<input type="checkbox" name="requireModeration" bind:checked={requireModeration} />
							Moderasi komentar sebelum tampil di publik
						</label>
						<p class="text-muted-foreground">
							Jika aktif, komentar baru masuk ke antrean <strong>Pending</strong> untuk disetujui admin terlebih dahulu.
						</p>
					</div>
				{:else if provider === 'giscus'}
					<div class="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
						<p class="text-xs text-muted-foreground">
							Salin nilai konfigurasi dari <a href="https://giscus.app" target="_blank" rel="noopener noreferrer" class="underline hover:text-foreground">giscus.app</a>.
						</p>
						<div class="space-y-1">
							<Label for="giscus-repo">Repository (owner/repo)</Label>
							<Input
								id="giscus-repo"
								name="giscusRepo"
								bind:value={giscusRepo}
								placeholder="username/nama-repo"
							/>
						</div>
						<div class="space-y-1">
							<Label for="giscus-repo-id">Repo ID</Label>
							<Input id="giscus-repo-id" name="giscusRepoId" bind:value={giscusRepoId} placeholder="R_kgDO..." />
						</div>
						<div class="grid grid-cols-2 gap-2">
							<div class="space-y-1">
								<Label for="giscus-cat">Category</Label>
								<Input id="giscus-cat" name="giscusCategory" bind:value={giscusCategory} placeholder="General" />
							</div>
							<div class="space-y-1">
								<Label for="giscus-cat-id">Category ID</Label>
								<Input id="giscus-cat-id" name="giscusCategoryId" bind:value={giscusCategoryId} placeholder="DIC_kwDO..." />
							</div>
						</div>
					</div>
				{:else if provider === 'disqus'}
					<div class="space-y-2 rounded-lg border border-border bg-muted/20 p-3.5">
						<Label for="disqus-short">Disqus Shortname</Label>
						<Input
							id="disqus-short"
							name="disqusShortname"
							bind:value={disqusShortname}
							placeholder="contoh: karsabuilder-blog"
						/>
						<p class="text-xs text-muted-foreground">
							Masukkan shortname situs yang terdaftar di akun Disqus Anda.
						</p>
					</div>
				{/if}

				<Button type="submit" class="w-full" disabled={savingSettings}>
					{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
				</Button>
			</form>
		</section>

		<!-- Moderasi Komentar Bawaan -->
		<section class="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-sm font-semibold text-foreground">
					Moderasi Komentar ({data.comments.length})
				</h2>
				<select
					aria-label="Filter status komentar"
					bind:value={statusFilter}
					class="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
				>
					<option value="all">Semua</option>
					<option value="pending">Pending</option>
					<option value="approved">Approved</option>
					<option value="spam">Spam</option>
				</select>
			</div>

			{#if filteredComments.length === 0}
				<div class="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-10 text-center">
					<MessageSquare class="size-8 text-muted-foreground/50" aria-hidden="true" />
					<p class="mt-2 text-sm font-medium text-foreground">Belum ada komentar</p>
					<p class="mt-1 text-xs text-muted-foreground">
						Komentar pembaca yang masuk pada mode Komentar Bawaan akan tampil di sini.
					</p>
				</div>
			{:else}
				<div class="divide-y divide-border rounded-lg border border-border">
					{#each filteredComments as comment (comment.id)}
						<div class="space-y-2 p-4">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div class="flex flex-wrap items-center gap-2 text-xs">
									<span class="font-semibold text-foreground">{comment.authorName}</span>
									<span class="text-muted-foreground">&lt;{comment.authorEmail}&gt;</span>
									<Badge
										variant={comment.status === 'approved'
											? 'default'
											: comment.status === 'spam'
												? 'destructive'
												: 'secondary'}
									>
										{comment.status}
									</Badge>
								</div>
								<span class="text-[11px] text-muted-foreground">
									{new Date(comment.createdAt).toLocaleString('id-ID')}
								</span>
							</div>

							{#if comment.postTitle}
								<p class="text-[11px] text-muted-foreground">
									Artikel:
									{#if comment.postSlug}
										<a
											href="/blog/{comment.postSlug}"
											target="_blank"
											rel="noopener noreferrer"
											class="font-medium text-foreground underline underline-offset-4"
										>
											{comment.postTitle}
										</a>
									{:else}
										<span class="font-medium text-foreground">{comment.postTitle}</span>
									{/if}
								</p>
							{/if}

							<p class="text-sm whitespace-pre-line text-foreground">{comment.content}</p>

							<div class="flex flex-wrap items-center gap-1.5 pt-1">
								{#if comment.status !== 'approved'}
									<form method="POST" action="?/setStatus" use:enhance>
										<input type="hidden" name="id" value={comment.id} />
										<input type="hidden" name="status" value="approved" />
										<Button type="submit" size="xs" variant="outline">
											<Check class="size-3" aria-hidden="true" />
											Setujui
										</Button>
									</form>
								{/if}
								{#if comment.status !== 'spam'}
									<form method="POST" action="?/setStatus" use:enhance>
										<input type="hidden" name="id" value={comment.id} />
										<input type="hidden" name="status" value="spam" />
										<Button type="submit" size="xs" variant="ghost">
											<ShieldAlert class="size-3" aria-hidden="true" />
											Spam
										</Button>
									</form>
								{/if}
								<form method="POST" action="?/delete" use:enhance>
									<input type="hidden" name="id" value={comment.id} />
									<Button type="submit" size="xs" variant="ghost" class="text-destructive hover:text-destructive">
										<Trash2 class="size-3" aria-hidden="true" />
										Hapus
									</Button>
								</form>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>
</div>
