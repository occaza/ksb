<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		siteKey?: string;
		theme?: 'auto' | 'light' | 'dark';
		resetKey?: unknown;
	}

	let { siteKey = '', theme = 'auto', resetKey = 0 }: Props = $props();

	let containerEl: HTMLDivElement | undefined = $state();
	let token = $state('');
	let widgetId: string | null = null;

	type TurnstileGlobal = {
		render: (
			el: HTMLElement,
			opts: {
				sitekey: string;
				theme?: 'auto' | 'light' | 'dark';
				callback?: (t: string) => void;
				'expired-callback'?: () => void;
				'error-callback'?: () => void;
			}
		) => string;
		reset: (id: string) => void;
		remove: (id: string) => void;
	};

	function loadTurnstileScript(): Promise<TurnstileGlobal | null> {
		const w = window as unknown as {
			turnstile?: TurnstileGlobal;
			__kbTurnstilePromise?: Promise<TurnstileGlobal | null>;
		};
		if (w.turnstile) return Promise.resolve(w.turnstile);
		if (w.__kbTurnstilePromise) return w.__kbTurnstilePromise;

		w.__kbTurnstilePromise = new Promise((resolve) => {
			const existing = document.querySelector<HTMLScriptElement>(
				'script[data-kb-turnstile="true"]'
			);
			if (existing) {
				existing.addEventListener('load', () => resolve(w.turnstile ?? null), { once: true });
				existing.addEventListener('error', () => resolve(null), { once: true });
				return;
			}

			const script = document.createElement('script');
			script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
			script.async = true;
			script.defer = true;
			script.dataset.kbTurnstile = 'true';
			script.addEventListener('load', () => resolve(w.turnstile ?? null), { once: true });
			script.addEventListener('error', () => resolve(null), { once: true });
			document.head.appendChild(script);
		});

		return w.__kbTurnstilePromise;
	}

	onMount(() => {
		if (!siteKey || !containerEl) return;
		let cancelled = false;

		void loadTurnstileScript().then((api) => {
			if (cancelled || !api || !containerEl) return;
			widgetId = api.render(containerEl, {
				sitekey: siteKey,
				theme,
				callback: (t) => {
					token = t;
				},
				'expired-callback': () => {
					token = '';
				},
				'error-callback': () => {
					token = '';
				}
			});
		});

		return () => {
			cancelled = true;
			const w = window as unknown as { turnstile?: TurnstileGlobal };
			if (widgetId && w.turnstile) {
				try {
					w.turnstile.remove(widgetId);
				} catch {
					// Abaikan jika widget sudah terhapus dari DOM
				}
			}
			widgetId = null;
		};
	});

	$effect(() => {
		void resetKey;
		const w = typeof window !== 'undefined' ? (window as unknown as { turnstile?: TurnstileGlobal }) : null;
		if (widgetId && w?.turnstile) {
			token = '';
			try {
				w.turnstile.reset(widgetId);
			} catch {
				// Abaikan jika widget belum siap
			}
		}
	});
</script>

{#if siteKey}
	<div class="space-y-1">
		<div bind:this={containerEl}></div>
		<input type="hidden" name="cf-turnstile-response" value={token} />
	</div>
{/if}
