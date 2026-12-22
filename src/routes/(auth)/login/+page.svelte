<script lang="ts">
	import { enhance } from '$app/forms';
	import Turnstile from '#lib/components/shared/Turnstile.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Card,
		CardContent,
		CardDescription,
		CardFooter,
		CardHeader,
		CardTitle
	} from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let mode = $state<'login' | 'register'>('login');
	let submitting = $state(false);
	let turnstileReset = $state(0);

	$effect(() => {
		if (form?.mode === 'register') mode = 'register';
		else if (form?.mode === 'login') mode = 'login';
	});
</script>

<svelte:head>
	<title>{mode === 'login' ? 'Masuk' : 'Daftar Akun'} — {data.settings.siteName}</title>
</svelte:head>

<Card>
	<CardHeader>
		<div class="mb-2 grid grid-cols-2 rounded-lg border border-border bg-muted/40 p-1 text-xs">
			<button
				type="button"
				onclick={() => (mode = 'login')}
				class="rounded-md py-1.5 font-medium transition-colors {mode === 'login'
					? 'bg-background text-foreground shadow-xs'
					: 'text-muted-foreground hover:text-foreground'}"
			>
				Masuk
			</button>
			<button
				type="button"
				onclick={() => (mode = 'register')}
				class="rounded-md py-1.5 font-medium transition-colors {mode === 'register'
					? 'bg-background text-foreground shadow-xs'
					: 'text-muted-foreground hover:text-foreground'}"
			>
				Daftar Akun
			</button>
		</div>
		<CardTitle>
			<h1 class="text-xl font-semibold tracking-tight">
				{mode === 'login' ? 'Masuk ke Akun' : 'Buat Akun Pembeli'}
			</h1>
		</CardTitle>
		<CardDescription>
			{mode === 'login'
				? 'Masuk untuk mengakses riwayat pesanan atau dashboard.'
				: 'Daftar agar seluruh pesanan dan unduhan digital Anda tersimpan otomatis.'}
		</CardDescription>
	</CardHeader>

	<CardContent>
		{#if !data.configured}
			<p
				role="status"
				class="mb-4 rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground"
			>
				Supabase belum dikonfigurasi di <code class="text-foreground">.env</code>. Isi variabel
				Supabase untuk mengaktifkan login.
			</p>
		{/if}

		{#if form?.success}
			<p
				role="status"
				class="mb-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
			>
				{form.success}
			</p>
		{/if}

		<form
			method="POST"
			action={mode === 'login' ? '?/login' : '?/register'}
			class="space-y-4"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update();
					submitting = false;
					turnstileReset += 1;
				};
			}}
		>
			<div class="space-y-1.5">
				<Label for="email">Email</Label>
				<Input
					id="email"
					name="email"
					type="email"
					autocomplete="email"
					required
					value={form?.email ?? ''}
					placeholder="email@example.com"
				/>
			</div>

			<div class="space-y-1.5">
				<Label for="password">Password</Label>
				<Input
					id="password"
					name="password"
					type="password"
					autocomplete={mode === 'login' ? 'current-password' : 'new-password'}
					required
					minlength={6}
					placeholder={mode === 'login' ? 'Masukkan password' : 'Minimal 6 karakter'}
				/>
			</div>

			<Turnstile siteKey={data.turnstileSiteKey} resetKey={`${mode}-${turnstileReset}`} />

			{#if form?.error}
				<p
					role="alert"
					class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
				>
					{form.error}
				</p>
			{/if}

			<Button type="submit" class="w-full" disabled={submitting || !data.configured}>
				{submitting ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar Sekarang'}
			</Button>
		</form>
	</CardContent>

	<CardFooter class="justify-center">
		<a
			href="/"
			class="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
		>
			Kembali ke Public Website
		</a>
	</CardFooter>
</Card>
