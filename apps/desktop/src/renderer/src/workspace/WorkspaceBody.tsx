import type { Project, WorkItem, WorkModuleId, WorkModuleView, WorkspaceClient } from '@epci/client';
import { ChatContainer, type ChatTimelineMessage } from '@keska/chat';
import type { FrameSummary } from './AgreementTable';
import { CompanyScreen, isCompanyPage } from './company/CompanyScreen';
import { DiaryScreen } from './DiaryScreen';
import { LibraryScreen } from './LibraryScreen';
import { MasterPlanIndex, MasterPlanScreen } from './MasterPlanScreen';
import { MyWorkScreen } from './MyWorkScreen';
import { PlanScreen } from './PlanScreen';
import { EstimationScreen } from './project/EstimationScreen';
import { OverviewScreen } from './project/OverviewScreen';
import { ProcurementScreen } from './project/ProcurementScreen';
import { SessionCommonTopics } from './SessionCommonTopics';
import type { WorkspaceRoute } from './workspaceRoute';

type WorkScopeRef = { kind: 'project' | 'phase'; id: string };

/** Plan and library load their own data. These modules still take the shell's module view. */
export function loadsModuleView(module: WorkModuleId): boolean {
	return module === 'overview' || module === 'diary' || module === 'procurement' || module === 'estimation';
}

export function WorkspaceBody({
	sessionMode,
	timelineMessages,
	onSendMessage,
	route,
	setRoute,
	openRoute,
	client,
	projects,
	frames,
	projectCounts,
	workItems,
	onMoveWork,
	onWorkflowTitle,
	workScope,
	activeModule,
	moduleView,
	agreementTitle,
}: {
	sessionMode: boolean;
	timelineMessages: ChatTimelineMessage[];
	onSendMessage: (body: string) => void;
	route: WorkspaceRoute;
	setRoute: (next: WorkspaceRoute | ((current: WorkspaceRoute) => WorkspaceRoute)) => void;
	openRoute: (next: WorkspaceRoute) => void;
	client: WorkspaceClient;
	projects: Project[];
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	workItems: WorkItem[];
	onMoveWork: (id: string, status: string) => void;
	onWorkflowTitle: (title: string) => void;
	workScope: WorkScopeRef | null;
	activeModule: WorkModuleId;
	moduleView: WorkModuleView | null;
	agreementTitle?: string;
}) {
	const companyView = route.focus.kind === 'place' && route.focus.place === 'company' ? route.focus.view : 'overview';
	if (sessionMode) {
		const sessionEmpty = timelineMessages.length === 0;
		return (
			<div className="epci-session-landing flex min-h-0 flex-1 flex-col">
				<ChatContainer
					className="epci-session-chat min-h-0 flex-1"
					composerShellRadius="lg"
					composerTextareaDensity="comfortable"
					composerVariant="primary-subtle"
					emptyHero={<></>}
					emptyInputPlaceholder="Let's get to work"
					inputPlaceholder="Let's get to work"
					messages={timelineMessages}
					showAttachButton={false}
					showDictationButton={false}
					onSendMessage={onSendMessage}
				/>
				{sessionEmpty ? <SessionCommonTopics onSelectTopic={onSendMessage} /> : null}
			</div>
		);
	}
	if (route.focus.kind === 'place' && route.focus.place === 'my-work') {
		return <MyWorkScreen items={workItems} onMove={onMoveWork} />;
	}
	if (route.focus.kind === 'place' && route.focus.place === 'master-plan') {
		return (
			<MasterPlanIndex
				frames={frames}
				projectCounts={projectCounts}
				onOpen={(id) =>
					openRoute({
						focus: { kind: 'frame', id, view: 'plan' },
						origin: { place: 'master-plan', view: 'list' },
					})
				}
			/>
		);
	}
	if (route.focus.kind === 'place' && route.focus.place === 'company') {
		return (
			<CompanyScreen
				client={client}
				projects={projects}
				frames={frames}
				projectCounts={projectCounts}
				page={isCompanyPage(companyView) ? companyView : 'overview'}
				onPageChange={(view) => setRoute({ focus: { kind: 'place', place: 'company', view } })}
				onOpenWorkflow={(id) => {
					if (id) openRoute({ focus: { kind: 'workflow', id }, origin: { place: 'company', view: 'workflows' } });
				}}
				onWorkflowTitle={onWorkflowTitle}
				onOpenFrame={(id) =>
					openRoute({
						focus: { kind: 'frame', id, view: 'plan' },
						origin: { place: 'company', view: 'frames' },
					})
				}
			/>
		);
	}
	if (route.focus.kind === 'frame') {
		const focus = route.focus;
		return (
			<MasterPlanScreen
				client={client}
				frameAgreementId={focus.id}
				view={focus.view}
				onViewChange={(view) =>
					setRoute((current) =>
						current.focus.kind === 'frame' ? { ...current, focus: { ...current.focus, view } } : current,
					)
				}
			/>
		);
	}
	if (route.focus.kind === 'workflow') {
		return <CompanyScreen client={client} workflowId={route.focus.id} onWorkflowTitle={onWorkflowTitle} />;
	}
	if (workScope && activeModule === 'plan') return <PlanScreen client={client} scope={workScope} />;
	if (workScope && activeModule === 'library') return <LibraryScreen client={client} scope={workScope} />;
	if (workScope && moduleView?.module === 'overview') {
		return <OverviewScreen client={client} scope={workScope} agreementTitle={agreementTitle} />;
	}
	if (workScope && moduleView?.module === 'diary') return <DiaryScreen view={moduleView} />;
	if (workScope && moduleView?.module === 'procurement') return <ProcurementScreen view={moduleView} />;
	if (workScope && moduleView?.module === 'estimation') return <EstimationScreen view={moduleView} />;
	if (workScope && loadsModuleView(activeModule)) {
		return <p className="p-6 text-sm text-text-secondary">Loading…</p>;
	}
	return null;
}
