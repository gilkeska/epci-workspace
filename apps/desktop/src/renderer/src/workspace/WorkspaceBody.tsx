import type { EpciProject, Project, WorkItem, WorkModuleId, WorkModuleView, WorkspaceClient } from '@epci/client';
import { ChatContainer, type ChatTimelineMessage } from '@keska/chat';
import { useMemo, useState } from 'react';
import type { FrameSummary } from './AgreementTable';
import { CompanyScreen, isCompanyPage } from './company/CompanyScreen';
import { DiaryScreen } from './DiaryScreen';
import { type FindingsClient, NeedsAttentionView } from './findings/NeedsAttentionView';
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
	askQuote = null,
	onClearAskQuote,
	route,
	setRoute,
	openRoute,
	client,
	projects,
	frames,
	projectCounts,
	workItems,
	onUpdateWork,
	onCreateWork,
	// biome-ignore lint/correctness/noUnusedFunctionParameters: kept for the caller's API
	assigneeLabel,
	onWorkflowTitle,
	workScope,
	activeModule,
	moduleView,
	agreementTitle,
	projectTitle,
}: {
	sessionMode: boolean;
	timelineMessages: ChatTimelineMessage[];
	onSendMessage: (body: string) => void;
	/** Quoted selection from "Ask agent" on the document. */
	askQuote?: string | null;
	onClearAskQuote?: () => void;
	route: WorkspaceRoute;
	setRoute: (next: WorkspaceRoute | ((current: WorkspaceRoute) => WorkspaceRoute)) => void;
	openRoute: (next: WorkspaceRoute) => void;
	client: WorkspaceClient;
	projects: Project[];
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	workItems: WorkItem[];
	onUpdateWork: (id: string, patch: import('./my-work/workItemPatch').WorkItemPatch) => void;
	onCreateWork?: (input: { title: string; projectTitle: string; startDate: string; endDate: string }) => Promise<void>;
	assigneeLabel: string;
	onWorkflowTitle: (title: string) => void;
	workScope: WorkScopeRef | null;
	activeModule: WorkModuleId;
	moduleView: WorkModuleView | null;
	agreementTitle?: string;
	projectTitle: string;
}) {
	/** Company-data version pinned per project created from a template in this session. */
	const [projectCompanyDataVersions, setProjectCompanyDataVersions] = useState<Record<string, number>>({});
	/** The workspace client declares the findings methods optional; guard each call here. */
	const findingsClient = useMemo<FindingsClient>(
		() => ({
			listFindings: (projectId) =>
				client.listFindings?.(projectId) ?? Promise.reject(new Error('listFindings is not available')),
			getProposal: (id) => client.getProposal?.(id) ?? Promise.reject(new Error('getProposal is not available')),
			decideProposal: (id, decision) =>
				client.decideProposal?.(id, decision) ?? Promise.reject(new Error('decideProposal is not available')),
			dismissFinding: (id, reason) =>
				client.dismissFinding?.(id, reason) ?? Promise.reject(new Error('dismissFinding is not available')),
		}),
		[client],
	);
	const onCreatedProject = (project: EpciProject) => {
		setProjectCompanyDataVersions((current) => ({ ...current, [project.id]: project.companyDataVersion }));
		openRoute({ focus: { kind: 'project', id: project.id, module: 'overview' } });
	};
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
					emptyHero={null}
					emptyInputPlaceholder="Let's get to work"
					inputPlaceholder="Let's get to work"
					messages={timelineMessages}
					showAttachButton={false}
					showDictationButton={false}
					onSendMessage={(body) => {
						const quoted = askQuote ? `${askQuote}\n${body}` : body;
						onClearAskQuote?.();
						onSendMessage(quoted);
					}}
				/>
				{askQuote ? (
					<p className="epci-ask-quote">
						<span>{askQuote}</span>
						<button type="button" onClick={onClearAskQuote}>
							Remove
						</button>
					</p>
				) : null}
				{sessionEmpty ? <SessionCommonTopics onSelectTopic={onSendMessage} /> : null}
			</div>
		);
	}
	if (route.focus.kind === 'place' && route.focus.place === 'my-work') {
		return (
			<MyWorkScreen
				items={workItems}
				projects={projects}
				defaultProjectTitle={projectTitle}
				onUpdateWork={onUpdateWork}
				onCreateWork={onCreateWork}
			/>
		);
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
	if (route.focus.kind === 'place' && route.focus.place === 'needs-attention') {
		return <NeedsAttentionView client={findingsClient} />;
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
		return (
			<OverviewScreen
				client={client}
				scope={workScope}
				agreementTitle={agreementTitle}
				companyDataVersion={workScope.kind === 'project' ? projectCompanyDataVersions[workScope.id] : undefined}
				onCreatedProject={onCreatedProject}
			/>
		);
	}
	if (workScope && moduleView?.module === 'diary') return <DiaryScreen view={moduleView} />;
	if (workScope && moduleView?.module === 'procurement') return <ProcurementScreen view={moduleView} />;
	if (workScope && moduleView?.module === 'estimation') {
		const projectId = route.focus.kind === 'project' ? route.focus.id : workScope.id;
		return <EstimationScreen view={moduleView} client={client} projectId={projectId} />;
	}
	if (workScope && loadsModuleView(activeModule)) {
		return <p className="p-6 text-sm text-text-secondary">Loading…</p>;
	}
	return null;
}
