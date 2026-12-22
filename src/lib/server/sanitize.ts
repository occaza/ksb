import sanitizeHtml from 'sanitize-html';

export function sanitizeBlogHtml(dirty: string): string {
	return sanitizeHtml(dirty, {
		allowedTags: [
			'h2',
			'h3',
			'h4',
			'p',
			'br',
			'hr',
			'strong',
			'b',
			'em',
			'i',
			'u',
			's',
			'blockquote',
			'ul',
			'ol',
			'li',
			'code',
			'pre',
			'a',
			'img'
		],
		allowedAttributes: {
			a: ['href', 'target', 'rel'],
			img: ['src', 'alt', 'title']
		},
		allowedSchemes: ['http', 'https'],
		allowedSchemesAppliedToAttributes: ['href', 'src'],
		allowProtocolRelative: false,
		transformTags: {
			a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true)
		}
	});
}
