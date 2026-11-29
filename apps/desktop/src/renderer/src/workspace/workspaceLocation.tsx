import type { ThreadParentKind } from '@epci/client';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@keska/ui';
import { Fragment } from 'react';
import type { WorkspaceSelection } from './workspaceSelection';

export type LocationCrumb = {
	label: string;
	/** Earlier step the person can open. The current step has no target. */
	target: WorkspaceSelection | null;
};

const ALL_PROJECTS = 'All Projects';

type TrailPhase = { id: string; title: string };
type TrailThread = { id: string; title: string; parentKind: ThreadParentKind; parentId: string };

export function locationTrail(input: {
	selection: WorkspaceSelection;
	projectId: string | null;
	projectTitle: string;
	phases: readonly TrailPhase[];
	threads: readonly TrailThread[];
	screenTitle: string;
}): LocationCrumb[] {
	const { selection, projectId, projectTitle, phases, threads, screenTitle } = input;
	const projectTarget: WorkspaceSelection | null = projectId ? { kind: 'project', id: projectId } : null;
	const projectCrumb: LocationCrumb = { label: projectTitle, target: projectTarget };

	if (selection.kind === 'global') {
		return [
			{ label: ALL_PROJECTS, target: null },
			{ label: screenTitle, target: null },
		];
	}

	if (selection.kind === 'project') {
		return [projectCrumb, { label: screenTitle, target: null }];
	}

	if (selection.kind === 'phase') {
		return [
			projectCrumb,
			{ label: phaseTitle(phases, selection.id), target: { kind: 'phase', id: selection.id } },
			{ label: screenTitle, target: null },
		];
	}

	const thread = threads.find((item) => item.id === selection.threadId);
	if (!thread) {
		return [projectCrumb, { label: 'Session', target: null }];
	}
	if (thread.parentKind === 'phase' && thread.parentId) {
		return [
			projectCrumb,
			{ label: phaseTitle(phases, thread.parentId), target: { kind: 'phase', id: thread.parentId } },
			{ label: thread.title, target: null },
		];
	}
	if (thread.parentKind === 'project') {
		return [
			{ label: projectTitle, target: projectTarget },
			{ label: thread.title, target: null },
		];
	}
	return [
		{ label: ALL_PROJECTS, target: null },
		{ label: thread.title, target: null },
	];
}

function phaseTitle(phases: readonly TrailPhase[], phaseId: string): string {
	return phases.find((phase) => phase.id === phaseId)?.title ?? 'Phase';
}

export function WorkspaceLocation({
	crumbs,
	onOpen,
}: {
	crumbs: LocationCrumb[];
	onOpen: (selection: WorkspaceSelection) => void;
}) {
	return (
		<Breadcrumb aria-label="Location" className="min-w-0">
			<BreadcrumbList className="keska-top-bar-breadcrumb-list min-w-0 flex-nowrap">
				{crumbs.map((crumb, index) => {
					const current = index === crumbs.length - 1;
					return (
						<Fragment key={`${index}-${crumb.label}`}>
							{index > 0 ? <BreadcrumbSeparator /> : null}
							<BreadcrumbItem className="min-w-0">
								<CrumbLabel crumb={crumb} current={current} onOpen={onOpen} />
							</BreadcrumbItem>
						</Fragment>
					);
				})}
			</BreadcrumbList>
		</Breadcrumb>
	);
}

function CrumbLabel({
	crumb,
	current,
	onOpen,
}: {
	crumb: LocationCrumb;
	current: boolean;
	onOpen: (selection: WorkspaceSelection) => void;
}) {
	if (current) return <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>;
	if (!crumb.target) return <span className="truncate">{crumb.label}</span>;
	const target = crumb.target;
	return (
		<button type="button" className="truncate rounded-sm text-inherit hover:text-foreground" onClick={() => onOpen(target)}>
			{crumb.label}
		</button>
	);
}
