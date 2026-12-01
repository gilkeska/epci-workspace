import type { WorkItem } from '@epci/client';
import { describe, expect, it } from 'vitest';
import { openAssignedCount } from './openWork';

function item(status: string, assigned: boolean): WorkItem {
	return {
		id: status + String(assigned),
		title: status,
		projectTitle: 'Refinery turnaround',
		priority: 'Medium',
		status,
		startDate: '2026-11-05',
		endDate: '2026-11-30',
		createdBy: 'Richard Stahl',
		assignee: 'Richard Stahl',
		assigned,
		following: false,
	};
}

describe('openAssignedCount', () => {
	it('counts assigned work that is not done', () => {
		expect(
			openAssignedCount([item('Pending', true), item('In progress', true), item('Done', true), item('Pending', false)]),
		).toBe(2);
	});
});
