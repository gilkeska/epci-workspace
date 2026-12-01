import type { Document, Thread, WorkItem, WorkModuleId, WorkModuleView, WorkspaceClient } from '@epci/client';
import {
	Callout,
	KESKA_WORKSPACE_COMPANION_SIZING_AGENT,
	KeskaTopBar,
	KeskaWorkspaceCompanionTrigger,
	KeskaWorkspaceNavTrigger,
	KeskaWorkspaceShell,
	KeskaWorkspaceSidebarTrigger,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FrameSummary } from './AgreementTable';
import { ContentChromeProvider, ContentChromeSlot, useContentChromeTargets } from './contentChrome';
import { DocumentCompanion } from './DocumentCompanion';
import { ExpandCompanionWhenDocumentsOpen, SessionLinkedDocumentActions } from './SessionWorkspaceChrome';
import { errorMessage } from './errorMessage';
import { ModuleSelect } from './ModuleSelect';
import { toTimelineMessage } from './toTimelineMessage';
import { loadsModuleView, WorkspaceBody } from './WorkspaceBody';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { moduleLabel } from './workModules';
import { WorkspaceLocation } from './workspaceLocation';
import { INITIAL_ROUTE, routeToSelection, routeTrail, selectionToRoute, type WorkspaceRoute } from './workspaceRoute';
import type { WorkspaceSelection } from './workspaceSelection';

export type WorkspaceScreenProps = {
	client: WorkspaceClient;
	sessionLabel: string;
	onLogout: () => Promise<void>;
};

export function WorkspaceScreen({ client, sessionLabel, onLogout }: WorkspaceScreenProps) {
	const chrome = useContentChromeTargets();
	const [threads, setThreads] = useState<Thread[]>([]);
	const [workItems, setWorkItems] = useState<WorkItem[]>([]);
	const [documents, setDocuments] = useState<Document[]>([]);
	const [globalScreens, setGlobalScreens] = useState<Awaited<ReturnType<WorkspaceClient['listGlobalScreens']>>>([]);
	const [projects, setProjects] = useState<Awaited<ReturnType<WorkspaceClient['listProjects']>>>([]);
	const [frames, setFrames] = useState<FrameSummary[]>([]);
	const [workflowTitle, setWorkflowTitle] = useState('');
	const [phases, setPhases] = useState<Awaited<ReturnType<WorkspaceClient['listPhases']>>>([]);
	const [projectId, setProjectId] = useState<string | null>(null);
	const [route, setRoute] = useState<WorkspaceRoute>(INITIAL_ROUTE);
	const [moduleView, setModuleView] = useState<WorkModuleView | null>(null);
	const [messages, setMessages] = useState<Awaited<ReturnType<WorkspaceClient['listMessages']>>>([]);
	const [sending, setSending] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [openDocumentIds, setOpenDocumentIds] = useState<string[]>([]);
	const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
	const messagesRequestRef = useRef(0);

	const selection = useMemo(() => routeToSelection(route), [route]);
	const sessionThreadId = route.focus.kind === 'session' ? route.focus.threadId : null;
	const sessionMode = sessionThreadId !== null;

	const projectTitle = useMemo(() => {
		if (!projectId) return 'Project';
		return projects.find((project) => project.id === projectId)?.title ?? 'Project';
	}, [projectId, projects]);

	const timelineMessages = useMemo(() => messages.map(toTimelineMessage), [messages]);

	const loadMessagesForThread = useCallback(
		async (threadId: string) => {
			const requestId = ++messagesRequestRef.current;
			try {
				const nextMessages = await client.listMessages(threadId);
				if (requestId !== messagesRequestRef.current) {
					return;
				}
				setMessages(nextMessages);
				setActionError(null);
			} catch (error: unknown) {
				if (requestId !== messagesRequestRef.current) {
					return;
				}
				const message = errorMessage(error, 'Failed to load messages');
				setActionError(message);
			}
		},
		[client],
	);

	useEffect(() => {
		let cancelled = false;
		void (async () => {
			try {
				const [nextThreads, nextDocuments, nextGlobalScreens, nextProjects, nextWorkItems, nextFrames] =
					await Promise.all([
						client.listThreads(),
						client.listDocuments(),
						client.listGlobalScreens(),
						client.listProjects(),
						client.listWorkItems(),
						client.listCompanyCatalog('frame'),
					]);
				if (cancelled) {
					return;
				}
				const agreements = nextFrames.flatMap((record) =>
					record.type === 'frame'
						? [
								{
									id: record.id,
									title: record.title,
									agreementNumber: record.agreementNumber,
									startDate: record.startDate,
									endDate: record.endDate,
								},
							]
						: [],
				);
				setThreads(nextThreads);
				setWorkItems(nextWorkItems);
				setDocuments(nextDocuments);
				setGlobalScreens(nextGlobalScreens);
				setProjects(nextProjects);
				setFrames(agreements);
				const defaultProject = nextProjects[0]?.id ?? null;
				setProjectId((current) => current ?? defaultProject);
				setActionError(null);
			} catch (error: unknown) {
				if (cancelled) {
					return;
				}
				const message = errorMessage(error, 'Failed to load workspace');
				setActionError(message);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [client]);

	useEffect(() => {
		if (!projectId) {
			setPhases([]);
			return;
		}
		let cancelled = false;
		void client.listPhases(projectId).then((nextPhases) => {
			if (!cancelled) setPhases(nextPhases);
		});
		return () => {
			cancelled = true;
		};
	}, [client, projectId]);

	const sessionThread = useMemo(
		() => (sessionThreadId ? (threads.find((thread) => thread.id === sessionThreadId) ?? null) : null),
		[sessionThreadId, threads],
	);
	const sessionLinkedDocumentIds = sessionThread?.documentIds ?? [];

	useEffect(() => {
		if (sessionThreadId) {
			void loadMessagesForThread(sessionThreadId);
			return;
		}
		setMessages([]);
		setOpenDocumentIds([]);
		setActiveDocumentId(null);
	}, [loadMessagesForThread, sessionThreadId]);

	const openDocument = useCallback((documentId: string) => {
		setOpenDocumentIds((current) => (current.includes(documentId) ? current : [...current, documentId]));
		setActiveDocumentId(documentId);
	}, []);

	const workScope = useMemo(() => {
		if (route.focus.kind !== 'project') return null;
		if (route.focus.phaseId) return { kind: 'phase' as const, id: route.focus.phaseId };
		return { kind: 'project' as const, id: route.focus.id };
	}, [route]);
	const agreementTitle = useMemo(() => {
		const focus = route.focus;
		if (focus.kind !== 'project') return undefined;
		const project = projects.find((item) => item.id === focus.id);
		return frames.find((frame) => frame.id === project?.frameAgreementId)?.title;
	}, [frames, projects, route]);
	const requestedModule: WorkModuleId = route.focus.kind === 'project' ? route.focus.module : 'overview';
	const activeModule: WorkModuleId =
		workScope?.kind === 'phase' && requestedModule === 'diary' ? 'overview' : requestedModule;

	useEffect(() => {
		if (!workScope || !loadsModuleView(activeModule)) {
			setModuleView(null);
			return;
		}
		let cancelled = false;
		setModuleView(null);
		void client
			.getWorkModule({ kind: workScope.kind, id: workScope.id }, activeModule)
			.then((view) => {
				if (cancelled) return;
				setModuleView(view);
				setActionError(null);
			})
			.catch((error: unknown) => {
				if (cancelled) return;
				setActionError(errorMessage(error, 'Failed to load module'));
			});
		return () => {
			cancelled = true;
		};
	}, [activeModule, client, workScope]);

	const handleCreateSession = useCallback(
		(parent: { kind: 'project' | 'phase'; id: string }) => {
			void (async () => {
				try {
					const thread = await client.createThread('New session', parent);
					setThreads((current) => [thread, ...current]);
					setRoute({ focus: { kind: 'session', threadId: thread.id } });
					messagesRequestRef.current += 1;
					setMessages([]);
					setActionError(null);
				} catch (error: unknown) {
					const message = errorMessage(error, 'Failed to create session');
					setActionError(message);
				}
			})();
		},
		[client],
	);

	const handleSendMessage = useCallback(
		(body: string) => {
			const trimmed = body.trim();
			if (!trimmed || !sessionThreadId || sending) {
				return;
			}
			setSending(true);
			void client
				.sendMessage(sessionThreadId, trimmed)
				.then((result) => {
					setMessages((current) => [...current, result.userMessage, result.assistantMessage]);
					setActionError(null);
				})
				.catch((error: unknown) => {
					const message = errorMessage(error, 'Failed to send message');
					setActionError(message);
				})
				.finally(() => {
					setSending(false);
				});
		},
		[client, sending, sessionThreadId],
	);

	const openRoute = useCallback((next: WorkspaceRoute) => {
		setRoute(next);
		if (next.focus.kind === 'project') setProjectId(next.focus.id);
	}, []);

	const handleProjectChange = useCallback((nextProjectId: string) => {
		setProjectId(nextProjectId);
		setRoute({ focus: { kind: 'project', id: nextProjectId, module: 'overview' } });
	}, []);

	const handleSelect = useCallback(
		(next: WorkspaceSelection) => {
			const nextProjectId = next.kind === 'project' ? next.id : projectId;
			if (next.kind === 'project') setProjectId(next.id);
			setRoute(selectionToRoute(next, nextProjectId));
		},
		[projectId],
	);

	const handleMoveWork = useCallback(
		(id: string, status: string) => {
			const previous = workItems;
			setWorkItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
			void client.updateWorkItemStatus(id, status).then(
				(updated) => {
					setWorkItems((current) => current.map((item) => (item.id === id ? updated : item)));
				},
				(error: unknown) => {
					setWorkItems(previous);
					setActionError(errorMessage(error, 'Failed to move work'));
				},
			);
		},
		[client, workItems],
	);

	const handleArchiveSession = useCallback(
		(threadId: string) => {
			void (async () => {
				try {
					await client.archiveThread(threadId);
					setThreads((current) => current.filter((thread) => thread.id !== threadId));
					setRoute((current) => {
						if (current.focus.kind === 'session' && current.focus.threadId === threadId && projectId) {
							return { focus: { kind: 'project', id: projectId, module: 'overview' } };
						}
						return current;
					});
					messagesRequestRef.current += 1;
					setMessages([]);
					setActionError(null);
				} catch (error: unknown) {
					const message = errorMessage(error, 'Failed to archive session');
					setActionError(message);
				}
			})();
		},
		[client, projectId],
	);

	const handleRenameSession = useCallback(
		(threadId: string, title: string) => {
			void (async () => {
				let previousTitle: string | null = null;
				setThreads((current) => {
					previousTitle = current.find((thread) => thread.id === threadId)?.title ?? null;
					return current.map((thread) => (thread.id === threadId ? { ...thread, title } : thread));
				});
				try {
					const renamed = await client.renameThread(threadId, title);
					setThreads((current) => current.map((thread) => (thread.id === threadId ? renamed : thread)));
					setActionError(null);
				} catch (error: unknown) {
					if (previousTitle !== null) {
						const restore = previousTitle;
						setThreads((current) =>
							current.map((thread) => (thread.id === threadId ? { ...thread, title: restore } : thread)),
						);
					}
					const message = errorMessage(error, 'Failed to rename session');
					setActionError(message);
				}
			})();
		},
		[client],
	);

	const handleSignOut = useCallback(() => {
		void onLogout().catch((error: unknown) => {
			const message = errorMessage(error, 'Sign out failed');
			setActionError(message);
		});
	}, [onLogout]);

	const focus = route.focus;
	const activeThread = focus.kind === 'session' ? threads.find((thread) => thread.id === focus.threadId) : undefined;
	const phaseId =
		route.focus.kind === 'project'
			? (route.focus.phaseId ?? null)
			: activeThread?.parentKind === 'phase'
				? activeThread.parentId
				: null;
	const namedFrameId = route.focus.kind === 'frame' ? route.focus.id : route.origin?.frameId;
	const crumbs = routeTrail(
		route,
		{
			projectTitle,
			phaseTitle: phases.find((phase) => phase.id === phaseId)?.title ?? 'Phase',
			frameTitle: frames.find((frame) => frame.id === namedFrameId)?.title ?? 'Frame agreement',
			workflowTitle,
			threadTitle: activeThread?.title ?? 'Session',
			moduleLabel: moduleLabel(activeModule),
		},
		{ projectId, phaseId },
	);
	const projectCounts = useMemo(() => {
		const counts: Record<string, number> = {};
		for (const project of projects) counts[project.frameAgreementId] = (counts[project.frameAgreementId] ?? 0) + 1;
		return counts;
	}, [projects]);
	const setProjectModule = (next: WorkModuleId) => {
		setRoute((current) =>
			current.focus.kind === 'project' ? { ...current, focus: { ...current.focus, module: next } } : current,
		);
	};
	const topBar = (
		<KeskaTopBar
			start={
				<div className="flex min-w-0 items-center gap-2">
					<KeskaWorkspaceSidebarTrigger />
					<KeskaWorkspaceNavTrigger />
					<WorkspaceLocation crumbs={crumbs} onOpen={openRoute} />
					<ContentChromeSlot bind={chrome.bindLeading} />
				</div>
			}
			end={
				<>
					<ContentChromeSlot bind={chrome.bindTrailing} />
					{workScope ? (
						<ModuleSelect scopeKind={workScope.kind} value={activeModule} onChange={setProjectModule} />
					) : null}
					{sessionMode ? (
						<SessionLinkedDocumentActions
							documents={documents}
							linkedDocumentIds={sessionLinkedDocumentIds}
							openDocumentIds={openDocumentIds}
							onOpenDocument={openDocument}
						/>
					) : null}
					{sessionMode && openDocumentIds.length > 0 ? (
						<KeskaWorkspaceCompanionTrigger when="collapsed" />
					) : null}
				</>
			}
		/>
	);

	const sidebar =
		projectId && projects.length > 0 ? (
			<WorkspaceSidebar
				globalScreens={globalScreens}
				projects={projects}
				phases={phases}
				threads={threads}
				workItems={workItems}
				projectId={projectId}
				projectTitle={projectTitle}
				selection={selection}
				sessionLabel={sessionLabel}
				onSelect={handleSelect}
				onProjectChange={handleProjectChange}
				onCreateSession={handleCreateSession}
				onArchiveSession={handleArchiveSession}
				onRenameSession={handleRenameSession}
				onSignOut={handleSignOut}
			/>
		) : (
			<div className="p-3 text-sm text-text-secondary">Loading navigation…</div>
		);

	return (
		<ContentChromeProvider leading={chrome.leading} trailing={chrome.trailing}>
			<KeskaWorkspaceShell
				className={sessionMode ? undefined : 'epci-overview-layout'}
				sidebarVariant="wide"
				sidebar={sidebar}
				topBar={topBar}
				companionSizing={sessionMode ? KESKA_WORKSPACE_COMPANION_SIZING_AGENT : undefined}
				companionPanel={
					sessionMode && openDocumentIds.length > 0 ? (
						<DocumentCompanion
							client={client}
							documents={documents}
							openDocumentIds={openDocumentIds}
							activeDocumentId={activeDocumentId}
							onOpenDocumentIdsChange={setOpenDocumentIds}
							onActiveDocumentIdChange={setActiveDocumentId}
							onActionError={(message) => setActionError(message)}
						/>
					) : undefined
				}
			>
				{sessionMode ? <ExpandCompanionWhenDocumentsOpen openDocumentCount={openDocumentIds.length} /> : null}
				<div className="flex h-full min-h-0 flex-col">
					{actionError ? (
						<div className="px-4 pt-3">
							<Callout variant="danger" title="Something went wrong">
								{actionError}
							</Callout>
						</div>
					) : null}
					<div className={sessionMode ? 'flex min-h-0 flex-1 flex-col' : 'flex min-h-0 flex-1 flex-col pb-6'}>
						<WorkspaceBody
							sessionMode={sessionMode}
							sessionCompanionOpen={openDocumentIds.length > 0}
							timelineMessages={timelineMessages}
							onSendMessage={handleSendMessage}
							route={route}
							setRoute={setRoute}
							openRoute={openRoute}
							client={client}
							projects={projects}
							frames={frames}
							projectCounts={projectCounts}
							workItems={workItems}
							onMoveWork={handleMoveWork}
							onWorkflowTitle={setWorkflowTitle}
							workScope={workScope}
							activeModule={activeModule}
							moduleView={moduleView}
							agreementTitle={agreementTitle}
						/>
					</div>
				</div>
			</KeskaWorkspaceShell>
		</ContentChromeProvider>
	);
}
