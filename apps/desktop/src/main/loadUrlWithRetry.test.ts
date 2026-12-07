import { describe, expect, it } from 'vitest';
import { loadUrlWithRetry } from './loadUrlWithRetry';

describe('loadUrlWithRetry', () => {
	it('returns once a load succeeds', async () => {
		const loads: string[] = [];
		let attempt = 0;
		await loadUrlWithRetry(
			async (url) => {
				loads.push(url);
				attempt += 1;
				if (attempt < 3) throw new Error('ERR_FAILED');
			},
			'https://epci.app.keska.dev/',
			{ attempts: 5, delayMs: 1, sleep: async () => {} },
		);
		expect(loads).toEqual([
			'https://epci.app.keska.dev/',
			'https://epci.app.keska.dev/',
			'https://epci.app.keska.dev/',
		]);
	});

	it('throws the last error when every attempt fails', async () => {
		await expect(
			loadUrlWithRetry(
				async () => {
					throw new Error('ERR_FAILED');
				},
				'https://epci.app.keska.dev/',
				{ attempts: 2, delayMs: 1, sleep: async () => {} },
			),
		).rejects.toThrow('ERR_FAILED');
	});
});
