import { error } from '@sveltejs/kit';
import { findAdminNavBySlug } from '#lib/core/admin-nav.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const section = findAdminNavBySlug(params.section);
	if (!section || section.slug === '') {
		error(404, 'Bagian admin tidak ditemukan.');
	}

	return { section };
};
