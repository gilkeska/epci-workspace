import type { Document, Overview, Thread, WorkItem, WorkModuleId, WorkModuleView, WorkspaceClient } from '@epci/client';
import {
	Callout,
	ChatContainer,
	KeskaTopBar,
	KeskaWorkspaceCompanionTrigger,
	KeskaWorkspaceNavTrigger,
	KeskaWorkspaceShell,
	KeskaWorkspaceSidebarTrigger,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ContentChromeProvider, ContentChromeSlot, useContentChromeTargets } from './contentChrome';
import { locationTrail, WorkspaceLocation } from './workspaceLocation';
import { DocumentCompanion } from './DocumentCompanion';
import { ModuleSelect } from './ModuleSelect';
import { MyWorkScreen } from './MyWorkScreen';
import { StaticScreen } from './StaticScreen';
import { toTimelineMessage } from './toTimelineMessage';
import { moduleLabel } from './workModules';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { isSessionSelection, type WorkspaceSelection } from './workspaceSelection';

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
	const [phases, setPhases] = useState<Awaited<ReturnType<WorkspaceClient['listPhases']>>>([]);
	const [projectId, setProjectId] = useState<string | null>(null);
	const [selection, setSelection] = useState<WorkspaceSelection>({ kind: 'global', id: 'global-my-work' });
	const [overview, setOverview] = useState<Overview | null>(null);
	const [module, setModule] = useState<WorkModuleId>('overview');
	const [moduleView, setModuleView] = useState<WorkModuleView | null>(null);
	const [messages, setMessages] = useState<Awaited<ReturnType<WorkspaceClient['listMessages']>>>([]);
	const [sending, setSending] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [openDocumentIds, setOpenDocumentIds] = useState<string[]>([]);
	const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
	const messagesRequestRef = useRef(0);

	const sessionMode = isSessionSelection(selection);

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
				const message = error instanceof Error ? error.message : 'Failed to load messages';
				setActionError(message);
			}
		},
		[client],
	);

	const loadOverview = useCallback(
		async (nextSelection: Exclude<WorkspaceSelection, { kind: 'session'; threadId: string }>) => {
			try {
				const target =
					nextSelection.kind === 'global'
						? ({ kind: 'global', id: nextSelection.id } as const)
						: nextSelection.kind === 'project'
							? ({ kind: 'project', id: nextSelection.id } as const)
							: ({ kind: 'phase', id: nextSelection.id } as const);
				const nextOverview = await client.getOverview(target);
				setOverview(nextOverview);
				setActionError(null);
			} catch (error: unknown) {
				const message = error instanceof Error ? error.message : 'Failed to load overview';
				setActionError(message);
			}
		},
		[client],
	);

	useEffect(() => {
		let cancelled = false;
		void (async () => {
			try {
				const [nextThreads, nextDocuments, nextGlobalScreens, nextProjects, nextWorkItems] = await Promise.all([
					client.listThreads(),
					client.listDocuments(),
					client.listGlobalScreens(),
					client.listProjects(),
					client.listWorkItems(),
				]);
				if (cancelled) {
					return;
				}
				setThreads(nextThreads);
				setWorkItems(nextWorkItems);
				setDocuments(nextDocuments);
				setGlobalScreens(nextGlobalScreens);
				setProjects(nextProjects);
				const defaultProject = nextProjects[0]?.id ?? null;
				setProjectId((current) => current ?? defaultProject);
				setActionError(null);
			} catch (error: unknown) {
				if (cancelled) {
					return;
				}
				const message = error instanceof Error ? error.message : 'Failed to load workspace';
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

	const openDocumentKey = sessionMode
		? (threads.find((thread) => thread.id === selection.threadId)?.documentIds.join('\0') ?? '')
		: '';

	useEffect(() => {
		if (sessionMode) {
			void loadMessagesForThread(selection.threadId);
			const docIds = openDocumentKey.length > 0 ? openDocumentKey.split('\0') : [];
			setOpenDocumentIds(docIds);
			setActiveDocumentId(docIds[0] ?? null);
			setOverview(null);
			return;
		}
		setMessages([]);
		setOpenDocumentIds([]);
		setActiveDocumentId(null);
		if (selection.kind === 'global' && selection.id !== 'global-my-work') void loadOverview(selection);
	}, [loadMessagesForThread, loadOverview, openDocumentKey, selection, sessionMode]);

	const workScope = selection.kind === 'project' || selection.kind === 'phase' ? selection : null;
	const activeModule: WorkModuleId = workScope?.kind === 'phase' && module === 'diary' ? 'overview' : module;

	useEffect(() => {
		if (!workScope) {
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
				const message = error instanceof Error ? error.message : 'Failed to load module';
				setActionError(message);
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
					setSelection({ kind: 'session', threadId: thread.id });
					messagesRequestRef.current += 1;
					setMessages([]);
					setActionError(null);
				} catch (error: unknown) {
					const message = error instanceof Error ? error.message : 'Failed to create session';
					setActionError(message);
				}
			})();
		},
		[client],
	);

	const handleSendMessage = useCallback(
		(body: string) => {
			const trimmed = body.trim();
			if (!trimmed || !sessionMode || sending) {
				return;
			}
			setSending(true);
			void client
				.sendMessage(selection.threadId, trimmed)
				.then((result) => {
					setMessages((current) => [...current, result.userMessage, result.assistantMessage]);
					setActionError(null);
				})
				.catch((error: unknown) => {
					const message = error instanceof Error ? error.message : 'Failed to send message';
					setActionError(message);
				})
				.finally(() => {
					setSending(false);
				});
		},
		[client, selection, sending, sessionMode],
	);

	const handleProjectChange = useCallback((nextProjectId: string) => {
		setProjectId(nextProjectId);
		setSelection({ kind: 'project', id: nextProjectId });
		setModule('overview');
	}, []);

	const handleSelect = useCallback((next: WorkspaceSelection) => {
		setSelection(next);
		if (next.kind !== 'session') setModule('overview');
	}, []);

	const handleArchiveSession = useCallback(
		(threadId: string) => {
			void (async () => {
				try {
					await client.archiveThread(threadId);
					setThreads((current) => current.filter((thread) => thread.id !== threadId));
					setSelection((current) => {
						if (current.kind === 'session' && current.threadId === threadId && projectId) {
							return { kind: 'project', id: projectId };
						}
						return current;
					});
					messagesRequestRef.current += 1;
					setMessages([]);
					setActionError(null);
				} catch (error: unknown) {
					const message = error instanceof Error ? error.message : 'Failed to archive session';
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
					const message = error instanceof Error ? error.message : 'Failed to rename session';
					setActionError(message);
				}
			})();
		},
		[client],
	);

	const handleSignOut = useCallback(() => {
		void onLogout().catch((error: unknown) => {
			const message = error instanceof Error ? error.message : 'Sign out failed';
			setActionError(message);
		});
	}, [onLogout]);

	const screenTitle =
		selection.kind === 'global'
			? (globalScreens.find((screen) => screen.id === selection.id)?.title ?? 'Workspace')
			: moduleLabel(activeModule);
	const crumbs = locationTrail({
		selection,
		projectId,
		projectTitle,
		phases,
		threads,
		screenTitle,
	});

	const topBar = (
		<KeskaTopBar
			start={
				<div className="flex min-w-0 items-center gap-2">
					<KeskaWorkspaceSidebarTrigger />
					<KeskaWorkspaceNavTrigger />
					<WorkspaceLocation crumbs={crumbs} onOpen={handleSelect} />
					<ContentChromeSlot bind={chrome.bindLeading} />
				</div>
			}
			end={
				<>
					<ContentChromeSlot bind={chrome.bindTrailing} />
					{workScope ? (
						<ModuleSelect scopeKind={workScope.kind} value={activeModule} onChange={setModule} />
					) : sessionMode ? (
						<KeskaWorkspaceCompanionTrigger />
					) : null}
				</>
			}
		/>
	);

	const companionPanel = sessionMode ? (
		<DocumentCompanion
			client={client}
			documents={documents}
			openDocumentIds={openDocumentIds}
			activeDocumentId={activeDocumentId}
			onOpenDocumentIdsChange={setOpenDocumentIds}
			onActiveDocumentIdChange={setActiveDocumentId}
			onActionError={(message) => setActionError(message)}
		/>
	) : undefined;

	const sidebar =
		projectId && projects.length > 0 ? (
			<WorkspaceSidebar
				globalScreens={globalScreens}
				projects={projects}
				phases={phases}
				threads={threads}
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
				className={sessionMode ? 'epci-session-layout' : 'epci-overview-layout'}
				sidebarVariant="wide"
				sidebar={sidebar}
				topBar={topBar}
				companionPanel={companionPanel}
			>
				<div className="flex h-full min-h-0 flex-col">
					{actionError ? (
						<div className="px-4 pt-3">
							<Callout variant="danger" title="Something went wrong">
								{actionError}
							</Callout>
						</div>
					) : null}
					<div className="min-h-0 flex-1">
						{sessionMode ? (
							<div className="epci-chat-column mx-auto h-full min-h-0 w-full max-w-xl">
								<ChatContainer
									messages={timelineMessages}
									showAttachButton={false}
									showDictationButton={false}
									emptyStateTitle="Ask about the work in front of you"
									landingComposer={false}
									onSendMessage={handleSendMessage}
								/>
							</div>
						) : selection.kind === 'global' && selection.id === 'global-my-work' ? (
							<MyWorkScreen items={workItems} />
						) : workScope ? (
							moduleView ? (
								<StaticScreen
									module={moduleView.module}
									metrics={moduleView.metrics}
									rows={moduleView.rows}
								/>
							) : (
								<p className="p-6 text-sm text-text-secondary">Loading…</p>
							)
						) : overview ? (
							<StaticScreen description={overview.body} />
						) : (
							<p className="p-6 text-sm text-text-secondary">Loading…</p>
						)}
					</div>
				</div>
			</KeskaWorkspaceShell>
		</ContentChromeProvider>
	);
}