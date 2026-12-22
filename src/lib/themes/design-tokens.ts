import { z } from 'zod';

export const fontPresetValues = ['sans', 'serif', 'mono'] as const;
export const radiusPresetValues = ['sharp', 'balanced', 'rounded'] as const;
export const containerWidthValues = ['standard', 'wide', 'full'] as const;

export const themeTokensSchema = z.object({
	fontPreset: z.enum(fontPresetValues).default('sans'),
	radiusPreset: z.enum(radiusPresetValues).default('balanced'),
	containerWidth: z.enum(containerWidthValues).default('wide')
});

export type ThemeTokens = z.infer<typeof themeTokensSchema>;

export const DEFAULT_THEME_TOKENS: ThemeTokens = {
	fontPreset: 'sans',
	radiusPreset: 'balanced',
	containerWidth: 'wide'
};

export const FONT_PRESET_MAP: Record<ThemeTokens['fontPreset'], { label: string; stack: string }> = {
	sans: {
		label: 'Modern Sans (Default)',
		stack: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
	},
	serif: {
		label: 'Editorial Serif',
		stack: 'Georgia, Cambria, "Times New Roman", Times, serif'
	},
	mono: {
		label: 'Tech Monospace',
		stack: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
	}
};

export const RADIUS_PRESET_MAP: Record<ThemeTokens['radiusPreset'], { label: string; value: string }> = {
	sharp: { label: 'Tajam (4px)', value: '0.25rem' },
	balanced: { label: 'Seimbang (8px)', value: '0.5rem' },
	rounded: { label: 'Membulat (14px)', value: '0.875rem' }
};

export const CONTAINER_WIDTH_MAP: Record<ThemeTokens['containerWidth'], { label: string; value: string }> = {
	standard: { label: 'Standar (1024px)', value: '64rem' },
	wide: { label: 'Lebar (1152px)', value: '72rem' },
	full: { label: 'Ekstra Lebar (1280px)', value: '80rem' }
};
