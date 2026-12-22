export interface AccentPreset {
	id: string;
	label: string;
	lightPrimary: string;
	lightPrimaryForeground: string;
	darkPrimary: string;
	darkPrimaryForeground: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
	{
		id: 'neutral',
		label: 'Neutral',
		lightPrimary: 'oklch(0.205 0 0)',
		lightPrimaryForeground: 'oklch(0.985 0 0)',
		darkPrimary: 'oklch(0.92 0 0)',
		darkPrimaryForeground: 'oklch(0.185 0 0)'
	},
	{
		id: 'slate',
		label: 'Slate',
		lightPrimary: 'oklch(0.279 0.041 260.031)',
		lightPrimaryForeground: 'oklch(0.984 0.003 247.858)',
		darkPrimary: 'oklch(0.869 0.022 252.894)',
		darkPrimaryForeground: 'oklch(0.208 0.042 265.755)'
	},
	{
		id: 'blue',
		label: 'Ocean Blue',
		lightPrimary: 'oklch(0.488 0.243 264.376)',
		lightPrimaryForeground: 'oklch(0.985 0.004 260)',
		darkPrimary: 'oklch(0.68 0.19 258)',
		darkPrimaryForeground: 'oklch(0.16 0.03 260)'
	},
	{
		id: 'indigo',
		label: 'Indigo',
		lightPrimary: 'oklch(0.457 0.24 277.023)',
		lightPrimaryForeground: 'oklch(0.985 0.004 277)',
		darkPrimary: 'oklch(0.71 0.18 277)',
		darkPrimaryForeground: 'oklch(0.16 0.03 277)'
	},
	{
		id: 'emerald',
		label: 'Emerald',
		lightPrimary: 'oklch(0.432 0.095 166.913)',
		lightPrimaryForeground: 'oklch(0.985 0.004 164)',
		darkPrimary: 'oklch(0.765 0.14 163.223)',
		darkPrimaryForeground: 'oklch(0.18 0.04 166)'
	},
	{
		id: 'teal',
		label: 'Teal',
		lightPrimary: 'oklch(0.45 0.11 184)',
		lightPrimaryForeground: 'oklch(0.985 0.004 184)',
		darkPrimary: 'oklch(0.76 0.13 184)',
		darkPrimaryForeground: 'oklch(0.18 0.04 184)'
	},
	{
		id: 'amber',
		label: 'Amber',
		lightPrimary: 'oklch(0.555 0.146 48.998)',
		lightPrimaryForeground: 'oklch(0.985 0.004 55)',
		darkPrimary: 'oklch(0.828 0.149 84.429)',
		darkPrimaryForeground: 'oklch(0.21 0.04 55)'
	},
	{
		id: 'rose',
		label: 'Rose',
		lightPrimary: 'oklch(0.514 0.222 16.935)',
		lightPrimaryForeground: 'oklch(0.985 0.004 16)',
		darkPrimary: 'oklch(0.712 0.194 13.428)',
		darkPrimaryForeground: 'oklch(0.18 0.04 16)'
	}
];

export function findAccentPreset(id: string): AccentPreset {
	return ACCENT_PRESETS.find((preset) => preset.id === id) ?? ACCENT_PRESETS[0];
}
