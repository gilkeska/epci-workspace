import type { Document, DocumentSummary, EpciDocument, WorkspaceClient } from '@epci/client';
import {
	closeWorkbenchTab,
	createWorkbenchPane,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
	findWorkbenchViewPane,
	firstWorkbenchPaneId,
	Icon,
	KeskaTopBar,
	KeskaWorkspaceCompanionTrigger,
	listWorkbenchPanes,
	openWorkbenchView,
	Workbench,
	type WorkbenchNode,
	type WorkbenchView,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DocumentCanvas } from '../editors/canvas/DocumentCanvas';
import { NewDocumentDialog, resolveNewDocumentProjectId } from './documents/NewDocumentDialog';

export type DocumentCompanionProps = {
	client: WorkspaceClient;
	documents: Document[];
	epciDocuments: DocumentSummary[];
	openDocumentIds: string[];
	activeDocumentId: string | null;
	onOpenDocumentIdsChange: (ids: string[]) => void;
	onActiveDocumentIdChange: (id: string | null) => void;
	onOpenDocument: (id: string) => void;
	onEpciDocumentCreated: (doc: EpciDocument) => void;
	onActionError: (message: string | null) => void;
};

/**
 * Which tab to activate after `closedId` is removed: keep the current active
 * tab when it survives, otherwise activate the tab that slid into the closed
 * tab's position (the next tab), falling back to the previous tab.
 */
export function nextActiveAfterClose(
	openDocumentIds: string[],
	activeDocumentId: string | null,
	closedId: string,
): string | null {
	const remaining = openDocumentIds.filter((id) => id !== closedId);
	if (remaining.length === 0) {
		return null;
	}
	if (activeDocumentId && activeDocumentId !== closedId && remaining.includes(activeDocumentId)) {
		return activeDocumentId;
	}
	const closedIndex = openDocumentIds.indexOf(closedId);
	return remaining[closedIndex] ?? remaining[closedIndex - 1] ?? remaining[0] ?? null;
}

function resolveDocumentTitle(
	documents: Document[],
	epciDocuments: DocumentSummary[],
	documentId: string,
): string {
	return (
		documents.find((doc) => doc.id === documentId)?.title ??
		epciDocuments.find((doc) => doc.id === documentId)?.title ??
		documentId
	);
}

function CompanionAddTabMenu({
	epciDocuments,
	openDocumentIds,
	activeDocumentId,
	onOpenDocument,
	onNewDocument,
}: {
	epciDocuments: DocumentSummary[];
	openDocumentIds: string[];
	activeDocumentId: string | null;
	onOpenDocument: (id: string) => void;
	onNewDocument: () => void;
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: closes the menu when the active tab changes
	useEffect(() => {
		setMenuOpen(false);
	}, [activeDocumentId]);
	const closedEpciDocuments = epciDocuments.filter((doc) => !openDocumentIds.includes(doc.id));
	return (
		<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
			<DropdownMenuTrigger
				nativeButton
				render={
					<button
						type="button"
						className="epci-companion-tab__add"
						aria-label="Add or open document"
						title="Add or open document"
					>
						<Icon aria-hidden name="Plus" size={12} />
					</button>
				}
			/>
			<DropdownMenuContent align="end" className="min-w-[13.5rem]">
				<DropdownMenuGroup>
					<DropdownMenuItem
						onClick={() => {
							setMenuOpen(false);
							onNewDocument();
						}}
						onSelect={() => {
							setMenuOpen(false);
							onNewDocument();
						}}
					>
						New document
					</DropdownMenuItem>
				</DropdownMenuGroup>
				{closedEpciDocuments.length > 0 ? (
					<DropdownMenuGroup>
						<DropdownMenuLabel>Open document</DropdownMenuLabel>
						{closedEpciDocuments.map((doc) => (
							<DropdownMenuItem
								key={doc.id}
								onClick={() => {
									setMenuOpen(false);
									onOpenDocument(doc.id);
								}}
								onSelect={() => {
									setMenuOpen(false);
									onOpenDocument(doc.id);
								}}
							>
								{doc.title}
							</DropdownMenuItem>
						))}
					</DropdownMenuGroup>
				) : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function DocumentCompanion({
	client,
	documents,
	epciDocuments,
	openDocumentIds,
	activeDocumentId,
	onOpenDocumentIdsChange,
	onActiveDocumentIdChange,
	onOpenDocument,
	onEpciDocumentCreated,
	onActionError,
}: DocumentCompanionProps) {
	const [layout, setLayout] = useState<WorkbenchNode>(() => createWorkbenchPane([]));
	const [newDialogOpen, setNewDialogOpen] = useState(false);
	const closedTabsRef = useRef<string[]>([]);

	const workbenchViews: WorkbenchView[] = useMemo(
		() =>
			openDocumentIds.map((id) => ({
				id,
				label: resolveDocumentTitle(documents, epciDocuments, id),
				closable: true,
			})),
		[openDocumentIds, documents, epciDocuments],
	);

	const syncOpenDocument = useCallback(
		(documentId: string) => {
			setLayout((current) => {
				const paneId = firstWorkbenchPaneId(current);
				return openWorkbenchView(current, documentId, paneId);
			});
			onActiveDocumentIdChange(documentId);
		},
		[onActiveDocumentIdChange],
	);

	useEffect(() => {
		if (openDocumentIds.length === 0) {
			return;
		}
		const preferred =
			activeDocumentId && openDocumentIds.includes(activeDocumentId) ? activeDocumentId : openDocumentIds[0];
		if (preferred) {
			setLayout((current) => {
				let next = current;
				const paneId = firstWorkbenchPaneId(next);
				for (const id of openDocumentIds) {
					if (!listWorkbenchPanes(next).some((pane) => pane.tabs.includes(id))) {
						next = openWorkbenchView(next, id, paneId);
					}
				}
				const host = findWorkbenchViewPane(next, preferred);
				return host ? openWorkbenchView(next, preferred, host.id) : next;
			});
		}
	}, [activeDocumentId, openDocumentIds]);

	useEffect(() => {
		const wanted = new Set(openDocumentIds);
		setLayout((current) => {
			let next = current;
			for (const pane of listWorkbenchPanes(current)) {
				for (const tab of pane.tabs) {
					if (!wanted.has(tab)) {
						next = closeWorkbenchTab(next, pane.id, tab);
					}
				}
			}
			return next;
		});
	}, [openDocumentIds]);

	const handleCloseTab = useCallback(
		(documentId: string) => {
			if (!openDocumentIds.includes(documentId)) {
				return;
			}
			closedTabsRef.current = [...closedTabsRef.current.filter((id) => id !== documentId), documentId];
			const remaining = openDocumentIds.filter((id) => id !== documentId);
			const nextActive = nextActiveAfterClose(openDocumentIds, activeDocumentId, documentId);
			setLayout((current) => {
				const host = findWorkbenchViewPane(current, documentId);
				return host ? closeWorkbenchTab(current, host.id, documentId) : current;
			});
			onOpenDocumentIdsChange(remaining);
			onActiveDocumentIdChange(nextActive);
		},
		[activeDocumentId, onActiveDocumentIdChange, onOpenDocumentIdsChange, openDocumentIds],
	);

	const reopenLastClosedTab = useCallback(() => {
		const last = closedTabsRef.current[closedTabsRef.current.length - 1];
		if (!last || openDocumentIds.includes(last)) return;
		closedTabsRef.current = closedTabsRef.current.filter((id) => id !== last);
		onOpenDocument(last);
		onActiveDocumentIdChange(last);
	}, [onActiveDocumentIdChange, onOpenDocument, openDocumentIds]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey) || !event.shiftKey) return;
			if (event.key.toLowerCase() !== 't') return;
			event.preventDefault();
			reopenLastClosedTab();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [reopenLastClosedTab]);

	const handleLayoutChange = useCallback(
		(next: WorkbenchNode) => {
			setLayout(next);
			const panes = listWorkbenchPanes(next);
			const openIds = new Set(panes.flatMap((pane) => pane.tabs));
			const remaining = openDocumentIds.filter((id) => openIds.has(id));
			onOpenDocumentIdsChange(remaining);
			const active =
				panes
					.map((pane) => pane.active)
					.find((id): id is string => id !== null && openIds.has(id) && remaining.includes(id)) ??
				remaining[0] ??
				null;
			onActiveDocumentIdChange(active);
		},
		[onActiveDocumentIdChange, onOpenDocumentIdsChange, openDocumentIds],
	);

	const activeId = activeDocumentId ?? openDocumentIds[0] ?? '';
	const newDocumentProjectId = resolveNewDocumentProjectId(epciDocuments);

	return (
		<div className="epci-document-companion flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground">
			<KeskaTopBar
				className="epci-companion-top-bar"
				end={<KeskaWorkspaceCompanionTrigger />}
				start={
					<div className="epci-companion-tab-row">
						<div className="epci-companion-tabs" data-testid="companion-tabs">
							{workbenchViews.map((view) => {
								const selected = view.id === activeId;
								return (
									<span key={view.id} className={`epci-companion-tab${selected ? ' is-on' : ''}`}>
										<button
											type="button"
											title={view.label}
											aria-label={view.label}
											aria-current={selected || undefined}
											className="epci-companion-tab__label"
											onClick={() => syncOpenDocument(view.id)}
											onAuxClick={(event) => {
												if (event.button === 1) {
													event.preventDefault();
													handleCloseTab(view.id);
												}
											}}
										>
											{view.label}
										</button>
										<button
											type="button"
											aria-label={`Close ${view.label}`}
											className="epci-companion-tab__close"
											onClick={() => handleCloseTab(view.id)}
										>
											<Icon aria-hidden name="X" size={12} />
										</button>
									</span>
								);
							})}
							<CompanionAddTabMenu
								epciDocuments={epciDocuments}
								openDocumentIds={openDocumentIds}
								activeDocumentId={activeId}
								onOpenDocument={onOpenDocument}
								onNewDocument={() => setNewDialogOpen(true)}
							/>
						</div>
					</div>
				}
			/>
			<NewDocumentDialog
				open={newDialogOpen}
				onOpenChange={setNewDialogOpen}
				client={client}
				projectId={newDocumentProjectId}
				onCreated={(doc) => {
					onEpciDocumentCreated(doc);
					onActionError(null);
				}}
			/>
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden">
				<Workbench
					className="epci-workbench-hide-tab-strip h-full"
					layout={layout}
					showViewMenu={false}
					views={workbenchViews}
					onLayoutChange={handleLayoutChange}
					emptyDescription="Open a document from the session to work on it here."
					emptyTitle="No open documents"
					renderView={(viewId) => (
						<DocumentCanvas
							documentId={viewId}
							title={resolveDocumentTitle(documents, epciDocuments, viewId)}
						/>
					)}
				/>
			</div>
		</div>
	);
}