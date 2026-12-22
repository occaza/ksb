import type { BuilderNode } from '#lib/builder/types.js';
import type { IndustryPreset, PresetCategory } from '#lib/schemas/preset.js';

export const PRESET_CATEGORIES: PresetCategory[] = [
	{
		id: 'company-profile',
		name: 'Company Profile',
		description: 'Struktur profil perusahaan, layanan, indikator kepercayaan, dan kontak bisnis.'
	},
	{
		id: 'portfolio',
		name: 'Portfolio',
		description: 'Komposisi editorial, showcase karya pilihan, keahlian, dan ajakan kolaborasi.'
	},
	{
		id: 'agency',
		name: 'Agency / Studio',
		description: 'Positioning studio kreatif, daftar kapabilitas, proyek pilihan, dan tim.'
	},
	{
		id: 'restaurant',
		name: 'Restaurant / Cafe',
		description: 'Sorotan menu andalan, cerita dapur, jam operasional, dan reservasi.'
	},
	{
		id: 'saas',
		name: 'SaaS / Startup',
		description: 'Hero produk terfokus, pilar nilai utama, alur kerja, dan konversi.'
	},
	{
		id: 'online-store',
		name: 'Online Store',
		description: 'Etalase produk unggulan, kategori belanja, keunggulan, dan alur pesan.'
	},
	{
		id: 'real-estate',
		name: 'Property / Real Estate',
		description: 'Sorotan properti, spesifikasi unit, keunggulan lokasi, dan kontak agen.'
	},
	{
		id: 'personal-brand',
		name: 'Personal Brand',
		description: 'Profil personal, arsip tulisan atau karya, serta tautan kontak langsung.'
	}
];

function node(
	id: string,
	type: string,
	settings: Record<string, unknown>,
	styles: BuilderNode['styles'] = {},
	children: BuilderNode[] = [],
	label?: string
): BuilderNode {
	return {
		id,
		type,
		label: label ?? type,
		hidden: false,
		settings,
		styles,
		responsive: {},
		classes: [],
		children
	};
}

const presets: IndustryPreset[] = [
	{
		id: 'corporate-professional',
		slug: 'corporate-professional',
		name: 'Corporate Professional',
		category: 'company-profile',
		description:
			'Hero split 2-kolom dengan ringkasan perusahaan, grid layanan 3-kolom, metrik kunci, dan banner kontak.',
		schemaVersion: 1,
		tags: ['corporate', 'b2b', 'services', 'split-hero'],
		featured: true,
		designTokens: {
			primaryColor: '#0f172a',
			accentColor: '#2563eb',
			containerMaxWidth: '1120px'
		},
		requiredFeatures: ['container', 'heading', 'text_editor', 'button', 'divider'],
		createdAt: '2026-12-09T00:00:00.000Z',
		updatedAt: '2026-12-09T00:00:00.000Z',
		pages: [
			{
				id: 'home',
				slug: 'home',
				title: 'Beranda Perusahaan',
				isHomepage: true,
				documentTree: [
					node(
						'corp-hero',
						'container',
						{},
						{
							display: 'grid',
							gridColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
							gap: '2rem',
							alignItems: 'center',
							paddingTop: '2.5rem',
							paddingBottom: '2.5rem',
							paddingLeft: '2rem',
							paddingRight: '2rem',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'var(--border)',
							borderRadius: '0.75rem',
							backgroundColor: 'var(--card)'
						},
						[
							node(
								'corp-hero-left',
								'container',
								{},
								{ display: 'flex', flexDirection: 'column', gap: '1rem' },
								[
									node(
										'corp-h1',
										'heading',
										{ text: 'Mitra Strategis Transformasi Operasional Bisnis', tag: 'h1' },
										{ fontSize: '2.25rem', fontWeight: '700', lineHeight: '1.15' }
									),
									node('corp-intro', 'text_editor', {
										html: '<p>[Contoh Profil Perusahaan] Kami membantu organisasi merancang sistem kerja yang terukur, efisien, dan siap berkembang.</p>'
									}),
									node(
										'corp-hero-actions',
										'container',
										{},
										{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '0.75rem' },
										[
											node('corp-cta-1', 'button', {
												label: 'Konsultasi Bisnis',
												href: '#kontak-perusahaan',
												variant: 'default',
												newTab: false
											}),
											node('corp-cta-2', 'button', {
												label: 'Pelajari Layanan',
												href: '#layanan-perusahaan',
												variant: 'outline',
												newTab: false
											})
										]
									)
								],
								'Kolom Kiri Hero'
							),
							node(
								'corp-hero-right',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.75rem',
									paddingTop: '1.5rem',
									paddingBottom: '1.5rem',
									paddingLeft: '1.5rem',
									paddingRight: '1.5rem',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--muted)'
								},
								[
									node(
										'corp-summary-title',
										'heading',
										{ text: 'Fokus Industri & Kapabilitas', tag: 'h3' },
										{ fontSize: '1.125rem', fontWeight: '600' }
									),
									node('corp-summary-list', 'text_editor', {
										html: '<ul><li>Audit &amp; arsitektur proses bisnis</li><li>Implementasi sistem terintegrasi</li><li>Pendampingan tim dan tata kelola</li></ul>'
									})
								],
								'Panel Ringkasan'
							)
						],
						'Hero Split Perusahaan'
					),
					node('corp-spacer-1', 'spacer', { height: '2rem' }),
					node(
						'corp-services-wrap',
						'container',
						{},
						{ display: 'flex', flexDirection: 'column', gap: '1.25rem' },
						[
							node(
								'corp-services-head',
								'heading',
								{ text: 'Layanan Inti Perusahaan', tag: 'h2' },
								{ fontSize: '1.5rem', fontWeight: '600' }
							),
							node(
								'corp-services-grid',
								'container',
								{},
								{
									display: 'grid',
									gridColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
									gap: '1rem'
								},
								[
									node(
										'corp-srv-1',
										'container',
										{},
										{
											display: 'flex',
											flexDirection: 'column',
											gap: '0.5rem',
											paddingTop: '1.25rem',
											paddingBottom: '1.25rem',
											paddingLeft: '1.25rem',
											paddingRight: '1.25rem',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'var(--border)',
											borderRadius: '0.5rem',
											backgroundColor: 'var(--card)'
										},
										[
											node('corp-srv-1-ic', 'icon', { name: 'layers', size: 22 }),
											node(
												'corp-srv-1-h',
												'heading',
												{ text: 'Konsultasi Arsitektur', tag: 'h3' },
												{ fontSize: '1.05rem', fontWeight: '600' }
											),
											node('corp-srv-1-p', 'text_editor', {
												html: '<p>Pemetaan kebutuhan dan perancangan solusi sesuai skala perusahaan.</p>'
											})
										],
										'Kartu Layanan 1'
									),
									node(
										'corp-srv-2',
										'container',
										{},
										{
											display: 'flex',
											flexDirection: 'column',
											gap: '0.5rem',
											paddingTop: '1.25rem',
											paddingBottom: '1.25rem',
											paddingLeft: '1.25rem',
											paddingRight: '1.25rem',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'var(--border)',
											borderRadius: '0.5rem',
											backgroundColor: 'var(--card)'
										},
										[
											node('corp-srv-2-ic', 'icon', { name: 'globe', size: 22 }),
											node(
												'corp-srv-2-h',
												'heading',
												{ text: 'Implementasi Sistem', tag: 'h3' },
												{ fontSize: '1.05rem', fontWeight: '600' }
											),
											node('corp-srv-2-p', 'text_editor', {
												html: '<p>Pengembangan modul inti yang teruji dan mudah dipelihara.</p>'
											})
										],
										'Kartu Layanan 2'
									),
									node(
										'corp-srv-3',
										'container',
										{},
										{
											display: 'flex',
											flexDirection: 'column',
											gap: '0.5rem',
											paddingTop: '1.25rem',
											paddingBottom: '1.25rem',
											paddingLeft: '1.25rem',
											paddingRight: '1.25rem',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'var(--border)',
											borderRadius: '0.5rem',
											backgroundColor: 'var(--card)'
										},
										[
											node('corp-srv-3-ic', 'icon', { name: 'check', size: 22 }),
											node(
												'corp-srv-3-h',
												'heading',
												{ text: 'Dukungan Terkelola', tag: 'h3' },
												{ fontSize: '1.05rem', fontWeight: '600' }
											),
											node('corp-srv-3-p', 'text_editor', {
												html: '<p>Pemantauan berkala dan pemeliharaan berkelanjutan.</p>'
											})
										],
										'Kartu Layanan 3'
									)
								],
								'Grid Layanan 3 Kolom'
							)
						],
						'Bagian Layanan'
					),
					node('corp-spacer-2', 'spacer', { height: '2rem' }),
					node(
						'corp-cta-box',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'row',
							flexWrap: 'wrap',
							justifyContent: 'space-between',
							alignItems: 'center',
							gap: '1rem',
							paddingTop: '1.75rem',
							paddingBottom: '1.75rem',
							paddingLeft: '2rem',
							paddingRight: '2rem',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'var(--border)',
							borderRadius: '0.75rem',
							backgroundColor: 'var(--muted)'
						},
						[
							node(
								'corp-cta-text',
								'container',
								{},
								{ display: 'flex', flexDirection: 'column', gap: '0.25rem' },
								[
									node(
										'corp-cta-h',
										'heading',
										{ text: 'Diskusikan Kebutuhan Tim Anda', tag: 'h2' },
										{ fontSize: '1.25rem', fontWeight: '600' }
									),
									node('corp-cta-p', 'text_editor', {
										html: '<p>Hubungi tim kami di kontak@perusahaan-contoh.id untuk penjadwalan.</p>'
									})
								]
							),
							node('corp-cta-btn', 'button', {
								label: 'Hubungi Kami',
								href: 'mailto:kontak@perusahaan-contoh.id',
								variant: 'default',
								newTab: false
							})
						],
						'Banner Kontak'
					)
				]
			},
			{
				id: 'about',
				slug: 'tentang',
				title: 'Tentang Perusahaan',
				isHomepage: false,
				documentTree: []
			},
			{
				id: 'services',
				slug: 'layanan',
				title: 'Layanan',
				isHomepage: false,
				documentTree: []
			}
		]
	},
	{
		id: 'minimal-designer-portfolio',
		slug: 'minimal-designer-portfolio',
		name: 'Minimal Designer Portfolio',
		category: 'portfolio',
		description:
			'Tipografi editorial besar, tata letak karya asimetris 2-kolom, ringkasan keahlian, dan kontak ringkas.',
		schemaVersion: 1,
		tags: ['portfolio', 'editorial', 'minimal', 'asymmetric'],
		featured: true,
		designTokens: {
			primaryColor: '#171717',
			accentColor: '#525252',
			containerMaxWidth: '960px'
		},
		requiredFeatures: ['container', 'heading', 'text_editor', 'divider', 'button'],
		createdAt: '2026-12-09T00:00:00.000Z',
		updatedAt: '2026-12-09T00:00:00.000Z',
		pages: [
			{
				id: 'home',
				slug: 'home',
				title: 'Beranda Portfolio',
				isHomepage: true,
				documentTree: [
					node(
						'port-intro',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'column',
							gap: '1rem',
							maxWidth: '46rem',
							paddingTop: '2rem',
							paddingBottom: '2rem'
						},
						[
							node(
								'port-h1',
								'heading',
								{ text: '[Nama Kreator] — Desainer Produk & Pengembang Web.', tag: 'h1' },
								{ fontSize: '2.5rem', fontWeight: '600', lineHeight: '1.12' }
							),
							node('port-bio', 'text_editor', {
								html: '<p>Merancang antarmuka yang jernih, sistem desain modular, dan produk web yang nyaman digunakan.</p>'
							}),
							node('port-btn', 'button', {
								label: 'Lihat Karya Pilihan',
								href: '#karya-pilihan',
								variant: 'outline',
								newTab: false
							})
						],
						'Editorial Intro'
					),
					node('port-div-1', 'divider', { lineStyle: 'solid', thickness: '1px' }),
					node(
						'port-work-wrap',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'column',
							gap: '1.5rem',
							paddingTop: '1.5rem',
							paddingBottom: '1.5rem'
						},
						[
							node(
								'port-work-h2',
								'heading',
								{ text: 'Karya Pilihan', tag: 'h2' },
								{ fontSize: '1.5rem', fontWeight: '600' }
							),
							node(
								'port-work-grid',
								'container',
								{},
								{
									display: 'grid',
									gridColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
									gap: '1.5rem'
								},
								[
									node(
										'port-proj-1',
										'container',
										{},
										{
											display: 'flex',
											flexDirection: 'column',
											gap: '0.75rem',
											paddingTop: '1.5rem',
											paddingBottom: '1.5rem',
											paddingLeft: '1.5rem',
											paddingRight: '1.5rem',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'var(--border)',
											borderRadius: '0.5rem'
										},
										[
											node(
												'port-proj-1-h',
												'heading',
												{ text: '01. Sistem Inventaris Ritel', tag: 'h3' },
												{ fontSize: '1.15rem', fontWeight: '600' }
											),
											node('port-proj-1-p', 'text_editor', {
												html: '<p>Perancangan ulang alur pencatatan stok multi-gudang dan dasbor operasional.</p>'
											})
										],
										'Proyek 1'
									),
									node(
										'port-proj-2',
										'container',
										{},
										{
											display: 'flex',
											flexDirection: 'column',
											gap: '0.75rem',
											paddingTop: '1.5rem',
											paddingBottom: '1.5rem',
											paddingLeft: '1.5rem',
											paddingRight: '1.5rem',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'var(--border)',
											borderRadius: '0.5rem'
										},
										[
											node(
												'port-proj-2-h',
												'heading',
												{ text: '02. Portal Publikasi Editorial', tag: 'h3' },
												{ fontSize: '1.15rem', fontWeight: '600' }
											),
											node('port-proj-2-p', 'text_editor', {
												html: '<p>Situs baca independen dengan hierarki tipografi dan navigasi arsip yang ringan.</p>'
											})
										],
										'Proyek 2'
									)
								],
								'Grid Proyek'
							)
						],
						'Showcase Karya'
					),
					node('port-div-2', 'divider', { lineStyle: 'solid', thickness: '1px' }),
					node(
						'port-contact',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'row',
							flexWrap: 'wrap',
							justifyContent: 'space-between',
							alignItems: 'center',
							gap: '1rem',
							paddingTop: '1.5rem'
						},
						[
							node('port-contact-p', 'text_editor', {
								html: '<p>Terbuka untuk kolaborasi proyek desain &amp; pengembangan produk.</p>'
							}),
							node('port-contact-btn', 'button', {
								label: 'Kirim Email',
								href: 'mailto:halo@kreator-contoh.id',
								variant: 'default',
								newTab: false
							})
						],
						'Kontak Portfolio'
					)
				]
			},
			{
				id: 'work',
				slug: 'karya',
				title: 'Arsip Karya',
				isHomepage: false,
				documentTree: []
			}
		]
	},
	{
		id: 'modern-restaurant',
		slug: 'modern-restaurant',
		name: 'Modern Restaurant & Cafe',
		category: 'restaurant',
		description:
			'Hero terpusat bertema kuliner, sorotan menu andalan 2-kolom, cerita dapur, dan informasi jam buka serta reservasi.',
		schemaVersion: 1,
		tags: ['restaurant', 'cafe', 'menu', 'reservation'],
		featured: true,
		designTokens: {
			primaryColor: '#7c2d12',
			accentColor: '#d97706',
			containerMaxWidth: '1040px'
		},
		requiredFeatures: ['container', 'heading', 'text_editor', 'button', 'divider'],
		createdAt: '2026-12-09T00:00:00.000Z',
		updatedAt: '2026-12-09T00:00:00.000Z',
		pages: [
			{
				id: 'home',
				slug: 'home',
				title: 'Beranda Restoran',
				isHomepage: true,
				documentTree: [
					node(
						'rest-hero',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							gap: '1rem',
							textAlign: 'center',
							paddingTop: '3rem',
							paddingBottom: '3rem',
							paddingLeft: '2rem',
							paddingRight: '2rem',
							borderRadius: '0.75rem',
							backgroundColor: 'var(--muted)'
						},
						[
							node(
								'rest-h1',
								'heading',
								{ text: 'Sajian Hangat dari Bahan Segar Setiap Hari', tag: 'h1' },
								{ fontSize: '2.25rem', fontWeight: '700', textAlign: 'center' }
							),
							node('rest-sub', 'text_editor', {
								html: '<p>[Nama Restoran] menghadirkan racikan masakan rumahan dan kopi seduh manual dalam suasana santai.</p>'
							}),
							node('rest-btn', 'button', {
								label: 'Reservasi Meja',
								href: '#reservasi',
								variant: 'default',
								newTab: false
							})
						],
						'Hero Restoran'
					),
					node('rest-sp-1', 'spacer', { height: '1.5rem' }),
					node(
						'rest-menu-grid',
						'container',
						{},
						{
							display: 'grid',
							gridColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
							gap: '1.5rem'
						},
						[
							node(
								'rest-menu-1',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.75rem',
									paddingTop: '1.5rem',
									paddingBottom: '1.5rem',
									paddingLeft: '1.5rem',
									paddingRight: '1.5rem',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'var(--border)',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--card)'
								},
								[
									node(
										'rest-menu-1-h',
										'heading',
										{ text: 'Menu Andalan', tag: 'h2' },
										{ fontSize: '1.25rem', fontWeight: '600' }
									),
									node('rest-menu-1-list', 'text_editor', {
										html: '<ul><li><strong>Hidangan Utama A</strong> — [Contoh Deskripsi &amp; Harga]</li><li><strong>Hidangan Utama B</strong> — [Contoh Deskripsi &amp; Harga]</li><li><strong>Minuman Spesial</strong> — [Contoh Deskripsi &amp; Harga]</li></ul>'
									})
								],
								'Daftar Menu Andalan'
							),
							node(
								'rest-hours',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.75rem',
									paddingTop: '1.5rem',
									paddingBottom: '1.5rem',
									paddingLeft: '1.5rem',
									paddingRight: '1.5rem',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'var(--border)',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--card)'
								},
								[
									node(
										'rest-hours-h',
										'heading',
										{ text: 'Jam Buka & Lokasi', tag: 'h2' },
										{ fontSize: '1.25rem', fontWeight: '600' }
									),
									node('rest-hours-p', 'text_editor', {
										html: '<p>Senin - Minggu: 08.00 - 22.00 WIB<br>Alamat: [Contoh Alamat Restoran]</p>'
									}),
									node('rest-hours-btn', 'button', {
										label: 'Hubungi via Telepon',
										href: 'tel:+6281200000000',
										variant: 'outline',
										newTab: false
									})
								],
								'Jam Operasional'
							)
						],
						'Menu & Jam Buka'
					)
				]
			},
			{
				id: 'menu',
				slug: 'menu',
				title: 'Daftar Menu',
				isHomepage: false,
				documentTree: []
			}
		]
	},
	{
		id: 'saas-startup-landing',
		slug: 'saas-startup-landing',
		name: 'SaaS Startup Landing',
		category: 'saas',
		description:
			'Hero terpusat konversi tinggi dengan dua tombol aksi, 3 kolom fitur utama produk, dan blok ajakan uji coba.',
		schemaVersion: 1,
		tags: ['saas', 'startup', 'product', 'landing'],
		featured: false,
		designTokens: {
			primaryColor: '#09090b',
			accentColor: '#10b981',
			containerMaxWidth: '1120px'
		},
		requiredFeatures: ['container', 'heading', 'text_editor', 'button', 'icon'],
		createdAt: '2026-12-09T00:00:00.000Z',
		updatedAt: '2026-12-09T00:00:00.000Z',
		pages: [
			{
				id: 'home',
				slug: 'home',
				title: 'Beranda Produk SaaS',
				isHomepage: true,
				documentTree: [
					node(
						'saas-hero',
						'container',
						{},
						{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							gap: '1.25rem',
							textAlign: 'center',
							paddingTop: '3rem',
							paddingBottom: '2.5rem'
						},
						[
							node(
								'saas-h1',
								'heading',
								{ text: 'Kelola Alur Kerja Tim dalam Satu Ruang Terpadu', tag: 'h1' },
								{ fontSize: '2.5rem', fontWeight: '700', lineHeight: '1.12', textAlign: 'center' }
							),
							node('saas-sub', 'text_editor', {
								html: '<p>Kurangi pekerjaan berulang dengan otomatisasi ringan, pelaporan jelas, dan kontrol akses berbasis peran.</p>'
							}),
							node(
								'saas-btns',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'row',
									flexWrap: 'wrap',
									justifyContent: 'center',
									gap: '0.75rem'
								},
								[
									node('saas-btn-1', 'button', {
										label: 'Coba Gratis',
										href: '/login',
										variant: 'default',
										newTab: false
									}),
									node('saas-btn-2', 'button', {
										label: 'Pelajari Fitur',
										href: '#fitur-produk',
										variant: 'outline',
										newTab: false
									})
								]
							)
						],
						'Hero Produk SaaS'
					),
					node(
						'saas-pillars',
						'container',
						{},
						{
							display: 'grid',
							gridColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
							gap: '1rem'
						},
						[
							node(
								'saas-p1',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.5rem',
									paddingTop: '1.25rem',
									paddingBottom: '1.25rem',
									paddingLeft: '1.25rem',
									paddingRight: '1.25rem',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'var(--border)',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--card)'
								},
								[
									node('saas-p1-ic', 'icon', { name: 'sparkles', size: 20 }),
									node(
										'saas-p1-h',
										'heading',
										{ text: 'Alur Otomatis', tag: 'h3' },
										{ fontSize: '1rem', fontWeight: '600' }
									),
									node('saas-p1-t', 'text_editor', {
										html: '<p>Pemicu tugas otomatis tanpa konfigurasi rumit.</p>'
									})
								]
							),
							node(
								'saas-p2',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.5rem',
									paddingTop: '1.25rem',
									paddingBottom: '1.25rem',
									paddingLeft: '1.25rem',
									paddingRight: '1.25rem',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'var(--border)',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--card)'
								},
								[
									node('saas-p2-ic', 'icon', { name: 'layers', size: 20 }),
									node(
										'saas-p2-h',
										'heading',
										{ text: 'Struktur Modular', tag: 'h3' },
										{ fontSize: '1rem', fontWeight: '600' }
									),
									node('saas-p2-t', 'text_editor', {
										html: '<p>Aktifkan modul yang benar-benar dibutuhkan tim Anda.</p>'
									})
								]
							),
							node(
								'saas-p3',
								'container',
								{},
								{
									display: 'flex',
									flexDirection: 'column',
									gap: '0.5rem',
									paddingTop: '1.25rem',
									paddingBottom: '1.25rem',
									paddingLeft: '1.25rem',
									paddingRight: '1.25rem',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'var(--border)',
									borderRadius: '0.5rem',
									backgroundColor: 'var(--card)'
								},
								[
									node('saas-p3-ic', 'icon', { name: 'arrow-right', size: 20 }),
									node(
										'saas-p3-h',
										'heading',
										{ text: 'Mulai Cepat', tag: 'h3' },
										{ fontSize: '1rem', fontWeight: '600' }
									),
									node('saas-p3-t', 'text_editor', {
										html: '<p>Siap dipakai dalam hitungan menit dengan preset bawaan.</p>'
									})
								]
							)
						],
						'Pilar Fitur SaaS'
					)
				]
			}
		]
	}
];

export function listPresetCategories(): PresetCategory[] {
	return [...PRESET_CATEGORIES];
}

export function listIndustryPresets(categoryId?: string): IndustryPreset[] {
	if (!categoryId || categoryId === 'all') {
		return [...presets];
	}
	return presets.filter((p) => p.category === categoryId);
}

export function getIndustryPresetById(id: string): IndustryPreset | undefined {
	return presets.find((p) => p.id === id);
}

export function registerIndustryPreset(preset: IndustryPreset): void {
	const existingIndex = presets.findIndex((p) => p.id === preset.id);
	if (existingIndex >= 0) {
		presets[existingIndex] = preset;
	} else {
		presets.push(preset);
	}
}
