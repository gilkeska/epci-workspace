import type { WorkModuleId } from '@epci/client';
import type { WorkspaceSelection } from './workspaceSelection';

export type PlaceId = 'my-work' | 'company' | 'master-plan' | 'needs-attention';

export const PLACE_NAV_ID: Record<PlaceId, string> = {
	'my-work': 'global-my-work',
	company: 'global-company-standards',
	'master-plan': 'global-master-plan',
	'needs-attention': 'global-needs-attention',
};

export const PLACE_LABEL: Record<PlaceId, string> = {
	'my-work': 'My Work',
	company: 'Company',
	'master-plan': 'Master Plan',
	'needs-attention': 'Needs Attention',
};

export function placeFromNavId(id: string): PlaceId | null {
	const match = (Object.keys(PLACE_NAV_ID) as PlaceId[]).find((place) => PLACE_NAV_ID[place] === id);
	return match ?? null;
}

export type RouteOrigin = {
	place: PlaceId;
	view: string;
	/** Set when the object was opened from inside a frame agreement. */
	frameId?: string;
};

export type WorkspaceFocus =
	| { kind: 'place'; place: PlaceId; view: string }
	| { kind: 'project'; id: string; module: WorkModuleId; phaseId?: string }
	| { kind: 'frame'; id: string; view: 'plan' | 'hours' | 'milestones' }
	| { kind: 'workflow'; id: string }
	| { kind: 'session'; threadId: string };

export type WorkspaceRoute = {
	focus: WorkspaceFocus;
	/** Absent when the object was opened from the sidebar, so it is the root of the path. */
	origin?: RouteOrigin;
};

export const INITIAL_ROUTE: WorkspaceRoute = { focus: { kind: 'place', place: 'my-work', view: 'list' } };

export function routeToSelection(route: WorkspaceRoute): WorkspaceSelection {
	const { focus } = route;
	if (focus.kind === 'place') return { kind: 'global', id: PLACE_NAV_ID[focus.place] };
	if (focus.kind === 'project') {
		return focus.phaseId ? { kind: 'phase', id: focus.phaseId } : { kind: 'project', id: focus.id };
	}
	if (focus.kind === 'session') return { kind: 'session', threadId: focus.threadId };
	const place = route.origin?.place ?? 'company';
	return { kind: 'global', id: PLACE_NAV_ID[place] };
}

/** Sidebar selections have no origin: the project, phase, or place is the root. */
export function selectionToRoute(selection: WorkspaceSelection, projectId: string | null): WorkspaceRoute {
	if (selection.kind === 'global') {
		const place = placeFromNavId(selection.id) ?? 'my-work';
		const view = place === 'company' ? 'overview' : place === 'master-plan' ? 'list' : 'list';
		return { focus: { kind: 'place', place, view } };
	}
	if (selection.kind === 'project') {
		return { focus: { kind: 'project', id: selection.id, module: 'overview' } };
	}
	if (selection.kind === 'phase') {
		return { focus: { kind: 'project', id: projectId ?? selection.id, module: 'overview', phaseId: selection.id } };
	}
	return { focus: { kind: 'session', threadId: selection.threadId } };
}

export type RouteNames = {
	projectTitle: string;
	phaseTitle: string;
	frameTitle: string;
	workflowTitle: string;
	threadTitle: string;
	moduleLabel: string;
};

export type TrailContext = {
	projectId: string | null;
	phaseId: string | null;
};

export type RouteCrumb = {
	label: string;
	route: WorkspaceRoute | null;
};

function placeRoute(origin: RouteOrigin): WorkspaceRoute {
	return { focus: { kind: 'place', place: origin.place, view: origin.view } };
}

export function routeTrail(route: WorkspaceRoute, names: RouteNames, context: TrailContext): RouteCrumb[] {
	const { focus } = route;
	if (focus.kind === 'place') {
		return [{ label: PLACE_LABEL[focus.place], route: null }];
	}

	const head: RouteCrumb[] = [];
	if (route.origin) {
		head.push({ label: PLACE_LABEL[route.origin.place], route: placeRoute(route.origin) });
		if (route.origin.frameId && focus.kind !== 'frame') {
			head.push({
				label: names.frameTitle,
				route: {
					focus: { kind: 'frame', id: route.origin.frameId, view: 'plan' },
					origin: { place: route.origin.place, view: route.origin.view },
				},
			});
		}
	}

	if (focus.kind === 'frame') {
		return [...head, { label: names.frameTitle || 'Frame agreement', route: null }];
	}
	if (focus.kind === 'workflow') {
		return [...head, { label: names.workflowTitle || 'Workflow', route: null }];
	}

	const projectId = focus.kind === 'project' ? focus.id : context.projectId;
	const phaseId = focus.kind === 'project' ? focus.phaseId : (context.phaseId ?? undefined);
	const projectCrumb: RouteCrumb | null = projectId
		? {
				label: names.projectTitle,
				route: { focus: { kind: 'project', id: projectId, module: 'overview' }, origin: route.origin },
			}
		: null;

	if (focus.kind === 'project') {
		const crumbs = [...head];
		// A phase opened from the sidebar is the path root. The project is already the sidebar context.
		if (projectCrumb && (route.origin || !phaseId)) crumbs.push(projectCrumb);
		if (phaseId) {
			crumbs.push({
				label: names.phaseTitle || 'Phase',
				route: { focus: { kind: 'project', id: focus.id, module: 'overview', phaseId }, origin: route.origin },
			});
		}
		crumbs.push({ label: names.moduleLabel, route: null });
		return crumbs;
	}

	const crumbs = [...head];
	if (projectCrumb && (route.origin || !context.phaseId)) crumbs.push(projectCrumb);
	if (context.phaseId && projectId) {
		crumbs.push({
			label: names.phaseTitle || 'Phase',
			route: {
				focus: { kind: 'project', id: projectId, module: 'overview', phaseId: context.phaseId },
				origin: route.origin,
			},
		});
	}
	crumbs.push({ label: names.threadTitle || 'Session', route: null });
	return crumbs;
}
