<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import type { BlogCommentRecord, CommentSettings } from '#lib/schemas/comment.js';
	import Turnstile from '#lib/components/shared/Turnstile.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	let {
		postId,
		postSlug,
		settings,
		comments = [],
		formState = null,
		turnstileSiteKey = ''
	}: {
		postId: string;
		postSlug: string;
		settings: CommentSettings;
		comments?: BlogCommentRecord[];
		formState?: { commentSuccess?: string; commentError?: string } | null;
		turnstileSiteKey?: string;
	} = $props();

	let embedHost = $state<HTMLDivElement | null>(null);
	let submitting = $state(false);
	let turnstileReset = $state(0);

	onMount(() => {
		if (!embedHost) return;
		if (
			settings.provider === 'giscus' &&
			settings.giscusRepo &&
			settings.giscusRepoId &&
			settings.giscusCategoryId
		) {
			const script = document.createElement('script');
			script.src = 'https://giscus.app/client.js';
			script.async = true;
			script.crossOrigin = 'anonymous';
			script.setAttribute('data-repo', settings.giscusRepo);
			script.setAttribute('data-repo-id', settings.giscusRepoId);
			script.setAttribute('data-category', settings.giscusCategory || 'General');
			script.setAttribute('data-category-id', settings.giscusCategoryId);
			script.setAttribute('data-mapping', 'pathname');
			script.setAttribute('data-strict', '0');
			script.setAttribute('data-reactions-enabled', '1');
			script.setAttribute('data-emit-metadata', '0');
			script.setAttribute('data-input-position', 'bottom');
			script.setAttribute('data-theme', 'preferred_color_scheme');
			script.setAttribute('data-lang', 'id');
			embedHost.appendChild(script);
		} else if (settings.provider === 'disqus' && settings.disqusShortname) {
			const thread = document.createElement('div');
			thread.id = 'disqus_thread';
			embedHost.appendChild(thread);

			const script = document.createElement('script');
			script.src = `https://${settings.disqusShortname}.disqus.com/embed.js`;
			script.async = true;
			script.setAttribute('data-timestamp', String(Date.now()));
			embedHost.appendChild(script);
		}
	});
</script>

{#if settings.provider !== 'none'}
	<section aria-labelledby="comments-heading" class="space-y-6 border-t border-border pt-8">
		<div class="flex items-baseline justify-between gap-3">
			<h2 id="comments-heading" class="text-base font-semibold tracking-tight text-foreground">
				Komentar
				{#if settings.provider === 'native'}
					<span class="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
						({comments.length})
					</span>
				{/if}
			</h2>
		</div>

		{#if settings.provider === 'native'}
			{#if formState?.commentSuccess}
				<div
					role="status"
					class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300"
				>
					{formState.commentSuccess}
				</div>
			{/if}
			{#if formState?.commentError}
				<div
					role="alert"
					class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
				>
					{formState.commentError}
				</div>
			{/if}

			{#if comments.length > 0}
				<div class="divide-y divide-border rounded-xl border border-border bg-card">
					{#each comments as item (item.id)}
						<article class="space-y-1.5 p-4">
							<div class="flex items-baseline justify-between gap-2">
								<span class="text-xs font-semibold text-foreground">{item.authorName}</span>
								<time
									datetime={item.createdAt}
									class="text-[11px] text-muted-foreground tabular-nums"
								>
									{new Date(item.createdAt).toLocaleDateString('id-ID', {
										day: 'numeric',
										month: 'short',
										year: 'numeric'
									})}
								</time>
							</div>
							<p class="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
								{item.content}
							</p>
						</article>
					{/each}
				</div>
			{:else}
				<p class="text-xs text-muted-foreground">Belum ada komentar. Jadilah yang pertama berkomentar.</p>
			{/if}

			<form
				method="POST"
				action="?/submitComment"
				use:enhance={() => {
					submitting = true;
					return async ({ update }) => {
						await update();
						submitting = false;
						turnstileReset += 1;
					};
				}}
				class="space-y-4 rounded-xl border border-border bg-card p-5"
			>
				<input type="hidden" name="postId" value={postId} />
				<input type="hidden" name="postSlug" value={postSlug} />
				<div class="sr-only" aria-hidden="true">
					<label for="cmt-hp">Website</label>
					<input id="cmt-hp" type="text" name="website" tabindex="-1" autocomplete="off" />
				</div>

				<h3 class="text-sm font-semibold text-foreground">Tulis Komentar</h3>

				<div class="grid gap-3 sm:grid-cols-2">
					<div class="space-y-1">
						<Label for="cmt-name">Nama</Label>
						<Input id="cmt-name" name="authorName" required placeholder="Nama Anda" />
					</div>
					<div class="space-y-1">
						<Label for="cmt-email">Email (tidak dipublikasikan)</Label>
						<Input id="cmt-email" name="authorEmail" type="email" required placeholder="nama@email.com" />
					</div>
				</div>

				<div class="space-y-1">
					<Label for="cmt-content">Komentar</Label>
					<textarea
						id="cmt-content"
						name="content"
						rows={4}
						required
						placeholder="Tulis tanggapan atau pertanyaan Anda..."
						class="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					></textarea>
				</div>

				<Turnstile siteKey={turnstileSiteKey} resetKey={turnstileReset} />

				<Button type="submit" size="sm" disabled={submitting}>
					{submitting ? 'Mengirim...' : 'Kirim Komentar'}
				</Button>
			</form>
		{:else if settings.provider === 'giscus'}
			{#if settings.giscusRepo && settings.giscusRepoId && settings.giscusCategoryId}
				<div bind:this={embedHost}></div>
			{:else}
				<p class="text-xs text-muted-foreground">
					Konfigurasi Giscus belum lengkap di pengaturan komentar admin.
				</p>
			{/if}
		{:else if settings.provider === 'disqus'}
			{#if settings.disqusShortname}
				<div bind:this={embedHost}></div>
			{:else}
				<p class="text-xs text-muted-foreground">
					Shortname Disqus belum diisi di pengaturan komentar admin.
				</p>
			{/if}
		{/if}
	</section>
{/if}
