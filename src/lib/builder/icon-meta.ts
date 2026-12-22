export interface BuilderIconMeta {
	id: string;
	label: string;
	category: 'umum' | 'bisnis' | 'komunikasi' | 'media' | 'ui';
}

export const BUILDER_ICON_META: BuilderIconMeta[] = [
	{ id: 'layers', label: 'Layers', category: 'umum' },
	{ id: 'sparkles', label: 'Sparkles', category: 'umum' },
	{ id: 'star', label: 'Star', category: 'umum' },
	{ id: 'heart', label: 'Heart', category: 'umum' },
	{ id: 'zap', label: 'Zap / Kilat', category: 'umum' },
	{ id: 'rocket', label: 'Rocket', category: 'umum' },
	{ id: 'award', label: 'Award / Penghargaan', category: 'umum' },
	{ id: 'shield-check', label: 'Shield Check', category: 'umum' },
	{ id: 'check', label: 'Check', category: 'ui' },
	{ id: 'check-circle', label: 'Check Circle', category: 'ui' },
	{ id: 'arrow-right', label: 'Arrow Right', category: 'ui' },
	{ id: 'search', label: 'Search', category: 'ui' },
	{ id: 'settings', label: 'Settings', category: 'ui' },
	{ id: 'bell', label: 'Bell / Notifikasi', category: 'ui' },
	{ id: 'lock', label: 'Lock / Keamanan', category: 'ui' },
	{ id: 'compass', label: 'Compass', category: 'ui' },
	{ id: 'globe', label: 'Globe', category: 'bisnis' },
	{ id: 'briefcase', label: 'Briefcase', category: 'bisnis' },
	{ id: 'building', label: 'Building / Kantor', category: 'bisnis' },
	{ id: 'shopping-bag', label: 'Shopping Bag', category: 'bisnis' },
	{ id: 'shopping-cart', label: 'Shopping Cart', category: 'bisnis' },
	{ id: 'credit-card', label: 'Credit Card', category: 'bisnis' },
	{ id: 'tag', label: 'Tag / Harga', category: 'bisnis' },
	{ id: 'trending-up', label: 'Trending Up', category: 'bisnis' },
	{ id: 'bar-chart', label: 'Bar Chart', category: 'bisnis' },
	{ id: 'users', label: 'Users / Tim', category: 'bisnis' },
	{ id: 'user', label: 'User / Profil', category: 'bisnis' },
	{ id: 'mail', label: 'Mail / Email', category: 'komunikasi' },
	{ id: 'phone', label: 'Phone / Telepon', category: 'komunikasi' },
	{ id: 'message-square', label: 'Chat / Pesan', category: 'komunikasi' },
	{ id: 'map-pin', label: 'Map Pin / Lokasi', category: 'komunikasi' },
	{ id: 'clock', label: 'Clock / Jam', category: 'komunikasi' },
	{ id: 'calendar', label: 'Calendar', category: 'komunikasi' },
	{ id: 'code', label: 'Code', category: 'media' },
	{ id: 'cpu', label: 'CPU / Teknologi', category: 'media' },
	{ id: 'palette', label: 'Palette / Desain', category: 'media' },
	{ id: 'camera', label: 'Camera / Foto', category: 'media' },
	{ id: 'video', label: 'Video', category: 'media' },
	{ id: 'book-open', label: 'Book / Edukasi', category: 'media' },
	{ id: 'file-text', label: 'Document', category: 'media' }
];
