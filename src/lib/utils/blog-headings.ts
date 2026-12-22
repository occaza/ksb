export interface ArticleHeading {
	id: string;
	text: string;
	level: 2 | 3;
}

function slugifyHeading(text: string): string {
	return (
		text
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-')
			.replace(/^-|-$/g, '') || 'bagian'
	);
}

function stripHtmlTags(raw: string): string {
	return raw
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.trim();
}

export function extractHeadingsAndInjectIds(html: string): {
	html: string;
	headings: ArticleHeading[];
} {
	const headings: ArticleHeading[] = [];
	const usedIds = new Map<string, number>();

	const transformed = html.replace(
		/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
		(match, levelStr: string, attrs: string, inner: string) => {
			const text = stripHtmlTags(inner);
			if (!text) return match;

			const baseId = slugifyHeading(text);
			const seen = usedIds.get(baseId) ?? 0;
			usedIds.set(baseId, seen + 1);
			const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;

			const level = levelStr === '3' ? 3 : 2;
			headings.push({ id, text, level });

			const cleanedAttrs = attrs.replace(/\s+id=(["']).*?\1/gi, '');
			return `<h${level}${cleanedAttrs} id="${id}">${inner}</h${level}>`;
		}
	);

	return { html: transformed, headings };
}
