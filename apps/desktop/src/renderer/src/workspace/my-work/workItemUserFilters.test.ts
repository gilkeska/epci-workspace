import type { WorkItem } from '@epci/client';
import type { UserFilter } from '@platform/klibdata';
import { describe, expect, it } from 'vitest';
import { applyUserFiltersToWorkItems } from './workItemUserFilters';

const sample: WorkItem[] = [
	{
		id: 'a',
		title: 'A',
		projectTitle: 'P1',
		priority: 'High',
		status: 'Pending',
		startDate: '2026-01-01',
		endDate: '2026-01-10',
		createdBy: 'Alice',
		assignee: 'Alice',
		assigned: true,
		following: false,
	},
	{
		id: 'b',
		title: 'B',
		projectTitle: 'P2',
		priority: 'Low',
		status: 'Done',
		startDate: '2026-02-01',
		endDate: '2026-02-10',
		createdBy: 'Bob',
		assignee: 'Bob',
		assigned: true,
		following: false,
	},
];

describe('applyUserFiltersToWorkItems', () => {
	it('applies enum in filters', () => {
		const filters: UserFilter[] = [
			{ prop: 'status', prop_title: 'Status', action: 'in', value: ['Pending'] },
			{ prop: 'projectTitle', prop_title: 'Project', action: 'in', value: ['P1'] },
		];
		expect(applyUserFiltersToWorkItems(sample, filters).map((item) => item.id)).toEqual(['a']);
	});
});