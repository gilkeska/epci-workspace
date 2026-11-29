import { describe, expect, it } from 'vitest';
import { locationTrail } from './workspaceLocation';

const phases = [{ id: 'phase-planning', title: 'Planning' }];
const threads = [
	{
		id: 't1',
		title: 'Isolation checklist',
		parentKind: 'phase' as const,
		parentId: 'phase-planning',
	},
	{
		id: 't2',
		title: 'TA kickoff notes',
		parentKind: 'project' as const,
		parentId: 'project-1',
	},
];

describe('locationTrail', () => {
	it('places a global app under All Projects', () => {
		expect(
			locationTrail({
				selection: { kind: 'global', id: 'global-my-work' },
				projectId: 'project-1',
				projectTitle: 'Refinery turnaround',
				phases,
				threads,
				screenTitle: 'My Work',
			}).map((crumb) => crumb.label),
		).toEqual(['All Projects', 'My Work']);
	});

	it('places a project app under the project', () => {
		expect(
			locationTrail({
				selection: { kind: 'project', id: 'project-1' },
				projectId: 'project-1',
				projectTitle: 'Refinery turnaround',
				phases,
				threads,
				screenTitle: 'Plan',
			}).map((crumb) => crumb.label),
		).toEqual(['Refinery turnaround', 'Plan']);
	});

	it('inserts the phase between the project and the app', () => {
		const crumbs = locationTrail({
			selection: { kind: 'phase', id: 'phase-planning' },
			projectId: 'project-1',
			projectTitle: 'Refinery turnaround',
			phases,
			threads,
			screenTitle: 'Overview',
		});
		expect(crumbs.map((crumb) => crumb.label)).toEqual(['Refinery turnaround', 'Planning', 'Overview']);
		expect(crumbs[0]?.target).toEqual({ kind: 'project', id: 'project-1' });
		expect(crumbs[1]?.target).toEqual({ kind: 'phase', id: 'phase-planning' });
		expect(crumbs[2]?.target).toBeNull();
	});

	it('uses the session title, with the phase when the session sits under one', () => {
		expect(
			locationTrail({
				selection: { kind: 'session', threadId: 't1' },
				projectId: 'project-1',
				projectTitle: 'Refinery turnaround',
				phases,
				threads,
				screenTitle: 'Overview',
			}).map((crumb) => crumb.label),
		).toEqual(['Refinery turnaround', 'Planning', 'Isolation checklist']);

		expect(
			locationTrail({
				selection: { kind: 'session', threadId: 't2' },
				projectId: 'project-1',
				projectTitle: 'Refinery turnaround',
				phases,
				threads,
				screenTitle: 'Overview',
			}).map((crumb) => crumb.label),
		).toEqual(['Refinery turnaround', 'TA kickoff notes']);
	});
});
