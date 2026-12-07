import { describe, expect, it } from 'vitest';
import { userFacingError } from './errorMessage';

describe('userFacingError', () => {
	it('never surfaces a raw not_found code', () => {
		const view = userFacingError(new Error('not_found'), 'Failed');
		expect(view.title).toBe('Document unavailable');
		expect(view.detail).not.toContain('not_found');
		expect(view.variant).toBe('info');
	});
});