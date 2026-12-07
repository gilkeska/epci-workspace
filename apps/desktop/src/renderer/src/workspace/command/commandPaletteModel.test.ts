import type { Handover } from '@epci/client';
import { describe, expect, it } from 'vitest';
import {
	buildHandoverRows,
	buildPaletteEntries,
	handoverAnchor,
	orderRecentFirst,
	rankEntries,
	recordRecent,
	sortHandoversByDue,
} from './commandPaletteModel';

function handover(overrides: Partial<Handover> = {}): Handover {
	return {
		id: 'h-1',
		projectId: 'proj-1',
		kind: 'continue',
		documentId: 'DOC-0042',
		fromId: 'u-kari',
		toId: 'u-ola',
		note: '',
		expectation: '',
		contextPack: { state: '', openQuestions: [], changedSinceLastIssue: [], sources: [] },
		state: 'open',
		createdAt: '2026-01-01T00:00:00Z',
		...overrides,
	};
}

describe('recordRecent', () => {
	it('prepends and dedupes, capped', () => {
		expect(recordRecent(['a', 'b'], 'b')).toEqual(['b', 'a']);
		expect(recordRecent(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
	});
});

describe('orderRecentFirst', () => {
	it('puts recents first in recency order', () => {
		const entries = [{ id: 'x' }, { id: 'y' }, { id: 'z' }];
		expect(orderRecentFirst(entries, ['z', 'x']).map((entry) => entry.id)).toEqual(['z', 'x', 'y']);
	});

	it('keeps order without recents', () => {
		expect(orderRecentFirst([{ id: 'x' }], []).map((entry) => entry.id)).toEqual(['x']);
	});
});

describe('rankEntries', () => {
	const entries = buildPaletteEntries(
		{
			documents: [
				{ id: 'd1', projectId: 'p', typeId: 't', title: 'Blind list', revision: 'A', statusId: '', ownerId: '' },
				{ id: 'd2', projectId: 'p', typeId: 't', title: 'Isolation plan', revision: 'A', statusId: '', ownerId: '' },
			],
			users: [{ id: 'u1', name: 'Ola Berg', roleId: '' }],
			tags: [],
			screens: [{ id: 'global-my-work', title: 'My Work' }],
			tasks: [],
		},
		[],
	);

	it('matches instantly on substring', () => {
		expect(rankEntries(entries, 'blind').map((entry) => entry.id)).toEqual(['document:d1']);
	});

	it('prefers prefix matches', () => {
		const ranked = rankEntries(entries, 'is');
		expect(ranked[0]?.id).toBe('document:d2');
	});

	it('matches hints (ids) too', () => {
		expect(rankEntries(entries, 'd1').length).toBeGreaterThan(0);
	});

	it('empty query keeps recent-first order', () => {
		const recent = buildPaletteEntries(
			{
				documents: [
					{ id: 'd1', projectId: 'p', typeId: 't', title: 'Blind list', revision: 'A', statusId: '', ownerId: '' },
					{ id: 'd2', projectId: 'p', typeId: 't', title: 'Isolation plan', revision: 'A', statusId: '', ownerId: '' },
				],
				users: [],
				tags: [],
				screens: [],
				tasks: [],
			},
			['document:d2'],
		);
		expect(rankEntries(recent, '')[0]?.id).toBe('document:d2');
	});
});

describe('sortHandoversByDue', () => {
	it('sorts earliest due first, missing due last', () => {
		const rows = sortHandoversByDue([
			handover({ id: 'a' }),
			handover({ id: 'b', dueAt: '2026-12-01' }),
			handover({ id: 'c', dueAt: '2026-06-01' }),
		]);
		expect(rows.map((row) => row.id)).toEqual(['c', 'b', 'a']);
	});

	it('does not mutate input', () => {
		const input = [handover({ id: 'b', dueAt: '2026-12-01' }), handover({ id: 'a', dueAt: '2026-01-01' })];
		sortHandoversByDue(input);
		expect(input.map((row) => row.id)).toEqual(['b', 'a']);
	});
});

describe('handoverAnchor', () => {
	it('prefers first section, then first row', () => {
		expect(handoverAnchor(handover({ sectionIds: ['s1', 's2'], rowIds: ['r1'] }))).toEqual({ blockId: 's1' });
		expect(handoverAnchor(handover({ rowIds: ['r1'] }))).toEqual({ blockId: 'r1' });
		expect(handoverAnchor(handover())).toBeUndefined();
	});
});

describe('buildHandoverRows', () => {
	it('joins document titles and truncates notes', () => {
		const rows = buildHandoverRows(
			[handover({ note: 'x'.repeat(200), dueAt: '2026-01-01' })],
			[{ id: 'DOC-0042', projectId: 'p', typeId: 't', title: 'Blind list', revision: 'A', statusId: '', ownerId: '' }],
		);
		expect(rows[0]?.documentTitle).toBe('Blind list');
		expect(rows[0]?.preview.length).toBeLessThanOrEqual(140);
	});
});
