import { error } from '@sveltejs/kit';
import { getModuleStateMap } from '#lib/server/module-store.js';
import { findOrderForCustomer, getStoreSettings } from '#lib/server/store-service.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const { moduleStates } = await parent();
	if (!moduleStates?.store) {
		throw error(404, 'Toko online belum diaktifkan.');
	}

	const orderNumber = url.searchParams.get('order')?.trim() ?? '';
	const email = url.searchParams.get('email')?.trim() ?? '';
	const storeSettings = await getStoreSettings(locals.supabase);

	let order = null;
	let notFound = false;
	if (orderNumber && email) {
		order = await findOrderForCustomer(orderNumber, email, locals.supabase);
		if (!order) notFound = true;
	}

	return {
		storeSettings,
		orderNumber,
		email,
		order,
		notFound
	};
};
