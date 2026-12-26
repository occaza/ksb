import { z } from 'zod';
import type { BuilderNode, NodeStyleConfig } from '#lib/builder/types.js';

const contactFormFieldSchema = z.object({
	id: z.string().trim().min(1).max(60),
	label: z.string().trim().min(1).max(120),
	type: z.enum(['text', 'email', 'tel', 'number', 'textarea', 'select', 'checkbox']).default('text'),
	placeholder: z.string().max(160).default(''),
	required: z.boolean().default(false),
	width: z.enum(['full', 'half']).default('full'),
	options: z.string().max(600).default('')
});

const DEFAULT_CONTACT_FORM_FIELDS = [
	{ id: 'nama', label: 'Nama Lengkap', type: 'text' as const, placeholder: 'Nama Anda', required: true, width: 'half' as const, options: '' },
	{ id: 'email', label: 'Email', type: 'email' as const, placeholder: 'nama@email.com', required: false, width: 'half' as const, options: '' },
	{ id: 'telepon', label: 'Nomor Telepon / WhatsApp', type: 'tel' as const, placeholder: '08123456789', required: false, width: 'full' as const, options: '' },
	{ id: 'pesan', label: 'Pesan', type: 'textarea' as const, placeholder: 'Tuliskan kebutuhan atau pertanyaan Anda...', required: true, width: 'full' as const, options: '' }
];

function createNodeId(prefix = 'node'): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export type WidgetCategory = 'layout' | 'basic' | 'content' | 'conversion' | 'interactive' | 'theme';

export interface WidgetDefinition {
	type: string;
	name: string;
	category: WidgetCategory;
	description: string;
	acceptsChildren: boolean;
	defaultSettings: Record<string, unknown>;
	defaultStyles: NodeStyleConfig;
	settingsSchema: z.ZodType<Record<string, unknown>>;
}

const registry = new Map<string, WidgetDefinition>();

export function registerWidget(def: WidgetDefinition): void {
	registry.set(def.type, def);
}

export function getWidgetDefinition(type: string): WidgetDefinition | undefined {
	return registry.get(type);
}

export function listWidgetDefinitions(): WidgetDefinition[] {
	return [...registry.values()];
}

export function createNodeFromWidget(type: string): BuilderNode {
	const def = registry.get(type);
	if (!def) {
		throw new Error(`Widget "${type}" tidak terdaftar.`);
	}
	return {
		id: createNodeId(type),
		type: def.type,
		label: def.name,
		hidden: false,
		settings: structuredClone(def.defaultSettings),
		styles: structuredClone(def.defaultStyles),
		responsive: {},
		classes: [],
		children: []
	};
}

// ── Core Container ──
registerWidget({
	type: 'container',
	name: 'Container',
	category: 'layout',
	description:
		'Wadah fleksibel (Flexbox / CSS Grid) yang dapat menampung container atau widget lain.',
	acceptsChildren: true,
	defaultSettings: {},
	defaultStyles: {
		display: 'flex',
		flexDirection: 'column',
		flexWrap: 'nowrap',
		gap: '1rem',
		paddingTop: '1.5rem',
		paddingRight: '1.5rem',
		paddingBottom: '1.5rem',
		paddingLeft: '1.5rem',
		width: '100%'
	},
	settingsSchema: z.object({}).passthrough()
});

// ── Basic Widgets (Phase 1) ──
registerWidget({
	type: 'heading',
	name: 'Heading',
	category: 'basic',
	description: 'Judul halaman atau sub-bagian (H1 - H4).',
	acceptsChildren: false,
	defaultSettings: {
		text: 'Judul Baru',
		tag: 'h2'
	},
	defaultStyles: {
		fontSize: '2rem',
		fontWeight: '600',
		lineHeight: '1.2'
	},
	settingsSchema: z.object({
		text: z.string().max(300).default(''),
		tag: z.enum(['h1', 'h2', 'h3', 'h4']).default('h2')
	})
});

registerWidget({
	type: 'text_editor',
	name: 'Text Editor',
	category: 'basic',
	description: 'Teks kaya format (bold, daftar, dan tautan inline).',
	acceptsChildren: false,
	defaultSettings: {
		html: '<p>Tulis paragraf atau tambahkan tautan di sini.</p>'
	},
	defaultStyles: {
		fontSize: '1rem',
		lineHeight: '1.7'
	},
	settingsSchema: z.object({
		html: z.string().max(30000).default('')
	})
});

registerWidget({
	type: 'image',
	name: 'Image',
	category: 'basic',
	description: 'Gambar dari Media Library atau URL eksternal.',
	acceptsChildren: false,
	defaultSettings: {
		url: '',
		alt: '',
		caption: '',
		objectFit: 'cover'
	},
	defaultStyles: {
		width: '100%',
		borderRadius: '0.5rem'
	},
	settingsSchema: z.object({
		url: z.string().max(500).default(''),
		alt: z.string().max(200).default(''),
		caption: z.string().max(240).default(''),
		objectFit: z.enum(['cover', 'contain', 'fill']).default('cover')
	})
});

registerWidget({
	type: 'button',
	name: 'Button',
	category: 'basic',
	description: 'Tombol ajakan aksi dengan tautan dan variasi gaya.',
	acceptsChildren: false,
	defaultSettings: {
		label: 'Klik di Sini',
		href: '/',
		variant: 'default',
		newTab: false
	},
	defaultStyles: {},
	settingsSchema: z.object({
		label: z.string().max(80).default('Tombol'),
		href: z.string().max(300).default('/'),
		variant: z.enum(['default', 'outline', 'secondary', 'ghost']).default('default'),
		newTab: z.boolean().default(false)
	})
});

registerWidget({
	type: 'icon',
	name: 'Icon',
	category: 'basic',
	description: 'Ikon vektor terstandar.',
	acceptsChildren: false,
	defaultSettings: {
		name: 'layers',
		size: 24
	},
	defaultStyles: {},
	settingsSchema: z.object({
		name: z.string().max(40).default('layers'),
		size: z.number().int().min(12).max(96).default(24)
	})
});

registerWidget({
	type: 'divider',
	name: 'Divider',
	category: 'basic',
	description: 'Garis pemisah horizontal.',
	acceptsChildren: false,
	defaultSettings: {
		lineStyle: 'solid',
		thickness: '1px'
	},
	defaultStyles: {
		width: '100%',
		marginTop: '0.5rem',
		marginBottom: '0.5rem'
	},
	settingsSchema: z.object({
		lineStyle: z.enum(['solid', 'dashed', 'dotted']).default('solid'),
		thickness: z.string().max(20).default('1px')
	})
});

registerWidget({
	type: 'spacer',
	name: 'Spacer',
	category: 'basic',
	description: 'Ruang kosong vertikal untuk mengatur jarak antar elemen.',
	acceptsChildren: false,
	defaultSettings: {
		height: '2rem'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		height: z.string().max(20).default('2rem')
	})
});

registerWidget({
	type: 'video',
	name: 'Video',
	category: 'basic',
	description: 'Sematkan video YouTube, Vimeo, atau file MP4.',
	acceptsChildren: false,
	defaultSettings: {
		url: '',
		aspectRatio: '16/9'
	},
	defaultStyles: {
		width: '100%',
		borderRadius: '0.5rem'
	},
	settingsSchema: z.object({
		url: z.string().max(500).default(''),
		aspectRatio: z.enum(['16/9', '4/3', '1/1']).default('16/9')
	})
});

registerWidget({
	type: 'html',
	name: 'HTML',
	category: 'basic',
	description: 'Blok HTML kustom (disanitasi aman sebelum tampil di publik).',
	acceptsChildren: false,
	defaultSettings: {
		code: '<p>Blok HTML kustom.</p>'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		code: z.string().max(30000).default('')
	})
});

// ── Content Widgets ──
registerWidget({
	type: 'icon_box',
	name: 'Icon Box',
	category: 'content',
	description: 'Kartu fitur berisi ikon, judul, deskripsi, dan tautan opsional.',
	acceptsChildren: false,
	defaultSettings: {
		icon: 'sparkles',
		iconSize: 28,
		title: 'Judul Fitur',
		description: 'Jelaskan keunggulan layanan atau produk Anda secara singkat.',
		href: ''
	},
	defaultStyles: {
		paddingTop: '1.25rem',
		paddingRight: '1.25rem',
		paddingBottom: '1.25rem',
		paddingLeft: '1.25rem',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'var(--border)',
		borderRadius: '0.75rem'
	},
	settingsSchema: z.object({
		icon: z.string().max(40).default('sparkles'),
		iconSize: z.number().int().min(16).max(64).default(28),
		title: z.string().max(160).default(''),
		description: z.string().max(600).default(''),
		href: z.string().max(300).default('')
	})
});

registerWidget({
	type: 'image_box',
	name: 'Image Box',
	category: 'content',
	description: 'Kartu visual dengan 8 gaya tampilan (Simple, Overlay, Shade, Badge, Label, Push, Vertical, Circle).',
	acceptsChildren: false,
	defaultSettings: {
		imageUrl: '',
		title: 'Judul Kartu',
		description: 'Deskripsi singkat untuk layanan, portofolio, atau produk.',
		href: '',
		ctaLabel: '',
		stylePreset: 'simple',
		hoverEffect: 'zoom',
		aspectRatio: '4/3',
		textAlign: 'center'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		imageUrl: z.string().max(500).default(''),
		title: z.string().max(160).default(''),
		description: z.string().max(600).default(''),
		href: z.string().max(300).default(''),
		ctaLabel: z.string().max(50).default(''),
		stylePreset: z
			.enum(['simple', 'badge', 'overlay', 'shade', 'label', 'push', 'vertical', 'circle'])
			.default('simple'),
		hoverEffect: z.enum(['none', 'zoom', 'bounce', 'blur']).default('zoom'),
		aspectRatio: z.enum(['16/9', '4/3', '1/1', '4/5']).default('4/3'),
		textAlign: z.enum(['left', 'center', 'right']).default('center')
	})
});

registerWidget({
	type: 'testimonial',
	name: 'Testimonial',
	category: 'content',
	description: 'Kutipan ulasan klien dengan nama, jabatan, dan rating bintang.',
	acceptsChildren: false,
	defaultSettings: {
		quote: 'Layanan sangat cepat, rapi, dan mudah disesuaikan dengan kebutuhan bisnis kami.',
		authorName: 'Rina Wijaya',
		authorRole: 'Product Lead',
		rating: 5
	},
	defaultStyles: {
		paddingTop: '1.25rem',
		paddingRight: '1.25rem',
		paddingBottom: '1.25rem',
		paddingLeft: '1.25rem',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'var(--border)',
		borderRadius: '0.75rem'
	},
	settingsSchema: z.object({
		quote: z.string().max(1000).default(''),
		authorName: z.string().max(120).default(''),
		authorRole: z.string().max(120).default(''),
		rating: z.number().int().min(1).max(5).default(5)
	})
});

registerWidget({
	type: 'counter',
	name: 'Counter',
	category: 'content',
	description: 'Angka statistik menonjol dengan awalan, akhiran, dan label.',
	acceptsChildren: false,
	defaultSettings: {
		prefix: '',
		number: '250',
		suffix: '+',
		label: 'Proyek Selesai'
	},
	defaultStyles: {
		textAlign: 'center',
		paddingTop: '1rem',
		paddingBottom: '1rem'
	},
	settingsSchema: z.object({
		prefix: z.string().max(12).default(''),
		number: z.string().max(24).default('100'),
		suffix: z.string().max(12).default(''),
		label: z.string().max(120).default('')
	})
});

registerWidget({
	type: 'progress_bar',
	name: 'Progress Bar',
	category: 'content',
	description: 'Indikator persentase keahlian atau progres pencapaian.',
	acceptsChildren: false,
	defaultSettings: {
		title: 'Kecepatan & Performa',
		percentage: 90,
		showPercentage: true
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		title: z.string().max(120).default(''),
		percentage: z.number().int().min(0).max(100).default(80),
		showPercentage: z.boolean().default(true)
	})
});

registerWidget({
	type: 'accordion',
	name: 'Accordion / FAQ',
	category: 'content',
	description: 'Daftar pertanyaan dan jawaban yang dapat dibuka-tutup.',
	acceptsChildren: false,
	defaultSettings: {
		items: [
			{
				title: 'Bagaimana cara mulai menggunakan?',
				content: 'Pilih preset atau tambahkan container, lalu sesuaikan elemen sesuai kebutuhan.'
			},
			{
				title: 'Apakah tata letaknya responsif?',
				content: 'Ya, setiap container dan widget dapat diatur per ukuran layar Desktop, Tablet, dan Mobile.'
			}
		]
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		items: z
			.array(
				z.object({
					title: z.string().max(200),
					content: z.string().max(2000)
				})
			)
			.max(30)
			.default([])
	})
});

registerWidget({
	type: 'tabs',
	name: 'Tabs',
	category: 'content',
	description: 'Panel konten bertab interaktif.',
	acceptsChildren: false,
	defaultSettings: {
		items: [
			{ label: 'Ringkasan', content: 'Informasi utama produk atau layanan Anda.' },
			{ label: 'Spesifikasi', content: 'Detail teknis, cakupan kerja, dan ketentuan.' }
		]
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		items: z
			.array(
				z.object({
					label: z.string().max(80),
					content: z.string().max(3000)
				})
			)
			.max(12)
			.default([])
	})
});

registerWidget({
	type: 'gallery',
	name: 'Gallery',
	category: 'content',
	description: 'Grid galeri multi-gambar dengan pilihan jumlah kolom.',
	acceptsChildren: false,
	defaultSettings: {
		columns: 3,
		images: []
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		columns: z.number().int().min(1).max(6).default(3),
		images: z
			.array(
				z.object({
					url: z.string().max(500),
					alt: z.string().max(200).default('')
				})
			)
			.max(30)
			.default([])
	})
});

registerWidget({
	type: 'hero',
	name: 'Hero Banner',
	category: 'content',
	description: 'Banner pembuka besar dengan judul, deskripsi, gambar latar, dan tombol CTA.',
	acceptsChildren: false,
	defaultSettings: {
		eyebrow: 'Selamat Datang',
		title: 'Bangun Website Profesional Lebih Cepat',
		subtitle: 'Susun halaman, kelola konten, dan publikasikan dengan fleksibel.',
		primaryLabel: 'Mulai Sekarang',
		primaryHref: '/',
		secondaryLabel: '',
		secondaryHref: '/blog',
		backgroundImage: '',
		align: 'center',
		minHeight: '380px'
	},
	defaultStyles: {
		width: '100%',
		borderRadius: '0.75rem',
		overflow: 'hidden'
	},
	settingsSchema: z.object({
		eyebrow: z.string().max(80).default(''),
		title: z.string().max(200).default(''),
		subtitle: z.string().max(500).default(''),
		primaryLabel: z.string().max(60).default(''),
		primaryHref: z.string().max(300).default('/'),
		secondaryLabel: z.string().max(60).default(''),
		secondaryHref: z.string().max(300).default(''),
		backgroundImage: z.string().max(500).default(''),
		align: z.enum(['left', 'center']).default('center'),
		minHeight: z.string().max(24).default('380px')
	})
});

registerWidget({
	type: 'slider',
	name: 'Image Slider',
	category: 'content',
	description: 'Carousel / slider gambar interaktif dengan judul, keterangan, dan navigasi slide.',
	acceptsChildren: false,
	defaultSettings: {
		aspectRatio: '16/9',
		autoplay: true,
		intervalMs: 4500,
		pauseOnHover: true,
		showArrows: true,
		showDots: true,
		slides: [
			{
				imageUrl: '',
				title: 'Slide Pertama',
				caption: 'Tambahkan gambar dan deskripsi singkat pada slide ini.'
			},
			{
				imageUrl: '',
				title: 'Slide Kedua',
				caption: 'Gunakan tombol panah atau titik di bawah untuk berpindah slide.'
			}
		]
	},
	defaultStyles: {
		width: '100%',
		borderRadius: '0.75rem',
		overflow: 'hidden'
	},
	settingsSchema: z.object({
		aspectRatio: z.enum(['16/9', '21/9', '4/3']).default('16/9'),
		autoplay: z.boolean().default(true),
		intervalMs: z.number().min(1000).max(30000).default(4500),
		pauseOnHover: z.boolean().default(true),
		showArrows: z.boolean().default(true),
		showDots: z.boolean().default(true),
		slides: z
			.array(
				z.object({
					imageUrl: z.string().max(500).default(''),
					title: z.string().max(140).default(''),
					caption: z.string().max(300).default('')
				})
			)
			.max(20)
			.default([])
	})
});

// ── Theme & Navigation Widgets ──
registerWidget({
	type: 'site_brand',
	name: 'Site Brand',
	category: 'theme',
	description: 'Logo dan nama situs yang terhubung ke beranda, cocok untuk header atau footer.',
	acceptsChildren: false,
	defaultSettings: {
		logoUrl: '',
		brandText: '',
		tagline: '',
		href: '/',
		logoHeight: '28px',
		fontSize: '',
		textColor: ''
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		logoUrl: z.string().max(500).default(''),
		brandText: z.string().max(120).default(''),
		tagline: z.string().max(160).default(''),
		href: z.string().max(300).default('/'),
		logoHeight: z.string().max(24).default('28px'),
		fontSize: z.string().max(24).default(''),
		textColor: z.string().max(40).default('')
	})
});

registerWidget({
	type: 'nav_menu',
	name: 'Nav Menu',
	category: 'theme',
	description: 'Menu navigasi horizontal atau vertikal dari menu CMS atau tautan kustom.',
	acceptsChildren: false,
	defaultSettings: {
		source: 'header',
		layout: 'horizontal',
		align: 'left',
		gap: '1.25rem',
		showThemeToggle: false,
		showMobileDrawer: true,
		showDrawerAccount: true,
		showDrawerThemeToggle: true,
		drawerPosition: 'right',
		linkColor: '',
		fontSize: '',
		items: [
			{ label: 'Beranda', href: '/' },
			{ label: 'Blog', href: '/blog' },
			{ label: 'Kontak', href: '/kontak' }
		]
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		source: z.enum(['header', 'footer', 'custom']).default('header'),
		layout: z.enum(['horizontal', 'vertical']).default('horizontal'),
		align: z.enum(['left', 'center', 'right']).default('left'),
		gap: z.string().max(24).default('1.25rem'),
		showThemeToggle: z.boolean().default(false),
		showMobileDrawer: z.boolean().default(true),
		showDrawerAccount: z.boolean().default(true),
		showDrawerThemeToggle: z.boolean().default(true),
		drawerPosition: z.enum(['left', 'right']).default('right'),
		linkColor: z.string().max(40).default(''),
		fontSize: z.string().max(24).default(''),
		items: z
			.array(
				z.object({
					label: z.string().max(80).default(''),
					href: z.string().max(300).default('/')
				})
			)
			.max(20)
			.default([])
	})
});

registerWidget({
	type: 'theme_toggle',
	name: 'Theme Switcher',
	category: 'theme',
	description: 'Tombol pengalih mode Terang / Gelap yang dapat ditempatkan bebas di header, topbar, atau footer.',
	acceptsChildren: false,
	defaultSettings: {
		showLabel: false,
		labelText: 'Tema'
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		showLabel: z.boolean().default(false),
		labelText: z.string().max(40).default('Tema')
	})
});

registerWidget({
	type: 'account_menu',
	name: 'Account Menu',
	category: 'theme',
	description: 'Tombol Masuk / Akun pengguna yang otomatis mendeteksi status login.',
	acceptsChildren: false,
	defaultSettings: {
		loginLabel: 'Masuk',
		loginHref: '/login',
		dashboardLabel: 'Dashboard',
		dashboardHref: '/admin',
		variant: 'outline',
		showIcon: true
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		loginLabel: z.string().max(40).default('Masuk'),
		loginHref: z.string().max(200).default('/login'),
		dashboardLabel: z.string().max(40).default('Dashboard'),
		dashboardHref: z.string().max(200).default('/admin'),
		variant: z.enum(['default', 'outline', 'ghost']).default('outline'),
		showIcon: z.boolean().default(true)
	})
});

registerWidget({
	type: 'search_box',
	name: 'Search Box',
	category: 'theme',
	description: 'Kolom pencarian ringkas yang mengarahkan ke halaman arsip blog atau pencarian.',
	acceptsChildren: false,
	defaultSettings: {
		placeholder: 'Cari artikel...',
		actionPath: '/blog',
		paramName: 'q',
		width: '180px'
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		placeholder: z.string().max(80).default('Cari artikel...'),
		actionPath: z.string().max(200).default('/blog'),
		paramName: z.string().max(40).default('q'),
		width: z.string().max(24).default('180px')
	})
});

registerWidget({
	type: 'announcement_ticker',
	name: 'Rotating Text',
	category: 'theme',
	description: 'Teks multi-pesan dengan animasi fade atau slide untuk topbar dan secondary header.',
	acceptsChildren: false,
	defaultSettings: {
		animation: 'slide-up',
		intervalMs: 3500,
		fontSize: '12px',
		textColor: '',
		align: 'left',
		items: [
			{ text: 'Promo spesial minggu ini, gratis konsultasi awal.', href: '' },
			{ text: 'Pengiriman gratis untuk pemesanan di atas Rp 500.000.', href: '' },
			{ text: 'Butuh bantuan cepat? Hubungi tim kami kapan saja.', href: '/kontak' }
		]
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		animation: z.enum(['fade', 'slide-up', 'slide-left']).default('slide-up'),
		intervalMs: z.coerce.number().int().min(1000).max(20000).default(3500),
		fontSize: z.string().max(24).default('12px'),
		textColor: z.string().max(40).default(''),
		align: z.enum(['left', 'center', 'right']).default('left'),
		items: z
			.array(
				z.object({
					text: z.string().max(240).default(''),
					href: z.string().max(300).default('')
				})
			)
			.max(20)
			.default([])
	})
});

registerWidget({
	type: 'cart_button',
	name: 'Cart Button',
	category: 'theme',
	description: 'Ikon keranjang belanja dengan jumlah item untuk header webstore.',
	acceptsChildren: false,
	defaultSettings: {
		label: 'Keranjang',
		showLabel: false,
		href: '/cart',
		variant: 'outline'
	},
	defaultStyles: {
		width: 'auto'
	},
	settingsSchema: z.object({
		label: z.string().max(40).default('Keranjang'),
		showLabel: z.boolean().default(false),
		href: z.string().max(200).default('/cart'),
		variant: z.enum(['default', 'outline', 'ghost']).default('outline')
	})
});

// ── Konversi & Bisnis ──
registerWidget({
	type: 'price_table',
	name: 'Price Table',
	category: 'conversion',
	description: 'Kartu paket harga dengan daftar fitur, badge sorotan, dan tombol CTA.',
	acceptsChildren: false,
	defaultSettings: {
		title: 'Paket Profesional',
		subtitle: 'Cocok untuk bisnis yang sedang berkembang',
		price: 'Rp 499rb',
		period: '/bulan',
		badge: 'Populer',
		featured: true,
		features: ['Desain responsif penuh', 'Optimasi SEO dasar', 'Dukungan prioritas 24/7', 'Gratis SSL & analitik'],
		ctaLabel: 'Pilih Paket',
		ctaHref: '#kontak'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		title: z.string().max(80).default('Paket Profesional'),
		subtitle: z.string().max(160).default(''),
		price: z.string().max(40).default('Rp 499rb'),
		period: z.string().max(30).default('/bulan'),
		badge: z.string().max(30).default(''),
		featured: z.boolean().default(false),
		features: z.array(z.string().max(140)).max(20).default([]),
		ctaLabel: z.string().max(60).default('Pilih Paket'),
		ctaHref: z.string().max(300).default('#')
	})
});

registerWidget({
	type: 'countdown',
	name: 'Countdown',
	category: 'conversion',
	description: 'Hitung mundur promo, peluncuran produk, atau jadwal acara.',
	acceptsChildren: false,
	defaultSettings: {
		title: 'Promo Berakhir Dalam',
		targetDate: '2027-01-01T00:00',
		expiredText: 'Promo telah berakhir.',
		styleVariant: 'clock',
		colorScheme: 'dark',
		size: 'md',
		align: 'center',
		fontFamily: 'mono',
		numberFontSize: '',
		labelFontSize: '',
		titleFontSize: '',
		titleColor: '',
		titleWeight: '600',
		showDays: true,
		showSeconds: true
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		title: z.string().max(120).default('Promo Berakhir Dalam'),
		targetDate: z.string().max(40).default('2027-01-01T00:00'),
		expiredText: z.string().max(160).default('Promo telah berakhir.'),
		styleVariant: z.enum(['clock', 'text', 'cards', 'inline']).default('clock'),
		colorScheme: z.enum(['primary', 'dark', 'light', 'transparent']).default('dark'),
		size: z.enum(['sm', 'md', 'lg']).default('md'),
		align: z.enum(['left', 'center', 'right']).default('center'),
		fontFamily: z.enum(['inherit', 'mono', 'sans', 'serif']).default('mono'),
		numberFontSize: z.string().max(20).default(''),
		labelFontSize: z.string().max(20).default(''),
		titleFontSize: z.string().max(20).default(''),
		titleColor: z.string().max(40).default(''),
		titleWeight: z.string().max(20).default('600'),
		showDays: z.boolean().default(true),
		showSeconds: z.boolean().default(true)
	})
});

registerWidget({
	type: 'contact_form',
	name: 'Forms',
	category: 'conversion',
	description: 'Formulir kontak atau prospek ke WhatsApp, email, atau webhook.',
	acceptsChildren: false,
	defaultSettings: {
		title: 'Hubungi Kami',
		description: 'Isi formulir singkat di bawah ini, tim kami akan segera merespons.',
		submitLabel: 'Kirim Pesan',
		actionMode: 'database',
		saveToDatabase: true,
		notifyEmail: true,
		notifyTelegram: true,
		whatsappNumber: '6281234567890',
		emailTarget: 'halo@domainanda.com',
		customEndpoint: '',
		showPhone: true,
		showSubject: false,
		fields: DEFAULT_CONTACT_FORM_FIELDS,
		successMessage: 'Terima kasih, pesan Anda telah terkirim.'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		title: z.string().max(120).default('Hubungi Kami'),
		description: z.string().max(260).default(''),
		submitLabel: z.string().max(60).default('Kirim Pesan'),
		actionMode: z.enum(['database', 'whatsapp', 'mailto', 'custom']).default('database'),
		saveToDatabase: z.boolean().default(true),
		notifyEmail: z.boolean().default(true),
		notifyTelegram: z.boolean().default(true),
		whatsappNumber: z.string().max(30).default(''),
		emailTarget: z.string().max(120).default(''),
		customEndpoint: z.string().max(300).default(''),
		showPhone: z.boolean().default(true),
		showSubject: z.boolean().default(false),
		fields: z.array(contactFormFieldSchema).max(30).optional(),
		successMessage: z.string().max(200).default('Terima kasih, pesan Anda telah terkirim.')
	})
});

registerWidget({
	type: 'team_member',
	name: 'Team Member',
	category: 'conversion',
	description: 'Kartu profil anggota tim dengan foto, peran, bio, dan tautan sosial.',
	acceptsChildren: false,
	defaultSettings: {
		name: 'Nadia Pratama',
		role: 'Lead Product Designer',
		bio: 'Berpengalaman membangun antarmuka produk digital yang bersih dan mudah digunakan.',
		imageUrl: '',
		email: '',
		linkedinUrl: 'https://linkedin.com',
		instagramUrl: 'https://instagram.com',
		websiteUrl: '',
		layout: 'card'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		name: z.string().max(80).default('Nama Anggota'),
		role: z.string().max(80).default('Jabatan'),
		bio: z.string().max(300).default(''),
		imageUrl: z.string().max(400).default(''),
		email: z.string().max(120).default(''),
		linkedinUrl: z.string().max(300).default(''),
		instagramUrl: z.string().max(300).default(''),
		websiteUrl: z.string().max(300).default(''),
		layout: z.enum(['card', 'minimal']).default('card')
	})
});

registerWidget({
	type: 'message_box',
	name: 'Message Box',
	category: 'conversion',
	description: 'Bar call-to-action atau kotak pengumuman dengan tombol aksi dan gambar latar opsional.',
	acceptsChildren: false,
	defaultSettings: {
		variant: 'cta_dark',
		title: '',
		message: 'Gunakan Message Box untuk menampilkan informasi penting atau ajakan bertindak (CTA) yang mencolok.',
		dismissible: false,
		ctaLabel: 'Klik di Sini',
		ctaHref: '#',
		backgroundImage: ''
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		variant: z
			.enum(['cta_dark', 'cta_light', 'cta_image', 'info', 'success', 'warning', 'danger'])
			.default('cta_dark'),
		title: z.string().max(120).default(''),
		message: z.string().max(400).default(''),
		dismissible: z.boolean().default(false),
		ctaLabel: z.string().max(50).default(''),
		ctaHref: z.string().max(300).default(''),
		backgroundImage: z.string().max(400).default('')
	})
});

registerWidget({
	type: 'social_icons',
	name: 'Share / Follow',
	category: 'conversion',
	description: 'Ikon media sosial untuk mengikuti akun atau membagikan halaman.',
	acceptsChildren: false,
	defaultSettings: {
		mode: 'follow',
		align: 'left',
		styleVariant: 'circle',
		size: 'md',
		items: [
			{ platform: 'instagram', url: 'https://instagram.com', label: 'Instagram' },
			{ platform: 'facebook', url: 'https://facebook.com', label: 'Facebook' },
			{ platform: 'whatsapp', url: 'https://wa.me/6281234567890', label: 'WhatsApp' },
			{ platform: 'youtube', url: 'https://youtube.com', label: 'YouTube' }
		]
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		mode: z.enum(['follow', 'share']).default('follow'),
		align: z.enum(['left', 'center', 'right']).default('left'),
		styleVariant: z.enum(['circle', 'rounded', 'ghost']).default('circle'),
		size: z.enum(['sm', 'md', 'lg']).default('md'),
		items: z
			.array(
				z.object({
					platform: z
						.enum(['instagram', 'facebook', 'youtube', 'tiktok', 'linkedin', 'twitter', 'whatsapp', 'website'])
						.default('instagram'),
					url: z.string().max(300).default(''),
					label: z.string().max(40).default('')
				})
			)
			.max(12)
			.default([])
	})
});

registerWidget({
	type: 'map',
	name: 'Map',
	category: 'conversion',
	description: 'Peta lokasi interaktif berdasarkan alamat atau nama tempat.',
	acceptsChildren: false,
	defaultSettings: {
		query: 'Monas, Jakarta',
		zoom: 14,
		height: '320px',
		caption: ''
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		query: z.string().max(240).default('Monas, Jakarta'),
		zoom: z.number().min(1).max(20).default(14),
		height: z.string().max(20).default('320px'),
		caption: z.string().max(160).default('')
	})
});

// ── Layout & Interaksi ──
registerWidget({
	type: 'banner_grid',
	name: 'Banner Grid',
	category: 'interactive',
	description: 'Grid banner fleksibel ala Flatsome dengan col-span, row-span, preset mosaic/bento, dan posisi teks.',
	acceptsChildren: false,
	defaultSettings: {
		columns: 3,
		gap: '0.75rem',
		cardHeight: '210px',
		rounded: 'lg',
		items: [
			{
				title: 'Koleksi Utama',
				subtitle: 'Tampilan besar 2 baris di sisi kiri',
				badge: 'Unggulan',
				imageUrl: '',
				ctaLabel: 'Lihat Koleksi',
				href: '/shop',
				colSpan: 1,
				rowSpan: 2,
				textPosition: 'center',
				overlay: 'dark'
			},
			{
				title: 'Penawaran Spesial',
				subtitle: 'Hemat hingga 30%',
				badge: 'Promo',
				imageUrl: '',
				ctaLabel: 'Klaim Promo',
				href: '/shop',
				colSpan: 1,
				rowSpan: 2,
				textPosition: 'top-center',
				overlay: 'dark'
			},
			{
				title: 'Produk Baru',
				subtitle: 'Rilis minggu ini',
				badge: '',
				imageUrl: '',
				ctaLabel: 'Belanja',
				href: '/shop',
				colSpan: 1,
				rowSpan: 1,
				textPosition: 'bottom-left',
				overlay: 'dark'
			},
			{
				title: 'Konsultasi Gratis',
				subtitle: 'Hubungi tim kami',
				badge: '',
				imageUrl: '',
				ctaLabel: 'Hubungi',
				href: '#kontak',
				colSpan: 1,
				rowSpan: 1,
				textPosition: 'center',
				overlay: 'dark'
			}
		]
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		columns: z.number().min(1).max(6).default(3),
		gap: z.string().max(20).default('0.75rem'),
		cardHeight: z.string().max(20).default('210px'),
		rounded: z.enum(['none', 'sm', 'lg']).default('lg'),
		items: z
			.array(
				z.object({
					title: z.string().max(80).default(''),
					subtitle: z.string().max(140).default(''),
					badge: z.string().max(30).default(''),
					imageUrl: z.string().max(400).default(''),
					ctaLabel: z.string().max(40).default(''),
					href: z.string().max(300).default(''),
					colSpan: z.number().min(1).max(6).default(1),
					rowSpan: z.number().min(1).max(4).default(1),
					textPosition: z
						.enum(['top-left', 'top-center', 'center', 'bottom-left', 'bottom-center', 'bottom-right'])
						.default('bottom-left'),
					overlay: z.enum(['dark', 'light', 'none']).default('dark')
				})
			)
			.max(12)
			.default([])
	})
});

registerWidget({
	type: 'lightbox',
	name: 'Lightbox',
	category: 'interactive',
	description: 'Gambar dengan popup preview layar penuh saat diklik.',
	acceptsChildren: false,
	defaultSettings: {
		thumbnailUrl: '',
		fullImageUrl: '',
		alt: 'Pratinjau gambar',
		title: 'Klik untuk memperbesar',
		caption: '',
		aspectRatio: '16/9'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		thumbnailUrl: z.string().max(400).default(''),
		fullImageUrl: z.string().max(400).default(''),
		alt: z.string().max(140).default('Pratinjau gambar'),
		title: z.string().max(100).default(''),
		caption: z.string().max(240).default(''),
		aspectRatio: z.enum(['auto', '16/9', '4/3', '1/1']).default('16/9')
	})
});

registerWidget({
	type: 'video_button',
	name: 'Video Button',
	category: 'interactive',
	description: 'Tombol putar video yang membuka pemutar video dalam modal.',
	acceptsChildren: false,
	defaultSettings: {
		label: 'Tonton Video',
		videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
		buttonStyle: 'solid',
		size: 'md',
		align: 'center'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		label: z.string().max(60).default('Tonton Video'),
		videoUrl: z.string().max(400).default(''),
		buttonStyle: z.enum(['solid', 'outline', 'pulse']).default('solid'),
		size: z.enum(['sm', 'md', 'lg']).default('md'),
		align: z.enum(['left', 'center', 'right']).default('center')
	})
});

registerWidget({
	type: 'scroll_to',
	name: 'Scroll To',
	category: 'interactive',
	description: 'Tombol gulir halus ke bagian atau section tertentu pada halaman.',
	acceptsChildren: false,
	defaultSettings: {
		label: 'Gulir ke Bawah',
		targetId: 'layanan',
		variant: 'pill',
		showArrow: true,
		align: 'center'
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		label: z.string().max(60).default('Gulir ke Bawah'),
		targetId: z.string().max(80).default('layanan'),
		variant: z.enum(['pill', 'outline', 'ghost']).default('pill'),
		showArrow: z.boolean().default(true),
		align: z.enum(['left', 'center', 'right']).default('center')
	})
});

registerWidget({
	type: 'hotspot',
	name: 'Hotspot',
	category: 'interactive',
	description: 'Gambar interaktif dengan titik pin penjelasan atau detail produk.',
	acceptsChildren: false,
	defaultSettings: {
		imageUrl: '',
		alt: 'Gambar interaktif hotspot',
		aspectRatio: '16/9',
		spots: [
			{
				x: 32,
				y: 45,
				title: 'Titik Sorotan 1',
				description: 'Klik atau arahkan kursor untuk melihat detail fitur utama.',
				price: '',
				href: '',
				ctaLabel: 'Selengkapnya'
			},
			{
				x: 68,
				y: 60,
				title: 'Titik Sorotan 2',
				description: 'Anda dapat menambahkan banyak titik koordinat sesuai kebutuhan.',
				price: '',
				href: '',
				ctaLabel: 'Selengkapnya'
			}
		]
	},
	defaultStyles: {
		width: '100%'
	},
	settingsSchema: z.object({
		imageUrl: z.string().max(400).default(''),
		alt: z.string().max(140).default('Gambar interaktif hotspot'),
		aspectRatio: z.enum(['auto', '16/9', '4/3', '1/1']).default('16/9'),
		spots: z
			.array(
				z.object({
					x: z.number().min(0).max(100).default(50),
					y: z.number().min(0).max(100).default(50),
					title: z.string().max(80).default('Titik Info'),
					description: z.string().max(240).default(''),
					price: z.string().max(40).default(''),
					href: z.string().max(300).default(''),
					ctaLabel: z.string().max(40).default('Selengkapnya')
				})
			)
			.max(20)
			.default([])
	})
});

export type HeaderPresetId = 'classic' | 'centered' | 'topbar_split' | 'marketplace';

export const HEADER_PRESETS: Array<{
	id: HeaderPresetId;
	name: string;
	description: string;
}> = [
	{
		id: 'classic',
		name: 'Brand Kiri + Menu Kanan',
		description: 'Logo di kiri, daftar navigasi dan tombol CTA di kanan.'
	},
	{
		id: 'centered',
		name: 'Brand Tengah (3 Kolom)',
		description: 'Menu di kiri, brand di tengah, tombol CTA di kanan ala Flatsome.'
	},
	{
		id: 'topbar_split',
		name: 'Topbar + Menu Tengah',
		description: 'Baris info promo di atas, brand kiri, menu tengah, dan CTA kanan.'
	},
	{
		id: 'marketplace',
		name: 'Marketplace (Search + Topbar)',
		description: 'Topbar utilitas di atas, brand kiri, search lebar + sub-menu di tengah, dan keranjang di kanan.'
	}
];

function makeBareRow(extra: NodeStyleConfig = {}): BuilderNode {
	const node = createNodeFromWidget('container');
	node.styles = {
		display: 'flex',
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: '0.75rem',
		width: 'auto',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0',
		...extra
	};
	return node;
}

export function createHeaderPresetTree(presetId: HeaderPresetId): BuilderNode[] {
	if (presetId === 'marketplace') {
		const outer = createNodeFromWidget('container');
		outer.label = 'Header Marketplace';
		outer.styles = {
			display: 'flex',
			flexDirection: 'column',
			width: '100%',
			backgroundColor: 'var(--background)',
			position: 'sticky',
			zIndex: '30',
			borderWidth: '0 0 1px 0',
			borderStyle: 'solid',
			borderColor: 'var(--border)',
			paddingTop: '0',
			paddingBottom: '0',
			paddingLeft: '0',
			paddingRight: '0'
		};

		const topbar = makeBareRow({
			justifyContent: 'space-between',
			width: '100%',
			maxWidth: '72rem',
			marginLeft: 'auto',
			marginRight: 'auto',
			paddingTop: '0.35rem',
			paddingBottom: '0.25rem',
			paddingLeft: '1.5rem',
			paddingRight: '1.5rem',
			fontSize: '0.75rem',
			borderWidth: '0 0 1px 0',
			borderStyle: 'solid',
			borderColor: 'var(--border)'
		});
		topbar.label = 'Topbar Utilitas';
		topbar.responsive = { hideOnMobile: true };

		const topLinks = createNodeFromWidget('nav_menu');
		topLinks.label = 'Tautan Topbar';
		topLinks.settings = {
			...topLinks.settings,
			source: 'header',
			layout: 'horizontal',
			align: 'left',
			gap: '1rem',
			showThemeToggle: false,
			showMobileDrawer: false
		};

		const topRight = makeBareRow({ gap: '0.5rem' });
		topRight.label = 'Akun & Tema Topbar';
		const switcher = createNodeFromWidget('theme_toggle');
		const account = createNodeFromWidget('account_menu');
		account.settings = {
			...account.settings,
			variant: 'ghost'
		};
		topRight.children = [switcher, account];
		topbar.children = [topLinks, topRight];

		const mainBar = createNodeFromWidget('container');
		mainBar.label = 'Bar Utama Marketplace';
		mainBar.styles = {
			display: 'grid',
			gridColumns: 'auto 1fr auto',
			alignItems: 'center',
			gap: '1.25rem',
			width: '100%',
			maxWidth: '72rem',
			marginLeft: 'auto',
			marginRight: 'auto',
			paddingTop: '0.65rem',
			paddingBottom: '0.75rem',
			paddingLeft: '1.5rem',
			paddingRight: '1.5rem'
		};
		mainBar.responsive = {
			mobile: {
				display: 'flex',
				flexWrap: 'wrap',
				justifyContent: 'space-between',
				gap: '0.65rem',
				paddingLeft: '1rem',
				paddingRight: '1rem'
			}
		};

		const brand = createNodeFromWidget('site_brand');
		brand.settings = {
			...brand.settings,
			fontSize: '1.35rem'
		};

		const searchBox = createNodeFromWidget('search_box');
		searchBox.label = 'Pencarian Produk';
		searchBox.classes = ['order-last', 'sm:order-none'];
		searchBox.responsive = {
			mobile: {
				width: '100%'
			}
		};
		searchBox.settings = {
			...searchBox.settings,
			placeholder: 'Cari produk, promo, atau kategori...',
			actionPath: '/shop',
			paramName: 'q',
			width: '100%'
		};

		const rightRow = makeBareRow({ gap: '0.5rem' });
		rightRow.label = 'Keranjang & Menu Mobile';
		const cart = createNodeFromWidget('cart_button');
		cart.settings = {
			...cart.settings,
			showLabel: false,
			variant: 'outline'
		};
		const mobileDrawerNav = createNodeFromWidget('nav_menu');
		mobileDrawerNav.label = 'Menu Drawer Mobile';
		mobileDrawerNav.responsive = {
			hideOnDesktop: true,
			hideOnTablet: true
		};
		mobileDrawerNav.settings = {
			...mobileDrawerNav.settings,
			source: 'header',
			layout: 'horizontal',
			showThemeToggle: false,
			showMobileDrawer: true,
			showDrawerAccount: true,
			showDrawerThemeToggle: true
		};
		rightRow.children = [cart, mobileDrawerNav];

		mainBar.children = [brand, searchBox, rightRow];
		outer.children = [topbar, mainBar];
		return [outer];
	}

	if (presetId === 'centered') {
		const outer = createNodeFromWidget('container');
		outer.label = 'Header Brand Tengah';
		outer.styles = {
			display: 'flex',
			flexDirection: 'column',
			width: '100%',
			backgroundColor: 'var(--background)',
			position: 'sticky',
			zIndex: '30',
			paddingTop: '0',
			paddingBottom: '0',
			paddingLeft: '0',
			paddingRight: '0'
		};

		const bar = createNodeFromWidget('container');
		bar.label = 'Konten Header';
		bar.styles = {
			display: 'grid',
			gridColumns: '1fr auto 1fr',
			alignItems: 'center',
			gap: '1rem',
			width: '100%',
			maxWidth: '72rem',
			marginLeft: 'auto',
			marginRight: 'auto',
			paddingTop: '0.85rem',
			paddingBottom: '0.85rem',
			paddingLeft: '1.5rem',
			paddingRight: '1.5rem'
		};
		bar.responsive = {
			mobile: {
				gridColumns: '1fr auto auto',
				gap: '0.5rem',
				paddingLeft: '1rem',
				paddingRight: '1rem'
			}
		};

		const leftNav = createNodeFromWidget('nav_menu');
		leftNav.label = 'Menu Kiri';
		leftNav.settings = {
			...leftNav.settings,
			source: 'header',
			layout: 'horizontal',
			align: 'left',
			showThemeToggle: false,
			showMobileDrawer: true
		};

		const brand = createNodeFromWidget('site_brand');
		brand.label = 'Brand Tengah';

		const rightGroup = makeBareRow({ justifyContent: 'flex-end', width: '100%' });
		rightGroup.label = 'Aksi Kanan';
		const switcher = createNodeFromWidget('theme_toggle');
		switcher.responsive = { hideOnMobile: true };
		const account = createNodeFromWidget('account_menu');
		account.responsive = { hideOnMobile: true };
		const cta = createNodeFromWidget('button');
		cta.settings = {
			...cta.settings,
			label: 'Mulai Sekarang',
			href: '/kontak',
			variant: 'default'
		};
		rightGroup.children = [switcher, account, cta];

		bar.children = [leftNav, brand, rightGroup];
		outer.children = [bar];
		return [outer];
	}

	if (presetId === 'topbar_split') {
		const topbar = createNodeFromWidget('container');
		topbar.label = 'Topbar Info';
		topbar.styles = {
			display: 'flex',
			flexDirection: 'column',
			width: '100%',
			position: 'static',
			backgroundColor: '#111827',
			color: '#f9fafb',
			paddingTop: '0.35rem',
			paddingBottom: '0.35rem',
			paddingLeft: '1.5rem',
			paddingRight: '1.5rem'
		};

		const topbarInner = makeBareRow({
			justifyContent: 'space-between',
			width: '100%',
			maxWidth: '72rem',
			marginLeft: 'auto',
			marginRight: 'auto'
		});
		topbarInner.label = 'Konten Topbar';
		const promo = createNodeFromWidget('announcement_ticker');
		promo.label = 'Teks Topbar Multi-Pesan';
		promo.settings = {
			...promo.settings,
			textColor: '#f9fafb'
		};
		const topLinks = createNodeFromWidget('nav_menu');
		topLinks.settings = {
			...topLinks.settings,
			source: 'custom',
			layout: 'horizontal',
			align: 'right',
			gap: '1rem',
			showThemeToggle: false,
			showMobileDrawer: false,
			linkColor: '#e5e7eb',
			items: [
				{ label: 'Bantuan', href: '/kontak' },
				{ label: 'Blog', href: '/blog' }
			]
		};
		topbarInner.children = [promo, topLinks];
		topbar.children = [topbarInner];

		const mainWrapper = createNodeFromWidget('container');
		mainWrapper.label = 'Navbar Utama (Sticky)';
		mainWrapper.styles = {
			display: 'flex',
			flexDirection: 'column',
			width: '100%',
			backgroundColor: 'var(--background)',
			position: 'sticky',
			zIndex: '30',
			borderWidth: '0 0 1px 0',
			borderStyle: 'solid',
			borderColor: 'var(--border)',
			paddingTop: '0',
			paddingBottom: '0',
			paddingLeft: '0',
			paddingRight: '0'
		};

		const mainBar = createNodeFromWidget('container');
		mainBar.label = 'Konten Navbar';
		mainBar.styles = {
			display: 'grid',
			gridColumns: 'auto 1fr auto',
			alignItems: 'center',
			gap: '1.5rem',
			width: '100%',
			maxWidth: '72rem',
			marginLeft: 'auto',
			marginRight: 'auto',
			paddingTop: '0.85rem',
			paddingBottom: '0.85rem',
			paddingLeft: '1.5rem',
			paddingRight: '1.5rem'
		};
		mainBar.responsive = {
			mobile: {
				gridColumns: '1fr auto',
				gap: '0.75rem'
			}
		};

		const brand = createNodeFromWidget('site_brand');
		const centerNav = createNodeFromWidget('nav_menu');
		centerNav.label = 'Menu Tengah';
		centerNav.settings = {
			...centerNav.settings,
			source: 'header',
			layout: 'horizontal',
			align: 'center',
			showThemeToggle: false,
			showMobileDrawer: true
		};
		const rightGroup = makeBareRow({ gap: '0.5rem' });
		rightGroup.label = 'Utilitas Kanan';
		const switcher = createNodeFromWidget('theme_toggle');
		switcher.responsive = { hideOnMobile: true };
		const account = createNodeFromWidget('account_menu');
		account.responsive = { hideOnMobile: true };
		const cta = createNodeFromWidget('button');
		cta.settings = {
			...cta.settings,
			label: 'Hubungi Kami',
			href: '/kontak',
			variant: 'default'
		};
		rightGroup.children = [switcher, account, cta];
		mainBar.children = [brand, centerNav, rightGroup];
		mainWrapper.children = [mainBar];

		return [topbar, mainWrapper];
	}

	// Default: 'classic'
	const outer = createNodeFromWidget('container');
	outer.label = 'Header Bar';
	outer.styles = {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		backgroundColor: 'var(--background)',
		position: 'sticky',
		zIndex: '30',
		borderWidth: '0 0 1px 0',
		borderStyle: 'solid',
		borderColor: 'var(--border)',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};

	const bar = createNodeFromWidget('container');
	bar.label = 'Konten Header';
	bar.styles = {
		display: 'grid',
		gridColumns: 'auto 1fr auto',
		alignItems: 'center',
		gap: '1.5rem',
		width: '100%',
		maxWidth: '72rem',
		marginLeft: 'auto',
		marginRight: 'auto',
		paddingTop: '0.75rem',
		paddingBottom: '0.75rem',
		paddingLeft: '1.5rem',
		paddingRight: '1.5rem'
	};
	bar.responsive = {
		mobile: {
			gridColumns: '1fr auto auto',
			gap: '0.5rem',
			paddingLeft: '1rem',
			paddingRight: '1rem'
		}
	};

	const brand = createNodeFromWidget('site_brand');
	const nav = createNodeFromWidget('nav_menu');
	nav.label = 'Menu Utama';
	nav.settings = {
		...nav.settings,
		source: 'header',
		layout: 'horizontal',
		align: 'center',
		showThemeToggle: false,
		showMobileDrawer: true
	};

	const switcher = createNodeFromWidget('theme_toggle');
	switcher.responsive = { hideOnMobile: true };
	const cart = createNodeFromWidget('cart_button');
	cart.settings = {
		...cart.settings,
		showLabel: false,
		variant: 'outline'
	};
	const account = createNodeFromWidget('account_menu');
	account.responsive = { hideOnMobile: true };

	const rightGroup = makeBareRow({ gap: '0.5rem' });
	rightGroup.label = 'Utilitas Header';
	rightGroup.children = [switcher, cart, account];

	bar.children = [brand, nav, rightGroup];
	outer.children = [bar];
	return [outer];
}

export function createDefaultHeaderTree(): BuilderNode[] {
	return createHeaderPresetTree('classic');
}

export type FooterPresetId = 'classic_3col' | 'minimal_centered' | 'cta_4col';

export const FOOTER_PRESETS: Array<{
	id: FooterPresetId;
	name: string;
	description: string;
}> = [
	{
		id: 'classic_3col',
		name: '3 Kolom Klasik',
		description: 'Brand di kiri, daftar navigasi di tengah, dan info kontak di kanan.'
	},
	{
		id: 'minimal_centered',
		name: 'Minimalis Tengah',
		description: 'Footer satu kolom rata tengah dengan brand, menu horizontal, dan hak cipta.'
	},
	{
		id: 'cta_4col',
		name: 'Banner CTA + 4 Kolom',
		description: 'Banner ajakan di atas diikuti 4 kolom tautan, informasi toko, dan kontak.'
	}
];

function makeBareColumn(label: string): BuilderNode {
	const col = createNodeFromWidget('container');
	col.label = label;
	col.styles = {
		display: 'flex',
		flexDirection: 'column',
		gap: '0.5rem',
		width: '100%',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};
	return col;
}

export function createFooterPresetTree(presetId: FooterPresetId): BuilderNode[] {
	const outer = createNodeFromWidget('container');
	outer.label = 'Footer Utama';
	outer.styles = {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};

	const wrapper = createNodeFromWidget('container');
	wrapper.label = 'Konten Footer';
	wrapper.styles = {
		display: 'flex',
		flexDirection: 'column',
		gap: '2rem',
		width: '100%',
		maxWidth: '72rem',
		marginLeft: 'auto',
		marginRight: 'auto',
		paddingTop: '2.5rem',
		paddingBottom: '2rem',
		paddingLeft: '1.5rem',
		paddingRight: '1.5rem'
	};

	if (presetId === 'minimal_centered') {
		outer.label = 'Footer Minimalis';
		wrapper.styles = {
			...wrapper.styles,
			alignItems: 'center',
			gap: '1.25rem',
			textAlign: 'center'
		};

		const brand = createNodeFromWidget('site_brand');
		const nav = createNodeFromWidget('nav_menu');
		nav.settings = {
			...nav.settings,
			source: 'footer',
			layout: 'horizontal',
			align: 'center',
			showMobileDrawer: false
		};
		const divider = createNodeFromWidget('divider');
		const copy = createNodeFromWidget('text_editor');
		copy.settings = {
			html: '<p style="text-align:center;font-size:12px;">© 2026 Hak Cipta Dilindungi.</p>'
		};

		wrapper.children = [brand, nav, divider, copy];
		outer.children = [wrapper];
		return [outer];
	}

	if (presetId === 'cta_4col') {
		outer.label = 'Footer CTA + 4 Kolom';

		const ctaBanner = createNodeFromWidget('container');
		ctaBanner.label = 'Banner Ajakan';
		ctaBanner.styles = {
			display: 'flex',
			flexDirection: 'row',
			flexWrap: 'wrap',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: '1rem',
			width: '100%',
			backgroundColor: '#111827',
			color: '#f9fafb',
			borderRadius: '0.75rem',
			paddingTop: '1.5rem',
			paddingBottom: '1.5rem',
			paddingLeft: '1.75rem',
			paddingRight: '1.75rem'
		};
		const ctaText = createNodeFromWidget('heading');
		ctaText.settings = { text: 'Siap memulai proyek atau belanja sekarang?', tag: 'h3', align: 'left' };
		ctaText.styles = { color: '#f9fafb' };
		const ctaBtn = createNodeFromWidget('button');
		ctaBtn.settings = { ...ctaBtn.settings, label: 'Hubungi Kami', href: '/kontak', variant: 'secondary' };
		ctaBanner.children = [ctaText, ctaBtn];

		const grid = createNodeFromWidget('container');
		grid.label = 'Grid 4 Kolom';
		grid.styles = {
			display: 'grid',
			gridColumns: 'repeat(4, minmax(0, 1fr))',
			gap: '1.75rem',
			width: '100%',
			paddingTop: '0',
			paddingBottom: '0',
			paddingLeft: '0',
			paddingRight: '0'
		};
		grid.responsive = {
			tablet: { gridColumns: 'repeat(2, minmax(0, 1fr))' },
			mobile: { gridColumns: '1fr' }
		};

		const col1 = makeBareColumn('Identitas');
		const brand = createNodeFromWidget('site_brand');
		const desc = createNodeFromWidget('text_editor');
		desc.settings = { html: '<p>Solusi web dan toko online yang rapi, cepat, dan mudah dikelola.</p>' };
		col1.children = [brand, desc];

		const col2 = makeBareColumn('Layanan');
		const h2 = createNodeFromWidget('heading');
		h2.settings = { text: 'Layanan', tag: 'h4', align: 'left' };
		const menu1 = createNodeFromWidget('nav_menu');
		menu1.settings = {
			...menu1.settings,
			source: 'custom',
			layout: 'vertical',
			showMobileDrawer: false,
			items: [
				{ label: 'Katalog Toko', href: '/shop' },
				{ label: 'Artikel Blog', href: '/blog' },
				{ label: 'Tentang Kami', href: '/tentang' }
			]
		};
		col2.children = [h2, menu1];

		const col3 = makeBareColumn('Navigasi Footer');
		const h3 = createNodeFromWidget('heading');
		h3.settings = { text: 'Informasi', tag: 'h4', align: 'left' };
		const menu2 = createNodeFromWidget('nav_menu');
		menu2.settings = { ...menu2.settings, source: 'footer', layout: 'vertical', showMobileDrawer: false };
		col3.children = [h3, menu2];

		const col4 = makeBareColumn('Kontak');
		const h4 = createNodeFromWidget('heading');
		h4.settings = { text: 'Kontak', tag: 'h4', align: 'left' };
		const contact = createNodeFromWidget('text_editor');
		contact.settings = { html: '<p>halo@domainanda.com<br/>Senin - Jumat, 09.00 - 17.00</p>' };
		col4.children = [h4, contact];

		grid.children = [col1, col2, col3, col4];

		const divider = createNodeFromWidget('divider');
		const copy = createNodeFromWidget('text_editor');
		copy.settings = { html: '<p>© 2026 Hak Cipta Dilindungi.</p>' };

		wrapper.children = [ctaBanner, grid, divider, copy];
		outer.children = [wrapper];
		return [outer];
	}

	// Default: 'classic_3col' (Footer Profesional 4 Kolom)
	const grid = createNodeFromWidget('container');
	grid.label = 'Kolom Footer';
	grid.styles = {
		display: 'grid',
		gridColumns: 'minmax(0, 1.4fr) repeat(3, minmax(0, 1fr))',
		gap: '2rem',
		width: '100%',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};
	grid.responsive = {
		tablet: {
			gridColumns: 'repeat(2, minmax(0, 1fr))'
		},
		mobile: {
			gridColumns: '1fr'
		}
	};

	const col1 = makeBareColumn('Identitas');
	const brand = createNodeFromWidget('site_brand');
	const desc = createNodeFromWidget('text_editor');
	desc.settings = {
		html: '<p>Platform &amp; toko resmi dengan proses pemesanan transparan, pengiriman terlacak, serta pembayaran digital instan yang aman.</p>'
	};
	col1.children = [brand, desc];

	const col2 = makeBareColumn('Layanan & Toko');
	const h2 = createNodeFromWidget('heading');
	h2.settings = { text: 'Toko & Layanan', tag: 'h4', align: 'left' };
	const storeMenu = createNodeFromWidget('nav_menu');
	storeMenu.settings = {
		...storeMenu.settings,
		source: 'custom',
		layout: 'vertical',
		gap: '0.5rem',
		showMobileDrawer: false,
		items: [
			{ label: 'Katalog Produk', href: '/shop' },
			{ label: 'Keranjang Belanja', href: '/cart' },
			{ label: 'Cek Status Pesanan', href: '/shop/order' },
			{ label: 'Artikel & Panduan', href: '/blog' }
		]
	};
	col2.children = [h2, storeMenu];

	const col3 = makeBareColumn('Informasi & Legal');
	const h3 = createNodeFromWidget('heading');
	h3.settings = { text: 'Informasi & Legal', tag: 'h4', align: 'left' };
	const legalMenu = createNodeFromWidget('nav_menu');
	legalMenu.settings = {
		...legalMenu.settings,
		source: 'footer',
		layout: 'vertical',
		gap: '0.5rem',
		showMobileDrawer: false
	};
	col3.children = [h3, legalMenu];

	const col4 = makeBareColumn('Dukungan & Pembayaran');
	const h4 = createNodeFromWidget('heading');
	h4.settings = { text: 'Layanan Pelanggan', tag: 'h4', align: 'left' };
	const contact = createNodeFromWidget('text_editor');
	contact.settings = {
		html: '<p>Senin – Sabtu, 09.00 – 17.00 WIB<br/>Pembayaran: QRIS, Virtual Account, E-Wallet &amp; Transfer Bank</p>'
	};
	col4.children = [h4, contact];

	grid.children = [col1, col2, col3, col4];

	const divider = createNodeFromWidget('divider');
	const copy = createNodeFromWidget('text_editor');
	copy.settings = {
		html: '<p style="font-size:12px;">© 2026 Hak Cipta Dilindungi. Seluruh transaksi diproses melalui sistem pembayaran terverifikasi.</p>'
	};

	wrapper.children = [grid, divider, copy];
	outer.children = [wrapper];
	return [outer];
}

export function createDefaultFooterTree(): BuilderNode[] {
	return createFooterPresetTree('classic_3col');
}

export function createDefaultHomepageTree(): BuilderNode[] {
	// 1. Hero Section
	const heroOuter = createNodeFromWidget('container');
	heroOuter.label = 'Hero Utama';
	heroOuter.styles = {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		backgroundColor: 'var(--muted)',
		borderWidth: '0 0 1px 0',
		borderStyle: 'solid',
		borderColor: 'var(--border)',
		paddingTop: '4rem',
		paddingBottom: '4rem',
		paddingLeft: '1.5rem',
		paddingRight: '1.5rem'
	};
	heroOuter.responsive = {
		mobile: {
			paddingTop: '2.75rem',
			paddingBottom: '2.75rem',
			paddingLeft: '1rem',
			paddingRight: '1rem'
		}
	};

	const heroInner = createNodeFromWidget('container');
	heroInner.label = 'Konten Hero';
	heroInner.styles = {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '1.25rem',
		width: '100%',
		maxWidth: '52rem',
		marginLeft: 'auto',
		marginRight: 'auto',
		textAlign: 'center',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};

	const heroTitle = createNodeFromWidget('heading');
	heroTitle.settings = {
		text: 'Produk Berkualitas & Layanan Digital Terpercaya dalam Satu Tempat',
		tag: 'h1',
		align: 'center'
	};

	const heroDesc = createNodeFromWidget('text_editor');
	heroDesc.settings = {
		html: '<p style="text-align:center;">Temukan produk fisik pilihan, produk digital siap pakai, dan layanan profesional dengan harga transparan, ongkos kirim otomatis, serta pembayaran instan yang aman.</p>'
	};

	const heroActions = makeBareRow({ gap: '0.75rem', justifyContent: 'center' });
	heroActions.label = 'Tombol Hero';
	const ctaPrimary = createNodeFromWidget('button');
	ctaPrimary.settings = { label: 'Jelajahi Katalog', href: '/shop', variant: 'default' };
	const ctaSecondary = createNodeFromWidget('button');
	ctaSecondary.settings = { label: 'Cek Status Pesanan', href: '/shop/order', variant: 'outline' };
	heroActions.children = [ctaPrimary, ctaSecondary];

	heroInner.children = [heroTitle, heroDesc, heroActions];
	heroOuter.children = [heroInner];

	// 2. Keunggulan Layanan (3 Kolom)
	const featuresOuter = createNodeFromWidget('container');
	featuresOuter.label = 'Keunggulan Layanan';
	featuresOuter.styles = {
		display: 'flex',
		flexDirection: 'column',
		gap: '2rem',
		width: '100%',
		paddingTop: '3.5rem',
		paddingBottom: '3rem',
		paddingLeft: 'max(1.5rem, calc((100% - 72rem) / 2))',
		paddingRight: 'max(1.5rem, calc((100% - 72rem) / 2))'
	};

	const featuresHeading = createNodeFromWidget('heading');
	featuresHeading.settings = {
		text: 'Belanja Aman, Cepat, dan Transparan',
		tag: 'h2',
		align: 'center'
	};

	const featuresGrid = createNodeFromWidget('container');
	featuresGrid.label = 'Grid Keunggulan';
	featuresGrid.styles = {
		display: 'grid',
		gridColumns: 'repeat(3, minmax(0, 1fr))',
		gap: '1.25rem',
		width: '100%',
		paddingTop: '0',
		paddingBottom: '0',
		paddingLeft: '0',
		paddingRight: '0'
	};
	featuresGrid.responsive = {
		tablet: { gridColumns: 'repeat(2, minmax(0, 1fr))' },
		mobile: { gridColumns: '1fr' }
	};

	const feat1 = createNodeFromWidget('icon_box');
	feat1.settings = {
		icon: 'shield',
		iconSize: 26,
		title: 'Pembayaran Instan & Terverifikasi',
		description: 'Mendukung QRIS, Virtual Account bank nasional, e-wallet, dan transfer bank dengan konfirmasi status otomatis.',
		href: '/shop'
	};

	const feat2 = createNodeFromWidget('icon_box');
	feat2.settings = {
		icon: 'zap',
		iconSize: 26,
		title: 'Pengiriman Terlacak & Akses Digital',
		description: 'Produk fisik dikirim dengan perhitungan ongkir real-time dan resi resmi; produk digital terbuka otomatis setelah lunas.',
		href: '/shop/order'
	};

	const feat3 = createNodeFromWidget('icon_box');
	feat3.settings = {
		icon: 'check',
		iconSize: 26,
		title: 'Dukungan Pelanggan & Garansi Jelas',
		description: 'Pantau pesanan kapan saja lewat halaman akun atau nomor order, lengkap dengan kebijakan privasi dan ketentuan resmi.',
		href: '/terms'
	};

	featuresGrid.children = [feat1, feat2, feat3];
	featuresOuter.children = [featuresHeading, featuresGrid];

	// 3. FAQ Section
	const faqOuter = createNodeFromWidget('container');
	faqOuter.label = 'Pertanyaan Umum';
	faqOuter.styles = {
		display: 'flex',
		flexDirection: 'column',
		gap: '1.25rem',
		width: '100%',
		paddingTop: '1.5rem',
		paddingBottom: '3.5rem',
		paddingLeft: 'max(1.5rem, calc((100% - 52rem) / 2))',
		paddingRight: 'max(1.5rem, calc((100% - 52rem) / 2))'
	};

	const faqHeading = createNodeFromWidget('heading');
	faqHeading.settings = {
		text: 'Pertanyaan yang Sering Diajukan',
		tag: 'h2',
		align: 'center'
	};

	const faqList = createNodeFromWidget('accordion');
	faqList.settings = {
		items: [
			{
				title: 'Metode pembayaran apa saja yang tersedia?',
				content: 'Anda dapat membayar secara instan menggunakan QRIS, Virtual Account (BCA, BRI, Mandiri, BNI), E-Wallet, atau Transfer Bank Manual sesuai opsi di halaman checkout.'
			},
			{
				title: 'Kapan produk digital atau resi pengiriman tersedia?',
				content: 'Untuk pembayaran online instan, status pesanan otomatis terkonfirmasi dalam hitungan detik dan link produk digital langsung terbuka di halaman Cek Pesanan maupun Akun Saya.'
			},
			{
				title: 'Bagaimana cara melacak status pesanan saya?',
				content: 'Buka menu Cek Pesanan lalu masukkan nomor pesanan (contoh: KB-20261223-XXXX) beserta email yang digunakan saat checkout.'
			}
		]
	};

	faqOuter.children = [faqHeading, faqList];

	// 4. CTA Penutup
	const ctaOuter = createNodeFromWidget('container');
	ctaOuter.label = 'CTA Penutup';
	ctaOuter.styles = {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		paddingTop: '0',
		paddingBottom: '3.5rem',
		paddingLeft: 'max(1.5rem, calc((100% - 72rem) / 2))',
		paddingRight: 'max(1.5rem, calc((100% - 72rem) / 2))'
	};

	const ctaBox = createNodeFromWidget('message_box');
	ctaBox.settings = {
		variant: 'cta_dark',
		title: '',
		message: 'Siap memulai? Lihat katalog produk terbaru kami atau lacak pesanan Anda secara langsung.',
		dismissible: false,
		ctaLabel: 'Lihat Katalog Sekarang',
		ctaHref: '/shop',
		backgroundImage: ''
	};
	ctaOuter.children = [ctaBox];

	return [heroOuter, featuresOuter, faqOuter, ctaOuter];
}

export function getDefaultBuilderTree(docId: string): BuilderNode[] | null {
	if (docId === 'homepage') return createDefaultHomepageTree();
	if (docId === 'global:header') return createDefaultHeaderTree();
	if (docId === 'global:footer') return createDefaultFooterTree();
	return null;
}
