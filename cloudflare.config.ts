export default {
	worker: {
		name: 'ksb',
		compatibilityDate: '2026-12-16',
		compatibilityFlags: ['nodejs_compat'],
		workersDev: false,
		previewUrls: false,
		env: {
			MEDIA_BUCKET: {
				type: 'r2',
				name: 'karsabuilder-media'
			}
		}
	}
};
