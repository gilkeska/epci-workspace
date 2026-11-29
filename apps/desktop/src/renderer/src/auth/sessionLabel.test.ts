import { describe, expect, it } from 'vitest';
import { readSessionLabel } from './sessionLabel';

function jwtWithPayload(payload: Record<string, string>): string {
	const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/u, '');
	const body = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
	return `${header}.${body}.sig`;
}

describe('readSessionLabel', () => {
	it('returns email when present in the payload', () => {
		const token = jwtWithPayload({ email: 'operator@plant.example' });
		expect(readSessionLabel(token)).toBe('operator@plant.example');
	});

	it('returns fallback for a null token', () => {
		expect(readSessionLabel(null)).toBe('Signed in');
	});

	it('returns fallback for malformed payload', () => {
		expect(readSessionLabel('not.a.jwt')).toBe('Signed in');
		expect(readSessionLabel('header.%%%invalid%%%')).toBe('Signed in');
	});
});
