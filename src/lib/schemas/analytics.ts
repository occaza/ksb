import { z } from 'zod';

const optionalId = (pattern: RegExp, message: string) =>
	z
		.string()
		.trim()
		.transform((val) => val)
		.refine((val) => val === '' || pattern.test(val), message);

const adSlotId = optionalId(/^[0-9]{6,20}$/, 'Format Ad Slot ID harus berupa 6-20 digit angka.');

export const analyticsSettingsSchema = z.object({
	gaMeasurementId: optionalId(
		/^G-[A-Z0-9]{6,16}$/,
		'Format Google Analytics 4 harus seperti G-XXXXXXXXXX.'
	),
	googleAdsId: optionalId(/^AW-[0-9]{6,16}$/, 'Format Google Ads ID harus seperti AW-123456789.'),
	googleAdsenseClientId: optionalId(
		/^ca-pub-[0-9]{10,20}$/,
		'Format Google AdSense harus seperti ca-pub-1234567890123456.'
	),
	gtmContainerId: optionalId(
		/^GTM-[A-Z0-9]{4,12}$/,
		'Format Google Tag Manager harus seperti GTM-XXXXXXX.'
	),
	metaPixelId: optionalId(/^[0-9]{10,20}$/, 'Format Meta Pixel ID harus berupa 10-20 digit angka.'),
	adSlotBlogList: adSlotId,
	adSlotPostTop: adSlotId,
	adSlotPostSidebar: adSlotId,
	adSlotPostBottom: adSlotId,
	adPreviewEnabled: z.boolean().default(false)
});

export type AnalyticsSettings = z.infer<typeof analyticsSettingsSchema>;

export const DEFAULT_ANALYTICS_SETTINGS: AnalyticsSettings = {
	gaMeasurementId: '',
	googleAdsId: '',
	googleAdsenseClientId: '',
	gtmContainerId: '',
	metaPixelId: '',
	adSlotBlogList: '',
	adSlotPostTop: '',
	adSlotPostSidebar: '',
	adSlotPostBottom: '',
	adPreviewEnabled: false
};
