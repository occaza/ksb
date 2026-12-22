const CART_KEY = 'kb-store-cart';

export interface CartEntry {
	productId: string;
	title: string;
	slug: string;
	price: number;
	imageUrl: string;
	productType?: 'physical' | 'digital' | 'affiliate' | 'service';
	quantity: number;
}

class CartState {
	items = $state<CartEntry[]>([]);
	initialized = false;

	init() {
		if (this.initialized || typeof window === 'undefined') return;
		this.initialized = true;
		try {
			const raw = window.localStorage.getItem(CART_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					this.items = parsed;
				}
			}
		} catch {
			this.items = [];
		}
	}

	private persist() {
		if (typeof window === 'undefined') return;
		try {
			window.localStorage.setItem(CART_KEY, JSON.stringify(this.items));
		} catch {
			// ignore storage quota errors
		}
	}

	get count(): number {
		return this.items.reduce((sum, it) => sum + it.quantity, 0);
	}

	get subtotal(): number {
		return this.items.reduce((sum, it) => sum + it.price * it.quantity, 0);
	}

	get hasPhysicalItems(): boolean {
		return this.items.some((it) => (it.productType ?? 'physical') === 'physical');
	}

	addItem(entry: Omit<CartEntry, 'quantity'>, qty = 1) {
		this.init();
		const existing = this.items.find((it) => it.productId === entry.productId);
		if (existing) {
			this.items = this.items.map((it) =>
				it.productId === entry.productId
					? { ...it, quantity: Math.min(999, it.quantity + qty) }
					: it
			);
		} else {
			this.items = [...this.items, { ...entry, quantity: Math.max(1, qty) }];
		}
		this.persist();
	}

	updateQty(productId: string, quantity: number) {
		this.init();
		if (quantity <= 0) {
			this.removeItem(productId);
			return;
		}
		this.items = this.items.map((it) =>
			it.productId === productId ? { ...it, quantity: Math.min(999, quantity) } : it
		);
		this.persist();
	}

	removeItem(productId: string) {
		this.init();
		this.items = this.items.filter((it) => it.productId !== productId);
		this.persist();
	}

	clear() {
		this.items = [];
		this.persist();
	}

	syncFromLiveProducts(
		liveProducts: Array<{
			id: string;
			title: string;
			slug: string;
			price: number;
			imageUrl: string;
			productType?: CartEntry['productType'];
		}>
	) {
		this.init();
		if (this.items.length === 0 || liveProducts.length === 0) return;
		const byId = new Map(liveProducts.map((p) => [p.id, p]));
		let changed = false;
		this.items = this.items.map((it) => {
			const live = byId.get(it.productId);
			if (!live) return it;
			if (
				it.price !== live.price ||
				it.title !== live.title ||
				it.slug !== live.slug ||
				it.imageUrl !== live.imageUrl ||
				it.productType !== live.productType
			) {
				changed = true;
				return {
					...it,
					title: live.title,
					slug: live.slug,
					price: live.price,
					imageUrl: live.imageUrl,
					productType: live.productType
				};
			}
			return it;
		});
		if (changed) {
			this.persist();
		}
	}
}

export const cartStore = new CartState();
