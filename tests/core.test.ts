/* eslint-disable @typescript-eslint/no-floating-promises */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findAdminNavBySlug } from '../src/lib/core/admin-nav.ts';
import { findModuleDefinition, MODULE_REGISTRY } from '../src/lib/core/module-registry.ts';
import { appSettingsSchema, DEFAULT_APP_SETTINGS } from '../src/lib/schemas/app-settings.ts';
import {
	analyticsSettingsSchema,
	DEFAULT_ANALYTICS_SETTINGS
} from '../src/lib/schemas/analytics.ts';
import { navItemInputSchema, pageInputSchema } from '../src/lib/schemas/content.ts';
import { blogPostInputSchema } from '../src/lib/schemas/blog.ts';
import {
	commentInputSchema,
	commentSettingsSchema,
	DEFAULT_COMMENT_SETTINGS
} from '../src/lib/schemas/comment.ts';
import {
	checkoutInputSchema,
	DEFAULT_STORE_SETTINGS,
	formatStorePrice,
	getEffectiveProductPrice,
	hasActiveDiscount,
	isDigitalDeliveryUnlocked,
	productInputSchema,
	storeSettingsSchema
} from '../src/lib/schemas/store.ts';
import {
	DEFAULT_SYSTEM_TAXONOMIES,
	taxonomyInputSchema,
	termInputSchema
} from '../src/lib/schemas/taxonomy.ts';
import {
	buildNodeInlineStyle,
	buildTreeResponsiveCss,
	resolveNodeStylesForDevice
} from '../src/lib/builder/styles.ts';
import {
	canRedo,
	canUndo,
	createHistory,
	pushHistory,
	redoHistory,
	undoHistory
} from '../src/lib/builder/history.ts';
import {
	createColumnsContainer,
	duplicateNode,
	findNodeById,
	getMaxTreeDepth,
	insertNode,
	moveNodeToTarget,
	removeNode
} from '../src/lib/builder/tree.ts';
import {
	createFooterPresetTree,
	createHeaderPresetTree,
	createNodeFromWidget,
	FOOTER_PRESETS,
	getWidgetDefinition,
	HEADER_PRESETS,
	listWidgetDefinitions
} from '../src/lib/builder/widget-registry.ts';
import { BUILDER_ICON_META } from '../src/lib/builder/icon-meta.ts';
import { clonePresetPageTree } from '../src/lib/builder/presets/importer.ts';
import { listIndustryPresets, listPresetCategories } from '../src/lib/builder/presets/registry.ts';
import { builderNodeSchema, builderTreeSchema } from '../src/lib/schemas/builder.ts';
import { industryPresetSchema } from '../src/lib/schemas/preset.ts';
import { ACCENT_PRESETS, findAccentPreset } from '../src/lib/themes/accent-presets.ts';
import { DEFAULT_THEME_TOKENS, themeTokensSchema } from '../src/lib/themes/design-tokens.ts';
import { DEFAULT_SEO_SETTINGS, seoSettingsSchema } from '../src/lib/schemas/seo.ts';
import { sanitizeBlogHtml } from '../src/lib/server/sanitize.ts';
import {
	ALLOWED_MEDIA_TYPES,
	MAX_MEDIA_BYTES,
	uploadMedia
} from '../src/lib/server/media-store.ts';
import { extractHeadingsAndInjectIds } from '../src/lib/utils/blog-headings.ts';

describe('appSettingsSchema', () => {
	it('accepts default settings', () => {
		const parsed = appSettingsSchema.safeParse(DEFAULT_APP_SETTINGS);
		assert.equal(parsed.success, true);
	});

	it('rejects empty siteName and unknown accentPreset', () => {
		const parsed = appSettingsSchema.safeParse({
			...DEFAULT_APP_SETTINGS,
			siteName: '   ',
			accentPreset: 'neon-pink'
		});
		assert.equal(parsed.success, false);
	});
});

describe('content schemas', () => {
	it('accepts valid page slug and status', () => {
		const parsed = pageInputSchema.safeParse({
			slug: 'tentang-kami',
			title: 'Tentang Kami',
			content: 'Profil singkat.',
			seoDescription: 'Deskripsi.',
			status: 'published'
		});
		assert.equal(parsed.success, true);
	});

	it('rejects invalid page slug', () => {
		const parsed = pageInputSchema.safeParse({
			slug: 'Tentang Kami!',
			title: 'Tentang Kami',
			content: '',
			seoDescription: '',
			status: 'draft'
		});
		assert.equal(parsed.success, false);
	});

	it('rejects unsafe javascript: navigation URLs', () => {
		const parsed = navItemInputSchema.safeParse({
			location: 'header',
			label: 'XSS',
			href: 'javascript:alert(1)',
			sortOrder: 1,
			isVisible: true
		});
		assert.equal(parsed.success, false);
	});

	it('validates blog post input and rejects unsafe cover image URLs', () => {
		const valid = blogPostInputSchema.safeParse({
			slug: 'rilis-pertama',
			title: 'Rilis Pertama',
			excerpt: 'Ringkasan',
			content: 'Isi artikel lengkap.',
			coverImageUrl: 'https://example.com/cover.png',
			status: 'published'
		});
		assert.equal(valid.success, true);

		const invalid = blogPostInputSchema.safeParse({
			slug: 'rilis-pertama',
			title: 'Rilis Pertama',
			excerpt: '',
			content: 'Isi artikel.',
			coverImageUrl: 'javascript:alert(1)',
			status: 'draft'
		});
		assert.equal(invalid.success, false);
	});
});

describe('core registry and presets', () => {
	it('has unique module IDs', () => {
		const ids = MODULE_REGISTRY.map((m) => m.id);
		assert.equal(new Set(ids).size, ids.length);
		assert.ok(findModuleDefinition('content')?.canDisable);
		assert.equal(findModuleDefinition('users')?.canDisable, false);
	});

	it('falls back to neutral preset on unknown ID', () => {
		assert.equal(findAccentPreset('unknown').id, 'neutral');
	});

	it('resolves known admin nav slugs', () => {
		assert.equal(findAdminNavBySlug('media')?.href, '/admin/media');
		assert.equal(findAdminNavBySlug('builder')?.href, '/admin/builder');
		assert.equal(findAdminNavBySlug('nonexistent'), undefined);
	});
});

describe('security guards', () => {
	it('strips scripts, event handlers, and javascript: URLs from blog HTML', () => {
		const dirty =
			'<p onclick="alert(1)">Halo</p><script>alert(1)</script><a href="javascript:alert(1)">klik</a><a href="https://example.com">ok</a>';
		const clean = sanitizeBlogHtml(dirty);
		assert.equal(clean.includes('<script'), false);
		assert.equal(clean.includes('onclick'), false);
		assert.equal(clean.includes('javascript:'), false);
		assert.equal(clean.includes('rel="noopener noreferrer"'), true);
	});

	it('rejects SVG uploads and oversized files', async () => {
		assert.equal(ALLOWED_MEDIA_TYPES.has('image/svg+xml'), false);
		const svg = new File(['<svg onload="alert(1)"></svg>'], 'evil.svg', {
			type: 'image/svg+xml'
		});
		const dummyLocals = {
			supabase: null,
			isSupabaseConfigured: false,
			user: null,
			roles: [],
			permissions: []
		} as unknown as App.Locals;

		await assert.rejects(() => uploadMedia(svg, 'evil', dummyLocals), /Tipe file tidak didukung/);

		const big = new File([new Uint8Array(MAX_MEDIA_BYTES + 1)], 'big.png', { type: 'image/png' });
		await assert.rejects(() => uploadMedia(big, 'big', dummyLocals), /maksimal 5 MB/);
	});

	it('extracts unique heading IDs for blog table of contents', () => {
		const input = '<h2>Pendahuluan</h2><p>Isi</p><h3>Detail</h3><h2>Pendahuluan</h2>';
		const { html, headings } = extractHeadingsAndInjectIds(input);
		assert.deepEqual(headings, [
			{ id: 'pendahuluan', text: 'Pendahuluan', level: 2 },
			{ id: 'detail', text: 'Detail', level: 3 },
			{ id: 'pendahuluan-2', text: 'Pendahuluan', level: 2 }
		]);
		assert.equal(html.includes('id="pendahuluan-2"'), true);
	});

	it('validates analytics tracking IDs and rejects script injection', () => {
		assert.equal(analyticsSettingsSchema.safeParse(DEFAULT_ANALYTICS_SETTINGS).success, true);

		const valid = analyticsSettingsSchema.safeParse({
			gaMeasurementId: 'G-ABC12345',
			googleAdsId: 'AW-123456789',
			googleAdsenseClientId: 'ca-pub-1234567890123456',
			gtmContainerId: 'GTM-ABCD12',
			metaPixelId: '123456789012345',
			adSlotBlogList: '1234567890',
			adSlotPostTop: '2345678901',
			adSlotPostSidebar: '3456789012',
			adSlotPostBottom: '4567890123'
		});
		assert.equal(valid.success, true);

		const invalidSlot = analyticsSettingsSchema.safeParse({
			...DEFAULT_ANALYTICS_SETTINGS,
			adSlotPostTop: 'abc-not-digits'
		});
		assert.equal(invalidSlot.success, false);

		const xss = analyticsSettingsSchema.safeParse({
			...DEFAULT_ANALYTICS_SETTINGS,
			gaMeasurementId: 'G-123<script>alert(1)</script>'
		});
		assert.equal(xss.success, false);
	});
});

describe('Phase 1 hybrid visual builder engine', () => {
	it('registers container and all 9 basic widgets with valid defaults', () => {
		const widgets = listWidgetDefinitions();
		const types = new Set(widgets.map((w) => w.type));
		for (const required of [
			'container',
			'heading',
			'text_editor',
			'image',
			'button',
			'icon',
			'divider',
			'spacer',
			'video',
			'html'
		]) {
			assert.equal(types.has(required), true, `Missing widget ${required}`);
		}
	});

	it('supports nested container tree operations and validates schema', () => {
		const rootContainer = createNodeFromWidget('container');
		const childContainer = createNodeFromWidget('container');
		const heading = createNodeFromWidget('heading');

		let tree = insertNode([], null, rootContainer);
		tree = insertNode(tree, rootContainer.id, childContainer);
		tree = insertNode(tree, childContainer.id, heading);

		assert.equal(getMaxTreeDepth(tree), 3);
		assert.equal(findNodeById(tree, heading.id)?.type, 'heading');

		const dup = duplicateNode(tree, childContainer.id);
		assert.ok(dup.duplicatedId);
		assert.equal(dup.tree[0].children.length, 2);

		const parsed = builderTreeSchema.safeParse(dup.tree);
		assert.equal(parsed.success, true);

		const cleaned = removeNode(dup.tree, dup.duplicatedId);
		assert.equal(cleaned[0].children.length, 1);
	});

	it('creates auto-responsive multi-column container with exact child columns', () => {
		const threeCols = createColumnsContainer(3);
		assert.equal(threeCols.type, 'container');
		assert.equal(threeCols.styles.display, 'grid');
		assert.equal(threeCols.children.length, 3);
		assert.equal(builderTreeSchema.safeParse([threeCols]).success, true);

		const clamped = createColumnsContainer(12);
		assert.equal(clamped.children.length, 6);
	});

	it('sanitizes CSS values in buildNodeInlineStyle', () => {
		const safe = buildNodeInlineStyle({
			display: 'flex',
			gap: '1rem',
			backgroundColor: '#ffffff',
			backgroundImage: 'javascript:alert(1)',
			color: 'red; position: fixed'
		});
		assert.equal(safe.includes('display: flex'), true);
		assert.equal(safe.includes('gap: 1rem'), true);
		assert.equal(safe.includes('javascript:'), false);
		assert.equal(safe.includes('position: fixed'), false);
	});
});

describe('Phase 1 industry presets foundation', () => {
	it('validates all registered industry presets and categories', () => {
		const cats = listPresetCategories();
		const presets = listIndustryPresets();
		assert.ok(cats.length >= 6);
		assert.ok(presets.length >= 4);

		for (const preset of presets) {
			const parsed = industryPresetSchema.safeParse(preset);
			assert.equal(parsed.success, true, `Preset ${preset.id} harus valid`);
		}
	});

	it('clones preset homepage tree with fresh IDs without mutating master preset', () => {
		const presets = listIndustryPresets('company-profile');
		assert.ok(presets.length >= 1);
		const master = presets[0];
		const cloned = clonePresetPageTree(master);

		assert.equal(cloned.length, master.pages[0].documentTree.length);
		assert.notEqual(cloned[0].id, master.pages[0].documentTree[0].id);
		assert.equal(builderTreeSchema.safeParse(cloned).success, true);
	});
});

describe('Modular taxonomy schemas', () => {
	it('validates default system taxonomies and custom taxonomy input', () => {
		assert.equal(DEFAULT_SYSTEM_TAXONOMIES.length, 2);
		for (const tax of DEFAULT_SYSTEM_TAXONOMIES) {
			const parsed = taxonomyInputSchema.safeParse(tax);
			assert.equal(parsed.success, true);
		}

		const custom = taxonomyInputSchema.safeParse({
			slug: 'seri_tutorial',
			name: 'Seri Tutorial',
			hierarchical: true,
			objectTypes: ['post', 'page']
		});
		assert.equal(custom.success, true);

		const invalid = taxonomyInputSchema.safeParse({
			slug: 'Invalid Slug!',
			name: ''
		});
		assert.equal(invalid.success, false);
	});

	it('validates term input including hex color and parentId', () => {
		const validTerm = termInputSchema.safeParse({
			taxonomySlug: 'category',
			slug: 'rilis-produk',
			name: 'Rilis Produk',
			color: '#2563eb'
		});
		assert.equal(validTerm.success, true);

		const badColor = termInputSchema.safeParse({
			taxonomySlug: 'category',
			slug: 'rilis-produk',
			name: 'Rilis Produk',
			color: 'not-a-color'
		});
		assert.equal(badColor.success, false);
	});
});

describe('Phase 2 visual builder UX engine', () => {
	it('supports undo and redo history snapshots cleanly', () => {
		const initial = [createNodeFromWidget('heading')];
		let hist = createHistory(initial);
		assert.equal(canUndo(hist), false);
		assert.equal(canRedo(hist), false);

		const second = insertNode(hist.present, null, createNodeFromWidget('button'));
		hist = pushHistory(hist, second);
		assert.equal(hist.present.length, 2);
		assert.equal(canUndo(hist), true);

		hist = undoHistory(hist);
		assert.equal(hist.present.length, 1);
		assert.equal(canRedo(hist), true);

		hist = redoHistory(hist);
		assert.equal(hist.present.length, 2);
	});

	it('moves nodes between containers safely and blocks self-descendant drops', () => {
		const c1 = createNodeFromWidget('container');
		const c2 = createNodeFromWidget('container');
		const h = createNodeFromWidget('heading');
		let tree = insertNode([c1, c2], c1.id, h);

		tree = moveNodeToTarget(tree, h.id, c2.id);
		assert.equal(findNodeById(tree, c1.id)?.children.length, 0);
		assert.equal(findNodeById(tree, c2.id)?.children.length, 1);

		// Dropping a container into itself must be a no-op
		const unchanged = moveNodeToTarget(tree, c2.id, c2.id);
		assert.equal(unchanged.length, 2);
	});

	it('resolves device responsive styles and generates scoped media query CSS', () => {
		const node = createNodeFromWidget('heading');
		node.styles.fontSize = '2rem';
		node.responsive = {
			tablet: { fontSize: '1.5rem' },
			mobile: { fontSize: '1.25rem' }
		};

		assert.equal(resolveNodeStylesForDevice(node, 'desktop').fontSize, '2rem');
		assert.equal(resolveNodeStylesForDevice(node, 'tablet').fontSize, '1.5rem');
		assert.equal(resolveNodeStylesForDevice(node, 'mobile').fontSize, '1.25rem');

		const css = buildTreeResponsiveCss([node]);
		assert.equal(css.includes('@media (max-width: 1023px)'), true);
		assert.equal(css.includes('@media (max-width: 639px)'), true);
		assert.equal(css.includes('1.25rem'), true);

		const gridNode = createNodeFromWidget('container');
		gridNode.styles = { display: 'grid', gridColumns: 'repeat(3, minmax(0, 1fr))' };
		gridNode.responsive = {
			tablet: { gridColumns: 'repeat(2, minmax(0, 1fr))' },
			mobile: { gridColumns: '1fr' }
		};
		const gridCss = buildTreeResponsiveCss([gridNode]);
		assert.ok(gridCss.includes('grid-template-columns: repeat(2, minmax(0, 1fr)) !important'));
		assert.ok(gridCss.includes('grid-template-columns: 1fr !important'));
	});

	it('provides expanded icon library and registers all content widgets including hero and slider', () => {
		assert.ok(BUILDER_ICON_META.length >= 40);
		const contentTypes = [
			'icon_box',
			'image_box',
			'testimonial',
			'counter',
			'progress_bar',
			'accordion',
			'tabs',
			'gallery',
			'hero',
			'slider'
		];
		for (const type of contentTypes) {
			const node = createNodeFromWidget(type);
			assert.equal(node.type, type);
			assert.equal(builderTreeSchema.safeParse([node]).success, true);
		}
	});

	it('duplicates proxy-wrapped nodes cleanly without DataCloneError', () => {
		const raw = createNodeFromWidget('container');
		const proxied = new Proxy(raw, {});
		const res = duplicateNode([proxied], raw.id);
		assert.equal(res.tree.length, 2);
		assert.ok(res.duplicatedId);
		assert.notEqual(res.duplicatedId, raw.id);
	});

	it('validates expanded accent presets and theme design tokens', () => {
		assert.ok(ACCENT_PRESETS.length >= 8);
		assert.equal(findAccentPreset('blue').id, 'blue');
		assert.equal(themeTokensSchema.safeParse(DEFAULT_THEME_TOKENS).success, true);
		assert.equal(
			themeTokensSchema.safeParse({
				fontPreset: 'serif',
				radiusPreset: 'rounded',
				containerWidth: 'full'
			}).success,
			true
		);
	});

	it('validates SEO settings and rejects invalid canonical URLs', () => {
		assert.equal(seoSettingsSchema.safeParse(DEFAULT_SEO_SETTINGS).success, true);

		const valid = seoSettingsSchema.safeParse({
			canonicalBaseUrl: 'https://karsabuilder.id/',
			defaultOgImageUrl: '/uploads/og.png',
			twitterHandle: '@karsabuilder',
			robotsIndex: true,
			googleSiteVerification: 'abc123_XYZ',
			organizationName: 'KarsaBuilder',
			enableJsonLd: true
		});
		assert.equal(valid.success, true);
		if (valid.success) {
			assert.equal(valid.data.canonicalBaseUrl, 'https://karsabuilder.id');
		}

		const invalid = seoSettingsSchema.safeParse({
			canonicalBaseUrl: 'javascript:alert(1)'
		});
		assert.equal(invalid.success, false);
	});

	it('builds valid theme widgets and default header/footer trees', () => {
		for (const type of ['site_brand', 'nav_menu', 'theme_toggle', 'account_menu', 'search_box', 'announcement_ticker', 'cart_button']) {
			const node = createNodeFromWidget(type);
			assert.equal(node.type, type);
			assert.equal(builderTreeSchema.safeParse([node]).success, true);
		}

		const hiddenNode = createNodeFromWidget('nav_menu');
		hiddenNode.responsive = { hideOnDesktop: true, hideOnMobile: true };
		const css = buildTreeResponsiveCss([hiddenNode]);
		assert.ok(css.includes('@media (min-width: 1024px)'));
		assert.ok(css.includes('@media (max-width: 639px)'));
		assert.ok(css.includes('display: none !important'));

		assert.equal(HEADER_PRESETS.length, 4);
		for (const preset of HEADER_PRESETS) {
			const headerTree = createHeaderPresetTree(preset.id);
			assert.equal(builderTreeSchema.safeParse(headerTree).success, true);
			assert.ok(headerTree.length >= 1);
		}
		assert.equal(FOOTER_PRESETS.length, 3);
		for (const preset of FOOTER_PRESETS) {
			const footerTree = createFooterPresetTree(preset.id);
			assert.equal(builderTreeSchema.safeParse(footerTree).success, true);
			assert.ok(footerTree.length >= 1);
		}
	});

	it('registers optional store module and validates store schemas', () => {
		const storeMod = findModuleDefinition('store');
		assert.ok(storeMod);
		assert.equal(storeMod.defaultEnabled, false);
		assert.equal(storeMod.canDisable, true);

		const prod = productInputSchema.safeParse({
			title: 'Kopi Arabika',
			slug: 'kopi-arabika',
			price: 85000,
			salePrice: 70000,
			stock: 15,
			productType: 'physical',
			status: 'published'
		});
		assert.equal(prod.success, true);
		if (prod.success) {
			assert.equal(getEffectiveProductPrice(prod.data), 70000);
		}
		assert.equal(getEffectiveProductPrice({ price: 85000, salePrice: 0 }), 85000);
		assert.equal(getEffectiveProductPrice({ price: 85000, salePrice: null }), 85000);
		assert.equal(hasActiveDiscount({ price: 85000, salePrice: 0 }), false);
		assert.equal(hasActiveDiscount({ price: 85000, salePrice: 70000 }), true);
		assert.equal(
			productInputSchema.safeParse({
				title: 'Ebook SvelteKit',
				slug: 'ebook-sveltekit',
				price: 99000,
				productType: 'digital',
				digitalUrl: 'https://example.com/ebook.pdf',
				digitalDeliveryText: 'Kode akses: SVELTE2026',
				status: 'published'
			}).success,
			true
		);
		assert.equal(
			productInputSchema.safeParse({
				title: 'Rekomendasi Laptop',
				slug: 'rekomendasi-laptop',
				price: 12000000,
				productType: 'affiliate',
				externalUrl: 'https://tokopedia.com/contoh',
				externalButtonLabel: 'Beli di Tokopedia',
				status: 'published'
			}).success,
			true
		);
		assert.ok(formatStorePrice(70000, DEFAULT_STORE_SETTINGS).startsWith('Rp'));
		assert.equal(storeSettingsSchema.safeParse(DEFAULT_STORE_SETTINGS).success, true);
		assert.equal(
			checkoutInputSchema.safeParse({
				customerName: 'Budi',
				customerEmail: 'budi@example.com',
				customerPhone: '08123456789',
				shippingAddress: 'Jl. Merdeka No. 10, Jakarta',
				paymentMethod: 'bank_transfer'
			}).success,
			true
		);
		assert.equal(isDigitalDeliveryUnlocked('pending'), false);
		assert.equal(isDigitalDeliveryUnlocked('cancelled'), false);
		assert.equal(isDigitalDeliveryUnlocked('paid'), true);
		assert.equal(isDigitalDeliveryUnlocked('completed'), true);
	});

	it('validates hybrid blog comment settings and comment input', () => {
		assert.equal(commentSettingsSchema.safeParse(DEFAULT_COMMENT_SETTINGS).success, true);
		assert.equal(
			commentSettingsSchema.safeParse({
				provider: 'giscus',
				giscusRepo: 'karsabuilder/site',
				giscusRepoId: 'R_kgDO123',
				giscusCategory: 'General',
				giscusCategoryId: 'DIC_kwDO123'
			}).success,
			true
		);
		assert.equal(
			commentSettingsSchema.safeParse({
				provider: 'disqus',
				disqusShortname: 'karsa-blog'
			}).success,
			true
		);
		assert.equal(
			commentSettingsSchema.safeParse({
				provider: 'disqus',
				disqusShortname: 'invalid script!'
			}).success,
			false
		);
		assert.equal(
			commentInputSchema.safeParse({
				postId: 'post-1',
				authorName: 'Siti',
				authorEmail: 'siti@example.com',
				content: 'Artikel yang sangat membantu!'
			}).success,
			true
		);
	});

	it('registers conversion and interactive widgets with valid default schemas', () => {
		const expectedTypes = [
			'price_table',
			'countdown',
			'contact_form',
			'team_member',
			'message_box',
			'social_icons',
			'map',
			'banner_grid',
			'lightbox',
			'video_button',
			'scroll_to',
			'hotspot'
		];
		for (const type of expectedTypes) {
			const def = getWidgetDefinition(type);
			assert.ok(def, `Widget ${type} harus terdaftar`);
			const node = createNodeFromWidget(type);
			assert.equal(builderNodeSchema.safeParse(node).success, true);
			assert.equal(def.settingsSchema.safeParse(node.settings).success, true);
		}
	});

	it('accepts aulaa payment method in checkoutInputSchema', () => {
		const valid = checkoutInputSchema.safeParse({
			customerName: 'Budi Santoso',
			customerEmail: 'budi@example.com',
			customerPhone: '08123456789',
			paymentMethod: 'aulaa'
		});
		assert.equal(valid.success, true);

		const invalid = checkoutInputSchema.safeParse({
			customerName: 'Budi Santoso',
			customerEmail: 'budi@example.com',
			customerPhone: '08123456789',
			paymentMethod: 'unknown_gateway'
		});
		assert.equal(invalid.success, false);
	});

	it('builds valid default professional trees for homepage, header, and footer', async () => {
		const { getDefaultBuilderTree } = await import('../src/lib/builder/widget-registry.ts');
		for (const docId of ['homepage', 'global:header', 'global:footer']) {
			const tree = getDefaultBuilderTree(docId);
			assert.ok(Array.isArray(tree) && tree.length > 0, `${docId} default harus terisi`);
			for (const node of tree) {
				assert.equal(builderNodeSchema.safeParse(node).success, true);
			}
		}
		assert.equal(getDefaultBuilderTree('page:custom'), null);
	});
});
