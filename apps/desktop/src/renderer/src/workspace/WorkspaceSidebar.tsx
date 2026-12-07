import type { GlobalScreen, Phase, Project, Thread, WorkItem } from '@epci/client';
import { cn, KESKA_RAIL_NAV, KESKA_RAIL_NAV_EXPANDED, KeskaTopBarAccountMenu, ScrollArea } from '@keska/ui';
import { OrmenMark } from '../brand/OrmenMark';
import { buildWorkspaceNavTree } from './buildWorkspaceNavTree';
import { openAssignedCount } from './openWork';
import { GlobalNavRow } from './rail/GlobalNavRow';
import { NavDisclosure } from './rail/NavDisclosure';
import { PhaseNavGroup } from './rail/PhaseNavGroup';
import { ProjectNavRow } from './rail/ProjectNavRow';
import { ProjectSectionChrome } from './rail/ProjectSectionChrome';
import { RailSectionHeader } from './rail/RailSectionHeader';
import { SessionNavRow } from './rail/SessionNavRow';
import { useRailNavCollapseState } from './rail/useRailNavCollapseState';
import { GLOBAL_SCREEN_ICONS } from './sidebarIcons';
import { selectionToNavId } from './workspaceNavIds';
import { PLACE_LABEL, PLACE_NAV_ID } from './workspaceRoute';
import type { WorkspaceSelection } from './workspaceSelection';

export function RailBrand() {
	return (
		<div className="keska-rail-nav__brand">
			<OrmenMark className="keska-rail-nav__brand-mark" />
			<span className="keska-rail-nav__item-label epci-rail-word">Ormen</span>
		</div>
	);
}

export type WorkspaceSidebarProps = {
	globalScreens: GlobalScreen[];
	projects: Project[];
	phases: Phase[];
	threads: Thread[];
	workItems: WorkItem[];
	projectId: string;
	projectTitle: string;
	selection: WorkspaceSelection;
	sessionLabel: string;
	onSelect: (selection: WorkspaceSelection) => void;
	onProjectChange: (projectId: string) => void;
	onCreateSession: (parent: { kind: 'project' | 'phase'; id: string }) => void;
	onArchiveSession: (threadId: string) => void;
	onRenameSession: (threadId: string, title: string) => void;
	onSignOut: () => void;
};

export function WorkspaceSidebar({
	globalScreens,
	projects,
	phases,
	threads,
	workItems,
	projectId,
	projectTitle,
	selection,
	sessionLabel,
	onSelect,
	onProjectChange,
	onCreateSession,
	onArchiveSession,
	onRenameSession,
	onSignOut,
}: WorkspaceSidebarProps) {
	const activeNavId = selectionToNavId(selection);
	const tree = buildWorkspaceNavTree(threads, projectId, phases);
	const openWork = openAssignedCount(workItems);
	const collapse = useRailNavCollapseState({ activeNavId, projectId, phases, threads });

	return (
		<div className={cn(KESKA_RAIL_NAV, KESKA_RAIL_NAV_EXPANDED, 'epci-workspace-nav h-full min-h-0')}>
			<RailBrand />
			<ScrollArea className="min-h-0 w-full flex-1" contentClassName="pe-0" orientation="vertical" scrollX={false}>
				<nav aria-label="Workspace navigation" className="keska-rail-nav__list">
					<div className="keska-rail-nav__section">
						<RailSectionHeader
							label="Workspace"
							open={collapse.isSectionOpen(collapse.WORKSPACE_SECTION_ID)}
							onToggle={() => collapse.toggleSection(collapse.WORKSPACE_SECTION_ID)}
						/>
						<NavDisclosure open={collapse.isSectionOpen(collapse.WORKSPACE_SECTION_ID)}>
							<div className="keska-rail-nav__section-items">
								{globalScreens.map((screen) => (
									<GlobalNavRow
										key={screen.id}
										label={screen.title}
										iconName={GLOBAL_SCREEN_ICONS[screen.id] ?? 'LayoutDashboard'}
										count={screen.id === 'global-my-work' ? openWork : undefined}
										selected={activeNavId === selectionToNavId({ kind: 'global', id: screen.id })}
										onSelect={() => onSelect({ kind: 'global', id: screen.id })}
									/>
								))}
								<GlobalNavRow
									label={PLACE_LABEL['needs-attention']}
									iconName={GLOBAL_SCREEN_ICONS[PLACE_NAV_ID['needs-attention']] ?? 'TriangleAlert'}
									selected={activeNavId === selectionToNavId({ kind: 'global', id: PLACE_NAV_ID['needs-attention'] })}
									onSelect={() => onSelect({ kind: 'global', id: PLACE_NAV_ID['needs-attention'] })}
								/>
							</div>
						</NavDisclosure>
					</div>

					<div className="keska-rail-nav__section keska-rail-nav__section--follows">
						<ProjectSectionChrome projectId={projectId} projects={projects} onProjectChange={onProjectChange} />
						<div className="keska-rail-nav__section-items">
							<ProjectNavRow
								projectTitle={projectTitle}
								open={collapse.projectTreeOpen}
								selected={activeNavId === selectionToNavId({ kind: 'project', id: projectId })}
								onOpenOverview={() => onSelect({ kind: 'project', id: projectId })}
								onToggle={() => collapse.setProjectTreeOpen((open) => !open)}
								onCreateSession={() => onCreateSession({ kind: 'project', id: projectId })}
							/>
							<NavDisclosure open={collapse.projectTreeOpen}>
								<div className="keska-rail-nav__sublist">
									{tree.projectSessions.map((thread) => (
										<SessionNavRow
											key={thread.id}
											nested
											thread={thread}
											selected={activeNavId === selectionToNavId({ kind: 'session', threadId: thread.id })}
											onSelect={() => onSelect({ kind: 'session', threadId: thread.id })}
											onArchive={() => onArchiveSession(thread.id)}
											onRename={(title) => onRenameSession(thread.id, title)}
										/>
									))}
								</div>
							</NavDisclosure>
							{phases.map((phase) => (
								<PhaseNavGroup
									key={phase.id}
									phase={phase}
									sessions={tree.phaseSessions.get(phase.id) ?? []}
									open={collapse.isPhaseGroupOpen(phase.id)}
									activeNavId={activeNavId}
									onToggle={() => collapse.togglePhaseGroup(phase.id)}
									onCreateSession={() => onCreateSession({ kind: 'phase', id: phase.id })}
									onSelectSession={(threadId) => onSelect({ kind: 'session', threadId })}
									onArchiveSession={onArchiveSession}
									onRenameSession={onRenameSession}
									onSelectOverview={() => onSelect({ kind: 'phase', id: phase.id })}
								/>
							))}
						</div>
					</div>
				</nav>
			</ScrollArea>

			<div className="keska-rail-nav__footer keska-rail-nav__footer--content">
				<div aria-hidden className="keska-rail-nav__footer-separator" />
				<KeskaTopBarAccountMenu
					email={sessionLabel}
					triggerVariant="rail"
					placement="rail-footer"
					onSignOut={onSignOut}
				/>
			</div>
		</div>
	);
}
