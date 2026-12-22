<script lang="ts">
	import { Moon, Sun } from 'lucide-svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let isDark = $state(
		typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
	);

	function toggleTheme() {
		const next = !document.documentElement.classList.contains('dark');
		document.documentElement.classList.toggle('dark', next);
		isDark = next;
		try {
			localStorage.setItem('theme', next ? 'dark' : 'light');
		} catch {
			// Ignore storage access errors
		}
	}
</script>

<Button
	variant="ghost"
	size="icon"
	onclick={toggleTheme}
	aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
	title={isDark ? 'Mode terang' : 'Mode gelap'}
	class="size-11 sm:size-8"
>
	{#if isDark}
		<Sun class="size-4" aria-hidden="true" />
	{:else}
		<Moon class="size-4" aria-hidden="true" />
	{/if}
</Button>
