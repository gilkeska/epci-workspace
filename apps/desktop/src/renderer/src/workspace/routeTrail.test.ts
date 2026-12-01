import { describe, expect, it } from 'vitest';
import { routeTrail, type WorkspaceRoute } from './workspaceRoute';

const names = {
	projectTitle: 'Refinery turnaround',
	phaseTitle: 'Planning',
	frameTitle: 'Meridian refining',
	workflowTitle: 'KR - Procurement Package',
	threadTitle: 'Isolation checklist',
	moduleLabel: 'Overview',
};

describe('routeTrail', () => {
	it('names a place and nothing else', () => {
		const route: WorkspaceRoute = { focus: { kind: 'place', place: 'my-work', view: 'list' } };
		expect(routeTrail(route, names, { projectId: 'project-1', phaseId: null }).map((crumb) => crumb.label)).toEqual([
			'My Work',
		]);
	});

	it('roots a sidebar project at the project', () => {
		const route: WorkspaceRoute = { focus: { kind: 'project', id: 'project-1', module: 'plan' } };
		const crumbs = routeTrail(route, { ...names, moduleLabel: 'Plan' }, { projectId: 'project-1', phaseId: null });
		expect(crumbs.map((crumb) => crumb.label)).toEqual(['Refinery turnaround', 'Plan']);
		expect(crumbs[0]?.route?.focus).toMatchObject({ kind: 'project', id: 'project-1', module: 'overview' });
		expect(crumbs[0]?.route?.origin).toBeUndefined();
	});

	it('roots a sidebar phase at the phase', () => {
		const route: WorkspaceRoute = {
			focus: { kind: 'project', id: 'project-1', module: 'plan', phaseId: 'phase-planning' },
		};
		const crumbs = routeTrail(
			route,
			{ ...names, moduleLabel: 'Plan' },
			{ projectId: 'project-1', phaseId: 'phase-planning' },
		);
		expect(crumbs.map((crumb) => crumb.label)).toEqual(['Planning', 'Plan']);
		expect(crumbs[0]?.route?.focus).toMatchObject({
			kind: 'project',
			id: 'project-1',
			module: 'overview',
			phaseId: 'phase-planning',
		});
		expect(crumbs[0]?.route?.origin).toBeUndefined();
	});

	it('pushes a frame agreement after the place it was opened from', () => {
		const route: WorkspaceRoute = {
			focus: { kind: 'frame', id: 'frame-1', view: 'plan' },
			origin: { place: 'master-plan', view: 'list' },
		};
		const crumbs = routeTrail(route, names, { projectId: null, phaseId: null });
		expect(crumbs.map((crumb) => crumb.label)).toEqual(['Master Plan', 'Meridian refining']);
		expect(crumbs[0]?.route).toEqual({ focus: { kind: 'place', place: 'master-plan', view: 'list' } });
	});

	it('keeps a company tab on the Company root', () => {
		const route: WorkspaceRoute = { focus: { kind: 'place', place: 'company', view: 'frames' } };
		expect(routeTrail(route, names, { projectId: null, phaseId: null }).map((crumb) => crumb.label)).toEqual([
			'Company',
		]);
	});

	it('places a session under its phase when opened from the sidebar', () => {
		const route: WorkspaceRoute = { focus: { kind: 'session', threadId: 't1' } };
		expect(
			routeTrail(route, names, { projectId: 'project-1', phaseId: 'phase-planning' }).map((crumb) => crumb.label),
		).toEqual(['Planning', 'Isolation checklist']);
	});

	it('chains a project opened from a frame agreement', () => {
		const route: WorkspaceRoute = {
			focus: { kind: 'project', id: 'project-1', module: 'plan' },
			origin: { place: 'master-plan', view: 'list', frameId: 'frame-1' },
		};
		expect(
			routeTrail(route, { ...names, moduleLabel: 'Plan' }, { projectId: 'project-1', phaseId: null }).map(
				(crumb) => crumb.label,
			),
		).toEqual(['Master Plan', 'Meridian refining', 'Refinery turnaround', 'Plan']);
	});
});
