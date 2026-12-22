<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		Activity,
		BarChart3,
		Blocks,
		ChevronDown,
		ExternalLink,
		FileText,
		Image,
		LayoutDashboard,
		LayoutTemplate,
		Menu,
		Newspaper,
		Package,
		Palette,
		PanelLeftClose,
		PanelLeftOpen,
		Settings,
		ShoppingBag,
		Users,
		X
	} from 'lucide-svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import ThemeToggle from '#lib/components/shared/theme-toggle.svelte';
	import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS, type AdminNavItem } from '#lib/core/admin-nav.js';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let mobileNavOpen = $state(false);
	let sidebarCollapsed = $state(false);
	let submenuOverrides = $state<Record<string, boolean>>({});
	let lastNavPath = '';

	$effect(() => {
		const currentPath = page.url.pathname;
		if (currentPath !== lastNavPath) {
			lastNavPath = currentPath;
			submenuOverrides = {};
		}
	});

	function toggleSubmenu(slug: string, currentlyExpanded: boolean) {
		submenuOverrides = {
			...submenuOverrides,
			[slug]: !currentlyExpanded
		};
	}

	onMount(() => {
		try {
			sidebarCollapsed = localStorage.getItem('kb-admin-sidebar-collapsed') === '1';
		} catch {
			sidebarCollapsed = false;
		}
	});

	function toggleSidebarCollapsed() {
		sidebarCollapsed = !sidebarCollapsed;
		try {
			localStorage.setItem('kb-admin-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
		} catch {
			// Ignore storage errors
		}
	}

	const iconMap: Record<string, typeof LayoutDashboard> = {
		'': LayoutDashboard,
		builder: LayoutTemplate,
		content: FileText,
		blog: Newspaper,
		media: Image,
		products: Package,
		store: ShoppingBag,
		analytics: BarChart3,
		appearance: Palette,
		modules: Blocks,
		users: Users,
		settings: Settings,
		system: Activity
	};

	let visibleNavItems = $derived(
		ADMIN_NAV_ITEMS.filter(
			(item) => !item.moduleId || (page.data.moduleStates?.[item.moduleId] ?? true)
		)
	);

	let groupedNav = $derived(
		ADMIN_NAV_GROUPS.map((g) => ({
			...g,
			items: visibleNavItems.filter((item) => item.group === g.id)
		})).filter((g) => g.items.length > 0)
	);

	function isNavSectionActive(item: AdminNavItem): boolean {
		if (page.url.pathname === item.href) return true;
		if (item.href !== '/admin' && page.url.pathname.startsWith(`${item.href}/`)) return true;
		return Boolean(
			item.children?.some((child) => {
				const base = child.href.split('?')[0];
				return page.url.pathname === base || page.url.pathname.startsWith(`${base}/`);
			})
		);
	}

	let isBuilderRoute = $derived(page.url.pathname.startsWith('/admin/builder'));

	let currentItem = $derived(
		ADMIN_NAV_ITEMS.find(
			(item) =>
				item.href === page.url.pathname ||
				(item.href !== '/admin' && page.url.pathname.startsWith(`${item.href}/`))
		) ?? ADMIN_NAV_ITEMS[0]
	);

	function isChildActive(href: string): boolean {
		const [path, query] = href.split('?');
		if (page.url.pathname !== path) return false;
		if (!query) return !page.url.search;
		return page.url.search === `?${query}`;
	}

	function closeMobileNav() {
		mobileNavOpen = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && mobileNavOpen) {
			mobileNavOpen = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex min-h-dvh bg-background text-foreground">
	{#if mobileNavOpen}
		<button
			type="button"
			aria-label="Tutup menu navigasi"
			onclick={closeMobileNav}
			class="fixed inset-0 z-30 bg-foreground/20 lg:hidden"
		></button>
	{/if}

	<aside
		aria-label="Navigasi Admin"
		class={cn(
			'fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-150 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
			sidebarCollapsed ? 'w-60 lg:w-16' : 'w-60',
			mobileNavOpen ? 'translate-x-0' : 'max-lg:-translate-x-full'
		)}
	>
		<div
			class={cn(
				'flex h-14 items-center border-b border-sidebar-border',
				sidebarCollapsed ? 'justify-between px-4 lg:justify-center lg:px-2' : 'justify-between px-4'
			)}
		>
			<a
				href="/admin"
				class={cn('truncate text-sm font-semibold tracking-tight', sidebarCollapsed && 'lg:hidden')}
				onclick={closeMobileNav}
			>
				{page.data.settings?.siteName ?? 'KarsaBuilder'}
			</a>
			<Button
				variant="ghost"
				size="icon-sm"
				onclick={toggleSidebarCollapsed}
				aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
				title={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
				class="hidden lg:inline-flex"
			>
				{#if sidebarCollapsed}
					<PanelLeftOpen class="size-4" aria-hidden="true" />
				{:else}
					<PanelLeftClose class="size-4" aria-hidden="true" />
				{/if}
			</Button>
			<Button
				variant="ghost"
				size="icon-sm"
				onclick={closeMobileNav}
				aria-label="Tutup sidebar"
				class="lg:hidden"
			>
				<X class="size-4" aria-hidden="true" />
			</Button>
		</div>

		<nav class="flex-1 space-y-4 overflow-y-auto p-3">
			{#each groupedNav as group, groupIdx (group.id)}
				<div class="space-y-1">
					{#if !sidebarCollapsed}
						<p class="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground/80">
							{group.label}
						</p>
					{:else if groupIdx > 0}
						<div class="mx-2 my-1.5 border-t border-sidebar-border"></div>
					{/if}

					{#each group.items as item (item.href)}
						{@const isSectionActive = isNavSectionActive(item)}
						{@const hasChildren = Boolean(item.children && item.children.length > 0)}
						{@const isExpanded = hasChildren && (submenuOverrides[item.slug] ?? isSectionActive)}
						{@const Icon = iconMap[item.slug] ?? LayoutDashboard}
						<div>
							{#if hasChildren && !sidebarCollapsed}
								<button
									type="button"
									aria-expanded={isExpanded}
									onclick={() => toggleSubmenu(item.slug, isExpanded)}
									class={cn(
										'flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
										isSectionActive
											? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
											: 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
									)}
								>
									<span class="flex min-w-0 items-center gap-2.5">
										<Icon class="size-4 shrink-0" aria-hidden="true" />
										<span class="truncate">{item.label}</span>
									</span>
									<ChevronDown
										class={cn('size-3.5 shrink-0 transition-transform', isExpanded && 'rotate-180')}
										aria-hidden="true"
									/>
								</button>
							{:else}
								<a
									href={item.href}
									onclick={closeMobileNav}
									title={sidebarCollapsed ? item.label : undefined}
									aria-current={page.url.pathname === item.href ? 'page' : undefined}
									class={cn(
										'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
										sidebarCollapsed && 'lg:justify-center lg:px-2',
										isSectionActive
											? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
											: 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
									)}
								>
									<Icon class="size-4 shrink-0" aria-hidden="true" />
									<span class={cn('truncate', sidebarCollapsed && 'lg:hidden')}>{item.label}</span>
								</a>
							{/if}

							{#if hasChildren && isExpanded && !sidebarCollapsed}
								<div class="mt-1 ml-4 space-y-0.5 border-l border-sidebar-border pl-2.5">
									{#each item.children ?? [] as child (child.href)}
										{@const childActive = isChildActive(child.href)}
										<a
											href={child.href}
											onclick={closeMobileNav}
											aria-current={childActive ? 'page' : undefined}
											class={cn(
												'block rounded-md px-2.5 py-1.5 text-xs transition-colors',
												childActive
													? 'bg-sidebar-accent/80 font-medium text-sidebar-accent-foreground'
													: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
											)}
										>
											{child.label}
										</a>
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/each}
		</nav>

		<div class="border-t border-sidebar-border p-3">
			<a
				href="/"
				target="_blank"
				rel="noopener noreferrer"
				title={sidebarCollapsed ? 'Public Website' : undefined}
				class={cn(
					'flex items-center justify-between rounded-md px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
					sidebarCollapsed && 'lg:justify-center lg:px-2'
				)}
			>
				<span class={cn(sidebarCollapsed && 'lg:hidden')}>Public Website</span>
				<ExternalLink class="size-3.5 shrink-0" aria-hidden="true" />
			</a>
		</div>
	</aside>

	<div class="flex min-w-0 flex-1 flex-col">
		<header
			class="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4 sm:px-6"
		>
			<div class="flex items-center gap-3">
				<Button
					variant="ghost"
					size="icon-sm"
					onclick={() => (mobileNavOpen = true)}
					aria-label="Buka menu navigasi"
					aria-expanded={mobileNavOpen}
					class="lg:hidden"
				>
					<Menu class="size-4" aria-hidden="true" />
				</Button>
				<span class="text-sm font-medium text-foreground lg:hidden">{currentItem.label}</span>
			</div>

			<div class="flex items-center gap-2">
				{#if page.data.auth?.userEmail}
					<span class="hidden text-xs text-muted-foreground sm:inline">
						{page.data.auth.userEmail}
					</span>
					<form method="POST" action="/logout">
						<Button type="submit" variant="ghost" size="sm">Keluar</Button>
					</form>
				{:else}
					<Button variant="ghost" size="sm" href="/login">Masuk</Button>
				{/if}
				<ThemeToggle />
			</div>
		</header>

		<main class={cn('flex-1', isBuilderRoute ? 'p-0' : 'p-4 sm:p-6')}>
			<div class={cn(isBuilderRoute ? 'w-full max-w-none' : 'mx-auto max-w-5xl space-y-6')}>
				{#if page.data.auth && !page.data.auth.configured}
					<p
						role="status"
						class={cn(
							'rounded-md border border-border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground',
							isBuilderRoute && 'mx-4 mt-2'
						)}
					>
						Mode pengembangan: autentikasi Supabase belum dikonfigurasi di <code
							class="text-foreground"
						>
							.env
						</code>.
					</p>
				{/if}
				{@render children()}
			</div>
		</main>
	</div>
</div>
