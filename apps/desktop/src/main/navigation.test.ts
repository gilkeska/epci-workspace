import { describe, expect, it } from 'vitest';
import { isAllowedAppNavigation } from './navigation';

const app = 'http://127.0.0.1:8790';

describe('isAllowedAppNavigation', () => {
	it('allows same origin and keska auth', () => {
		expect(isAllowedAppNavigation(`${app}/login`, app)).toBe(true);
		expect(isAllowedAppNavigation('https://auth2.keska.dev/api/v1/auth/foo', app)).toBe(true);
		expect(isAllowedAppNavigation('https://epci.app.keska.dev/login', app)).toBe(true);
	});

	it('allows known OAuth providers', () => {
		expect(isAllowedAppNavigation('https://accounts.google.com/o/oauth2/v2/auth', app)).toBe(true);
		expect(isAllowedAppNavigation('https://accounts.youtube.com/accounts/CheckCookie', app)).toBe(true);
	});

	it('blocks arbitrary sites', () => {
		expect(isAllowedAppNavigation('https://evil.example/phish', app)).toBe(false);
	});
});
