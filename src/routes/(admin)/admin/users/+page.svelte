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
	<title>Users &amp; Access — Admin {data.settings.siteName}</title>
</svelte:head>

<div class="space-y-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Users &amp; Access</h1>
		<p class="text-sm text-muted-foreground">
			Kelola pengguna, role, dan hak akses berbasis permission di server.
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
			Role pengguna diperbarui.
		</p>
	{/if}

	<Card class="[--card-spacing:--spacing(6)]">
		<CardHeader class="border-b border-border pb-4">
			<CardTitle>Daftar Pengguna</CardTitle>
			<CardDescription>
				{#if data.configured}
					Setiap pengguna memiliki role yang menentukan permission di dashboard dan API.
				{:else}
					Hubungkan Supabase di <code class="text-foreground">.env</code> dan jalankan migration untuk
					mengelola pengguna nyata.
				{/if}
			</CardDescription>
		</CardHeader>

		<CardContent>
			{#if !data.configured}
				<p class="text-sm text-muted-foreground">
					Belum ada koneksi database. Jalankan file migration di
					<code class="rounded bg-muted px-1.5 py-0.5 text-foreground">supabase/migrations/</code>
					dan isi kredensial Supabase di <code class="text-foreground">.env</code>.
				</p>
			{:else if data.profiles.length === 0}
				<p class="text-sm text-muted-foreground">
					Belum ada pengguna terdaftar. Buat akun pertama melalui Supabase Auth lalu tetapkan role
					<code class="text-foreground">super_admin</code>.
				</p>
			{:else}
				<div class="divide-y divide-border">
					{#each data.profiles as profile (profile.id)}
						{@const currentRoleId = profile.user_roles[0]?.role_id ?? ''}
						{@const currentRoleName = profile.user_roles[0]?.roles?.name ?? 'Belum ada role'}
						<div
							class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
						>
							<div class="min-w-0 space-y-0.5">
								<div class="flex items-center gap-2">
									<span class="truncate text-sm font-medium text-foreground">
										{profile.full_name || profile.email}
									</span>
									<Badge variant="outline">{currentRoleName}</Badge>
								</div>
								{#if profile.full_name}
									<p class="truncate text-xs text-muted-foreground">{profile.email}</p>
								{/if}
							</div>

							<form method="POST" action="?/assignRole" use:enhance class="flex items-center gap-2">
								<input type="hidden" name="userId" value={profile.id} />
								<label for="role-{profile.id}" class="sr-only">Role untuk {profile.email}</label>
								<select
									id="role-{profile.id}"
									name="roleId"
									value={currentRoleId}
									class="h-8 rounded-md border border-input bg-background px-2.5 text-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
								>
									<option value="" disabled>Pilih role</option>
									{#each data.roles as role (role.id)}
										<option value={role.id}>{role.name}</option>
									{/each}
								</select>
								<Button type="submit" variant="outline" size="sm">Simpan</Button>
							</form>
						</div>
					{/each}
				</div>
			{/if}
		</CardContent>
	</Card>
</div>
