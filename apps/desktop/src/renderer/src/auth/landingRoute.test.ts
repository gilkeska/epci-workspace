import { describe, expect, it } from 'vitest';
import { landingRoute } from './landingRoute';

describe('landingRoute', () => {
	it('keeps OAuth and invite returns on the login route', () => {
		expect(landingRoute('?auth=complete')).toEqual({ pathname: '/login', search: '?auth=complete' });
		expect(landingRoute('?invite=token')).toEqual({ pathname: '/login', search: '?invite=token' });
		expect(landingRoute('?error=state_mismatch')).toEqual({
			pathname: '/login',
			search: '?error=state_mismatch',
		});
	});

	it('opens sign-in when the URL has no auth query', () => {
		expect(landingRoute('')).toEqual({ pathname: '/login', search: '' });
	});
});
