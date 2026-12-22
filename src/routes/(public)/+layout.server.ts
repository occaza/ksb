import { getAnalyticsSettings } from '#lib/server/analytics-store.js';
import { getBuilderDocument } from '#lib/server/builder-store.js';
import { listNavigationItems } from '#lib/server/content-store.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, parent }) => {
	const { moduleStates } = await parent();
	const contentEnabled = moduleStates?.content ?? true;
	const analyticsEnabled = moduleStates?.analytics ?? false;

	const [items, analytics, headerDoc, footerDoc] = await Promise.all([
		contentEnabled ? listNavigationItems(locals.supabase, true) : Promise.resolve([]),
		analyticsEnabled ? getAnalyticsSettings(locals.supabase) : Promise.resolve(null),
		getBuilderDocument('global:header', locals.supabase),
		getBuilderDocument('global:footer', locals.supabase)
	]);

	return {
		headerNav: items.filter((item) => item.location === 'header'),
		footerNav: items.filter((item) => item.location === 'footer'),
		analytics,
		customHeaderTree: headerDoc.tree.length > 0 ? headerDoc.tree : null,
		customFooterTree: footerDoc.tree.length > 0 ? footerDoc.tree : null
	};
};
