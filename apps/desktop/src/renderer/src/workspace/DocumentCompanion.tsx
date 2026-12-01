import type { Document, WorkspaceClient } from '@epci/client';
import {
	Button,
	createWorkbenchPane,
	firstWorkbenchPaneId,
	KeskaTopBar,
	KeskaWorkspaceCompanionTrigger,
	listWorkbenchPanes,
	openWorkbenchView,
	TabStrip,
	Workbench,
	type WorkbenchNode,
	type WorkbenchView,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { errorMessage } from './errorMessage';

type DocumentDraftState = Record<string, string | undefined>;

function DocumentEditor({
	title,
	draft,
	saving,
	onDraftChange,
	onSave,
}: {
	title: string;
	draft: string;
	saving: boolean;
	onDraftChange: (next: string) => void;
	onSave: () => void;
}) {
	return (
		<div className="flex h-full min-h-0 flex-col gap-3 p-3">
			<textarea
				aria-label={title}
				className="min-h-0 flex-1 resize-none rounded-md border border-border bg-background p-3 text-sm"
				value={draft}
				onChange={(event) => onDraftChange(event.target.value)}
			/>
			<div className="flex shrink-0 justify-end">
				<Button type="button" disabled={saving} onClick={() => onSave()}>
					Save
				</Button>
			</div>
		</div>
	);
}

export type DocumentCompanionProps = {
	client: WorkspaceClient;
	documents: Document[];
	openDocumentIds: string[];
	activeDocumentId: string | null;
	onOpenDocumentIdsChange: (ids: string[]) => void;
	onActiveDocumentIdChange: (id: string | null) => void;
	onActionError: (message: string | null) => void;
};

export function DocumentCompanion({
	client,
	documents,
	openDocumentIds,
	activeDocumentId,
	onOpenDocumentIdsChange,
	onActiveDocumentIdChange,
	onActionError,
}: DocumentCompanionProps) {
	const [layout, setLayout] = useState<WorkbenchNode>(() => createWorkbenchPane([]));
	const [drafts, setDrafts] = useState<DocumentDraftState>({});
	const [savingDocumentId, setSavingDocumentId] = useState<string | null>(null);
	const loadingDraftsRef = useRef(new Set<string>());

	const workbenchViews: WorkbenchView[] = useMemo(
		() =>
			openDocumentIds.map((id) => {
				const doc = documents.find((item) => item.id === id);
				return { id, label: doc?.title ?? id, closable: true };
			}),
		[openDocumentIds, documents],
	);

	const tabStripItems = useMemo(
		() => workbenchViews.map((view) => ({ name: view.id, label: view.label })),
		[workbenchViews],
	);

	const ensureDocumentDraft = useCallback(
		(documentId: string) => {
			if (loadingDraftsRef.current.has(documentId)) {
				return;
			}
			loadingDraftsRef.current.add(documentId);
			void client
				.getDocument(documentId)
				.then((doc) => {
					setDrafts((current) =>
						current[documentId] === undefined ? { ...current, [documentId]: doc.body } : current,
					);
				})
				.catch((error: unknown) => {
					const message = errorMessage(error, 'Failed to load document');
					onActionError(message);
					setDrafts((current) => (current[documentId] === undefined ? { ...current, [documentId]: '' } : current));
				})
				.finally(() => {
					loadingDraftsRef.current.delete(documentId);
				});
		},
		[client, onActionError],
	);

	const syncOpenDocument = useCallback(
		(documentId: string) => {
			ensureDocumentDraft(documentId);
			setLayout((current) => {
				const paneId = firstWorkbenchPaneId(current);
				return openWorkbenchView(current, documentId, paneId);
			});
			onActiveDocumentIdChange(documentId);
		},
		[ensureDocumentDraft, onActiveDocumentIdChange],
	);

	useEffect(() => {
		if (openDocumentIds.length === 0) {
			return;
		}
		const preferred =
			activeDocumentId && openDocumentIds.includes(activeDocumentId) ? activeDocumentId : openDocumentIds[0];
		if (preferred) {
			syncOpenDocument(preferred);
		}
	}, [activeDocumentId, openDocumentIds, syncOpenDocument]);

	const handleLayoutChange = useCallback(
		(next: WorkbenchNode) => {
			setLayout(next);
			const openIds = new Set(listWorkbenchPanes(next).flatMap((pane) => pane.tabs));
			const remaining = openDocumentIds.filter((id) => openIds.has(id));
			onOpenDocumentIdsChange(remaining);
			const active =
				listWorkbenchPanes(next)
					.map((pane) => pane.active)
					.find((id): id is string => Boolean(id)) ??
				remaining[0] ??
				null;
			onActiveDocumentIdChange(active);
		},
		[onActiveDocumentIdChange, onOpenDocumentIdsChange, openDocumentIds],
	);

	const handleSaveDocument = useCallback(
		(documentId: string) => {
			const draft = drafts[documentId];
			if (draft === undefined) {
				return;
			}
			setSavingDocumentId(documentId);
			void client
				.updateDocument(documentId, draft)
				.then((doc) => {
					setDrafts((current) => ({ ...current, [documentId]: doc.body }));
					onActionError(null);
				})
				.catch((error: unknown) => {
					const message = errorMessage(error, 'Failed to save document');
					onActionError(message);
				})
				.finally(() => {
					setSavingDocumentId(null);
				});
		},
		[client, drafts, onActionError],
	);

	const activeId = activeDocumentId ?? openDocumentIds[0] ?? '';

	return (
		<div className="epci-document-companion flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground">
			<KeskaTopBar
				className="epci-companion-top-bar"
				end={<KeskaWorkspaceCompanionTrigger />}
				start={
					tabStripItems.length > 0 ? (
						<TabStrip
							className="min-w-0 flex-1"
							enableMore
							stripOnly
							tabs={tabStripItems}
							value={activeId}
							variant="pill"
							onChange={(name) => {
								syncOpenDocument(name);
							}}
						/>
					) : (
						<span className="text-sm text-text-secondary">Documents</span>
					)
				}
			/>
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden">
				<Workbench
					className="epci-workbench-hide-tab-strip h-full"
					layout={layout}
					showViewMenu={false}
					views={workbenchViews}
					onLayoutChange={handleLayoutChange}
					emptyDescription="Open a document from a session to edit it here."
					emptyTitle="No open documents"
					renderView={(viewId) => {
						const document = documents.find((item) => item.id === viewId);
						const title = document?.title ?? viewId;
						const draft = drafts[viewId];
						if (draft === undefined) {
							return <p className="p-3 text-sm text-text-secondary">Loading…</p>;
						}
						return (
							<DocumentEditor
								title={title}
								draft={draft}
								saving={savingDocumentId === viewId}
								onDraftChange={(next) => setDrafts((current) => ({ ...current, [viewId]: next }))}
								onSave={() => handleSaveDocument(viewId)}
							/>
						);
					}}
				/>
			</div>
		</div>
	);
}
