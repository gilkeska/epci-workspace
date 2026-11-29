import { describe, expect, it } from 'vitest';
import { resolveKeskaAuthBaseUrl } from './resolveKeskaAuthBaseUrl';

describe('resolveKeskaAuthBaseUrl', () => {
	it('uses configured https origin without trailing slash', () => {
		expect(resolveKeskaAuthBaseUrl('https://auth2.keska.dev/')).toBe('https://auth2.keska.dev');
	});

	it('falls back to provided origin when unset', () => {
		expect(resolveKeskaAuthBaseUrl(undefined, 'https://epci.app.keska.dev')).toBe('https://epci.app.keska.dev');
	});
});
