import type { WorkItem } from '@epci/client';
import { describe, expect, it } from 'vitest';
import { buildWorkItemMenuEntries } from './workItemMenuEntries';

const item: WorkItem = {
	id: 'w1',
	title: 'Inspect scaffold',
	projectTitle: 'Refinery',
	priority: 'High',
	status: 'Pending',
	startDate: '2026-01-01',
	endDate: '2026-01-02',
	createdBy: 'A',
	assignee: 'B',
	assigned: true,
	following: false,
};

describe('buildWorkItemMenuEntries', () => {
	it('includes open, status submenu, and mark done', () => {
		const entries = buildWorkItemMenuEntries({
			item,
			onOpen: () => undefined,
			onStatus: () => undefined,
		});
		expect(entries[0]).toMatchObject({ type: 'item', label: 'Open' });
		expect(entries.some((entry) => entry.type === 'sub' && entry.label === 'Change status')).toBe(true);
		expect(entries.some((entry) => entry.type === 'item' && entry.label === 'Mark done')).toBe(true);
	});

	it('omits mark done when already done', () => {
		const entries = buildWorkItemMenuEntries({
			item: { ...item, status: 'Done' },
			onOpen: () => undefined,
			onStatus: () => undefined,
		});
		expect(entries.some((entry) => entry.type === 'item' && entry.label === 'Mark done')).toBe(false);
	});
});