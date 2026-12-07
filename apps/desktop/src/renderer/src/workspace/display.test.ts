import { describe, expect, it } from 'vitest';
import { absoluteTime, firstName, personDisplay, personTitle, relativeTime } from './display';

const NOW = new Date('2026-05-01T12:00:00Z');

describe('relativeTime', () => {
	it('says "2 min ago" style wording, never ISO', () => {
		expect(relativeTime('2026-05-01T11:58:00Z', NOW)).toBe('2 min ago');
		expect(relativeTime('2026-05-01T11:59:40Z', NOW)).toBe('just now');
		expect(relativeTime('2026-05-01T09:00:00Z', NOW)).toBe('3 h ago');
		expect(relativeTime('2026-04-24T12:00:00Z', NOW)).toBe('1 week ago');
		expect(relativeTime('2025-05-01T12:00:00Z', NOW)).toBe('1 year ago');
	});

	it('keeps unparseable values as-is and never emits an ISO string', () => {
		expect(relativeTime('2026-05-01T11:58:00Z', NOW)).not.toContain('2026-');
		expect(relativeTime('not a date', NOW)).toBe('not a date');
	});

	it('absolute time has no ISO "T" separator', () => {
		expect(absoluteTime('2026-05-01T11:58:00Z', NOW)).not.toContain('T');
		expect(absoluteTime('2026-04-01T11:58:00Z', NOW)).toContain('Apr');
	});
});

describe('person display', () => {
	it('shows the first name with full name and role on hover', () => {
		const display = personDisplay('Ola Berg', 'Emergency planning');
		expect(display.firstName).toBe('Ola');
		expect(firstName('Kari Nordnes')).toBe('Kari');
		expect(personTitle(display)).toBe('Ola Berg · Emergency planning');
		expect(personTitle(personDisplay('Agent'))).toBe('Agent');
		expect(personTitle(display, true)).toBe('Ola Berg · Agent');
	});
});
