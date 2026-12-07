import type {
	Anchor,
	Document,
	DocumentSummary,
	EpciDocument,
	Thread,
	WorkItem,
	WorkModuleId,
	WorkModuleView,
	WorkspaceClient,
} from '@epci/client';
import {
	Callout,
	cn,
	KESKA_RAIL_NAV,
	KESKA_RAIL_NAV_EXPANDED,
	KESKA_WORKSPACE_COMPANION_SIZING_AGENT,
	KeskaTopBar,
	KeskaWorkspaceCompanionTrigger,
	KeskaWorkspaceNavTrigger,
	KeskaWorkspaceShell,
	KeskaWorkspaceSidebarTrigger,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadCanvasFraction, saveCanvasFraction } from '../editors-core/canvasLayout';
import { withViewTransition } from '../motion/withViewTransition';
import type { FrameSummary } from './AgreementTable';
import { CommandPaletteHost } from './command/EpciCommandPalette';
import { HandoverRows } from './command/HandoverRows';
import { rememberOpenAnchor } from './command/openAnchor';
import { ContentChromeProvider, ContentChromeSlot, useContentChromeTargets } from './contentChrome';
import { DocumentCompanion } from './DocumentCompanion';
import { errorMessage, userFacingError } from './errorMessage';
import { parseSessionAgentIntent } from './sessionAgentIntent';
import { ModuleSelect } from './ModuleSelect';
import {
	CanvasCompanionRail,
	CanvasKeyboardShortcuts,
	ExpandCompanionWhenDocumentsOpen,
	SessionArtifactsControl,
} from './SessionWorkspaceChrome';
import { toTimelineMessage } from './toTimelineMessage';
import { loadsModuleView, WorkspaceBody } from './WorkspaceBody';
import { RailBrand, WorkspaceSidebar } from './WorkspaceSidebar';
import { moduleLabel } from './workModules';
import { WorkspaceLocation } from './workspaceLocation';
import {
	INITIAL_ROUTE,
	placeFromNavId,
	routeToSelection,
	routeTrail,
	selectionToRoute,
	type WorkspaceRoute,
} from './workspaceRoute';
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
	const [epciDocuments, setEpciDocuments] = useState<DocumentSummary[]>([]);
	const [globalScreens, setGlobalScreens] = useState<Awaited<ReturnType<WorkspaceClient['listGlobalScreens']>>>([]);
	const [projects, setProjects] = useState<Awaited<ReturnType<WorkspaceClient['listProjects']>>>([]);
	const [frames, setFrames] = useState<FrameSummary[]>([]);
	const [workflowTitle, setWorkflowTitle] = useState('');
	const [phases, setPhases] = useState<Awaited<ReturnType<WorkspaceClient['listPhases']>>>([]);
	const [projectId, setProjectId] = useState<string | null>(null);
	const [route, setRouteState] = useState<WorkspaceRoute>(INITIAL_ROUTE);
	const setRoute = useCallback((next: WorkspaceRoute | ((current: WorkspaceRoute) => WorkspaceRoute)) => {
		withViewTransition(() => setRouteState(next));
	}, []);
	const [moduleView, setModuleView] = useState<WorkModuleView | null>(null);
	const [messages, setMessages] = useState<Awaited<ReturnType<WorkspaceClient['listMessages']>>>([]);
	const [sending, setSending] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [askQuote, setAskQuote] = useState<string | null>(null);
	/**
	 * The secondary content pane belongs to the session, not the app: each
	 * thread keeps its own open documents so parallel sessions do not clobber
	 * each other's side content.
	 */
	const [openDocumentsByThread, setOpenDocumentsByThread] = useState<
		Record<string, { open: string[]; active: string | null }>
	>({});
	const sessionThreadId = route.focus.kind === 'session' ? route.focus.threadId : null;
	const sessionDocs = (sessionThreadId ? openDocumentsByThread[sessionThreadId] : undefined) ?? {
		open: [],
		active: null,
	};
	const openDocumentIds = sessionDocs.open;
	const activeDocumentId = sessionDocs.active;
	const messagesRequestRef = useRef(0);
	/** Remembered canvas divider fraction (spec 6.1): the companion reopens at its last share. */
	const canvasFractionRef = useRef<number | null>(loadCanvasFraction());
	const companionSizeRef = useRef<HTMLDivElement | null>(null);

	const selection = useMemo(() => routeToSelection(route), [route]);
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
				const [
					nextThreads,
					nextDocuments,
					nextEpciDocuments,
					nextGlobalScreens,
					nextProjects,
					nextWorkItems,
					nextFrames,
				] = await Promise.all([
					client.listThreads(),
					client.listDocuments(),
					client.listEpciDocuments(),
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
				setEpciDocuments(nextEpciDocuments);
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
	const actionErrorView = useMemo(
		() => (actionError ? userFacingError(new Error(actionError), actionError) : null),
		[actionError],
	);

	useEffect(() => {
		if (sessionThreadId) {
			void loadMessagesForThread(sessionThreadId);
			return;
		}
		setMessages([]);
	}, [loadMessagesForThread, sessionThreadId]);

	const openDocument = useCallback(
		(documentId: string, anchor?: Anchor) => {
			if (!sessionThreadId) {
				setActionError(
					`${documentId} opens inside a session. Pick a session from the sidebar to read it there, or add it as a note.`,
				);
				return;
			}
			rememberOpenAnchor(documentId, anchor);
			setOpenDocumentsByThread((current) => {
				const prev = current[sessionThreadId] ?? { open: [], active: null };
				return {
					...current,
					[sessionThreadId]: {
						open: prev.open.includes(documentId) ? prev.open : [...prev.open, documentId],
						active: documentId,
					},
				};
			});
		},
		[sessionThreadId],
	);

	const handleOpenDocumentIdsChange = useCallback(
		(ids: string[]) => {
			if (!sessionThreadId) return;
			setOpenDocumentsByThread((current) => {
				const prev = current[sessionThreadId] ?? { open: [], active: null };
				const active = prev.active && ids.includes(prev.active) ? prev.active : (ids[0] ?? null);
				return { ...current, [sessionThreadId]: { open: ids, active } };
			});
		},
		[sessionThreadId],
	);

	const handleActiveDocumentIdChange = useCallback(
		(id: string | null) => {
			if (!sessionThreadId) return;
			setOpenDocumentsByThread((current) => {
				const prev = current[sessionThreadId] ?? { open: [], active: null };
				if (prev.active === id) return current;
				return { ...current, [sessionThreadId]: { ...prev, active: id } };
			});
		},
		[sessionThreadId],
	);

	const handleActionError = useCallback((message: string | null) => setActionError(message), []);

	const handleEpciDocumentCreated = useCallback(
		(doc: EpciDocument) => {
			setEpciDocuments((current) =>
				current.some((item) => item.id === doc.id)
					? current
					: [
							...current,
							{
								id: doc.id,
								projectId: doc.projectId,
								typeId: doc.typeId,
								title: doc.title,
								revision: doc.revision,
								statusId: doc.statusId,
								ownerId: doc.ownerId,
							},
						],
			);
			openDocument(doc.id);
		},
		[openDocument],
	);

	const sessionMessageBodies = useMemo(() => messages.map((message) => message.body), [messages]);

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
		[client, setRoute],
	);

	const handleSendMessage = useCallback(
		(body: string) => {
			const trimmed = body.trim();
			if (!trimmed || !sessionThreadId || sending) {
				return;
			}
			const intent = parseSessionAgentIntent(trimmed, {
				activeDocumentId,
				linkedDocumentIds: sessionLinkedDocumentIds,
			});
			setSending(true);
			void client
				.sendMessage(sessionThreadId, trimmed)
				.then((result) => {
					const assistant =
						intent !== null
							? { ...result.assistantMessage, body: intent.assistantBody }
							: result.assistantMessage;
					setMessages((current) => [...current, result.userMessage, assistant]);
					if (intent?.kind === 'draft_section' || intent?.kind === 'open_document') {
						openDocument(intent.docId);
					}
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
		[activeDocumentId, client, openDocument, sending, sessionLinkedDocumentIds, sessionThreadId],
	);

	const openRoute = useCallback(
		(next: WorkspaceRoute) => {
			setRoute(next);
			if (next.focus.kind === 'project') setProjectId(next.focus.id);
		},
		[setRoute],
	);

	const handleProjectChange = useCallback(
		(nextProjectId: string) => {
			setProjectId(nextProjectId);
			setRoute({ focus: { kind: 'project', id: nextProjectId, module: 'overview' } });
		},
		[setRoute],
	);

	const handleSelect = useCallback(
		(next: WorkspaceSelection) => {
			const nextProjectId = next.kind === 'project' ? next.id : projectId;
			if (next.kind === 'project') setProjectId(next.id);
			setRoute(selectionToRoute(next, nextProjectId));
		},
		[projectId, setRoute],
	);

	const handleCreateWork = useCallback(
		async (input: { title: string; projectTitle: string; startDate: string; endDate: string }) => {
			try {
				const created = await client.createWorkItem({
					title: input.title,
					projectTitle: input.projectTitle,
					assignee: sessionLabel,
					startDate: input.startDate,
					endDate: input.endDate,
				});
				setWorkItems((current) => [created, ...current]);
				setActionError(null);
			} catch (error: unknown) {
				setActionError(errorMessage(error, 'Failed to create task'));
			}
		},
		[client, sessionLabel],
	);

	const handleUpdateWork = useCallback(
		(id: string, patch: import('./my-work/workItemPatch').WorkItemPatch) => {
			const previous = workItems;
			setWorkItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
			void client.updateWorkItem({ id, ...patch }).then(
				(updated) => {
					setWorkItems((current) => current.map((item) => (item.id === id ? updated : item)));
				},
				(error: unknown) => {
					setWorkItems(previous);
					setActionError(errorMessage(error, 'Failed to update work'));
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
		[client, projectId, setRoute],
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
	// Observe the companion column so its share of the canvas row is
	// remembered (snapped near 30/70 and 70/30) for the next open.
	// biome-ignore lint/correctness/useExhaustiveDependencies: re-subscribes when the companion mounts
	useEffect(() => {
		const node = companionSizeRef.current;
		if (!node || typeof ResizeObserver === 'undefined') return;
		const save = () => {
			const row = node.parentElement?.parentElement;
			const rowWidth = row?.getBoundingClientRect().width ?? 0;
			const width = node.getBoundingClientRect().width;
			if (rowWidth > 0 && width > 0) {
				canvasFractionRef.current = saveCanvasFraction(width / rowWidth);
			}
		};
		const observer = new ResizeObserver(save);
		observer.observe(node);
		return () => observer.disconnect();
	}, [sessionMode, openDocumentIds.length]);

	const topBar = (
		<KeskaTopBar
			className={sessionMode ? 'epci-session-top-bar' : undefined}
			start={
				<div className="flex min-w-0 items-center gap-2 overflow-hidden">
					<KeskaWorkspaceSidebarTrigger />
					<KeskaWorkspaceNavTrigger />
					<WorkspaceLocation crumbs={crumbs} onOpen={openRoute} />
					<ContentChromeSlot bind={chrome.bindLeading} />
				</div>
			}
			end={
				<>
					<ContentChromeSlot bind={chrome.bindTrailing} />
					<CommandPaletteHost
						client={client}
						documents={epciDocuments}
						screens={globalScreens}
						onOpenDocument={openDocument}
						onSelectScreen={(navId) => {
							const place = placeFromNavId(navId);
							if (place) openRoute({ focus: { kind: 'place', place, view: 'list' } });
							else handleSelect({ kind: 'global', id: navId });
						}}
						onNewSession={projectId ? () => handleCreateSession({ kind: 'project', id: projectId }) : undefined}
						onNotice={setActionError}
					/>
					{workScope ? (
						<ModuleSelect scopeKind={workScope.kind} value={activeModule} onChange={setProjectModule} />
					) : null}
					{sessionMode ? (
						<SessionArtifactsControl
							documents={documents}
							epciDocuments={epciDocuments}
							linkedDocumentIds={sessionLinkedDocumentIds}
							openDocumentIds={openDocumentIds}
							messageBodies={sessionMessageBodies}
							onOpenDocument={openDocument}
						/>
					) : null}
					{sessionMode && openDocumentIds.length > 0 ? <KeskaWorkspaceCompanionTrigger when="collapsed" /> : null}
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
			<div className={cn(KESKA_RAIL_NAV, KESKA_RAIL_NAV_EXPANDED, 'epci-workspace-nav h-full min-h-0')}>
				<RailBrand />
			</div>
		);

	return (
		<ContentChromeProvider leading={chrome.leading} trailing={chrome.trailing}>
			<KeskaWorkspaceShell
				className={sessionMode ? undefined : 'epci-overview-layout'}
				sidebarVariant="wide"
				sidebar={sidebar}
				topBar={topBar}
				companionSizing={
					sessionMode
						? (() => {
								const agentMax = KESKA_WORKSPACE_COMPANION_SIZING_AGENT.maxFraction ?? 0.5;
								const remembered = canvasFractionRef.current ?? 0.5;
								return {
									...KESKA_WORKSPACE_COMPANION_SIZING_AGENT,
									// Ignore stale saves from the wide-editor era (e.g. 0.7 / 0.92 in localStorage).
									defaultFraction: Math.min(remembered, agentMax),
								};
							})()
						: undefined
				}
				companionPanel={
					sessionMode && openDocumentIds.length > 0 ? (
						<div ref={companionSizeRef} className="flex h-full min-h-0 flex-col">
							<DocumentCompanion
								client={client}
								documents={documents}
								epciDocuments={epciDocuments}
								openDocumentIds={openDocumentIds}
								activeDocumentId={activeDocumentId}
								onOpenDocumentIdsChange={handleOpenDocumentIdsChange}
								onActiveDocumentIdChange={handleActiveDocumentIdChange}
								onOpenDocument={openDocument}
								onEpciDocumentCreated={handleEpciDocumentCreated}
								onActionError={handleActionError}
							/>
						</div>
					) : undefined
				}
			>
				{sessionMode ? <ExpandCompanionWhenDocumentsOpen openDocumentCount={openDocumentIds.length} /> : null}
				{sessionMode ? <CanvasKeyboardShortcuts /> : null}
				<div className="flex h-full min-h-0 flex-col">
					{actionErrorView ? (
						<div className="px-4 pt-3">
							<Callout variant={actionErrorView.variant} title={actionErrorView.title}>
								{actionErrorView.detail}
							</Callout>
						</div>
					) : null}
					<div
						className={
							sessionMode
								? 'epci-surface flex min-h-0 flex-1 flex-row'
								: 'epci-surface flex min-h-0 flex-1 flex-row pb-6'
						}
					>
						{sessionMode && openDocumentIds.length > 0 ? (
							<CanvasCompanionRail
								tabs={openDocumentIds.map((id) => ({
									id,
									title:
										documents.find((doc) => doc.id === id)?.title ??
										epciDocuments.find((doc) => doc.id === id)?.title ??
										id,
								}))}
								activeDocumentId={activeDocumentId}
								onSelectDocument={handleActiveDocumentIdChange}
							/>
						) : null}
						<div className="flex min-h-0 min-w-0 flex-1 flex-col">
							<WorkspaceBody
								sessionMode={sessionMode}
								timelineMessages={timelineMessages}
								onSendMessage={handleSendMessage}
								askQuote={askQuote}
								onClearAskQuote={() => setAskQuote(null)}
								route={route}
								setRoute={setRoute}
								openRoute={openRoute}
								client={client}
								projects={projects}
								frames={frames}
								projectCounts={projectCounts}
								workItems={workItems}
								onUpdateWork={handleUpdateWork}
								onCreateWork={handleCreateWork}
								assigneeLabel={sessionLabel}
								projectTitle={projectTitle}
								onWorkflowTitle={setWorkflowTitle}
								workScope={workScope}
								activeModule={activeModule}
								moduleView={moduleView}
								agreementTitle={agreementTitle}
							/>
							{route.focus.kind === 'place' && route.focus.place === 'my-work' ? (
								<HandoverRows client={client} onOpenDocument={openDocument} />
							) : null}
						</div>
					</div>
				</div>
			</KeskaWorkspaceShell>
		</ContentChromeProvider>
	);
}
