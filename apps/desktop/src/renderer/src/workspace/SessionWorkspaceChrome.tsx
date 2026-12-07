import type { Document } from '@epci/client';
import {
	Button,
	cn,
	Icon,
	PopoverMenu,
	PopoverMenuContent,
	PopoverMenuItem,
	PopoverMenuTrigger,
	useKeskaWorkspaceCompanionOptional,
} from '@keska/ui';
import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Canvas keyboard shortcuts (spec 6.1): Cmd+. collapses the companion to a
 * tab-title rail, Cmd+Shift+E expands it full width. Mount inside the shell
 * so the companion context is in reach. Cmd+S lives in the document pane
 * and Cmd+Shift+T in the companion tabs.
 */
export function CanvasKeyboardShortcuts() {
	const companion = useKeskaWorkspaceCompanionOptional();
	useEffect(() => {
		if (!companion) return;
		const onKey = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey)) return;
			if (event.key === '.') {
				event.preventDefault();
				companion.collapseCompanion();
			} else if (event.shiftKey && event.key.toLowerCase() === 'e') {
				event.preventDefault();
				companion.expandCompanion();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [companion]);
	return null;
}

/**
 * Tab-title rail shown when the canvas collapses (Cmd+.): the open tab
 * titles stay visible and one click expands the companion again. Mount
 * inside the shell next to the main column.
 */
export function CanvasCompanionRail({
	tabs,
	activeDocumentId,
	onSelectDocument,
}: {
	tabs: { id: string; title: string }[];
	activeDocumentId: string | null;
	onSelectDocument: (id: string) => void;
}) {
	const companion = useKeskaWorkspaceCompanionOptional();
	if (!companion?.isCompanionCollapsed || tabs.length === 0) return null;
	return (
		<nav
			aria-label="Documents"
			className="flex w-10 shrink-0 flex-col items-stretch gap-1 overflow-y-auto border-l border-border bg-background py-2"
		>
			<button
				type="button"
				aria-label="Expand documents"
				title="Expand documents (Cmd+Shift+E)"
				className="mx-auto flex size-7 items-center justify-center rounded-md text-text-secondary hover:bg-muted hover:text-foreground"
				onClick={companion.expandCompanion}
			>
				<Icon aria-hidden name="ChevronLeft" size={14} />
			</button>
			{tabs.map((tab) => {
				const selected = tab.id === activeDocumentId;
				return (
					<button
						key={tab.id}
						type="button"
						title={tab.title}
						aria-label={tab.title}
						aria-current={selected || undefined}
						className={`mx-1 truncate rounded-md px-1 py-1.5 text-center text-xs ${
							selected ? 'bg-muted font-medium text-foreground' : 'text-text-secondary hover:text-foreground'
						}`}
						onClick={() => {
							onSelectDocument(tab.id);
							companion.expandCompanion();
						}}
					>
						<span className="block truncate">{tab.title}</span>
					</button>
				);
			})}
		</nav>
	);
}

/** Opens the companion when the first document tab appears (after a prior empty state). */
export function ExpandCompanionWhenDocumentsOpen({ openDocumentCount }: { openDocumentCount: number }) {
	const companion = useKeskaWorkspaceCompanionOptional();
	const previousCountRef = useRef(0);

	useEffect(() => {
		if (!companion) return;
		if (previousCountRef.current === 0 && openDocumentCount > 0) {
			companion.expandCompanion();
		}
		previousCountRef.current = openDocumentCount;
	}, [companion, openDocumentCount]);

	return null;
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * EPCI document ids mentioned in chat message bodies. Only ids the workspace
 * already knows about count, so free-form text can never invent a document.
 */
export function findReferencedEpciDocumentIds(messageBodies: string[], knownDocumentIds: string[]): string[] {
	return knownDocumentIds.filter((id) =>
		messageBodies.some((body) => new RegExp(`\\b${escapeRegExp(id)}\\b`).test(body)),
	);
}

function resolveDocumentTitle(
	documents: Document[],
	epciDocuments: { id: string; title: string }[],
	documentId: string,
): string {
	return (
		documents.find((doc) => doc.id === documentId)?.title ??
		epciDocuments.find((doc) => doc.id === documentId)?.title ??
		documentId
	);
}

function buildSessionArtifactEntries(
	documents: Document[],
	epciDocuments: { id: string; title: string }[],
	linkedDocumentIds: string[],
	openDocumentIds: string[],
	messageBodies: string[] | undefined,
): { documentId: string; label: string }[] {
	const closedLinkedIds = linkedDocumentIds.filter((id) => !openDocumentIds.includes(id));
	const referencedIds = findReferencedEpciDocumentIds(
		messageBodies ?? [],
		epciDocuments.map((doc) => doc.id),
	).filter((id) => !linkedDocumentIds.includes(id) && !openDocumentIds.includes(id));
	const fromSession = [
		...closedLinkedIds.map((documentId) => ({
			documentId,
			label: resolveDocumentTitle(documents, epciDocuments, documentId),
		})),
		...referencedIds.map((documentId) => ({
			documentId,
			label: resolveDocumentTitle(documents, epciDocuments, documentId),
		})),
	];
	if (fromSession.length > 0) return fromSession;
	return epciDocuments
		.filter((doc) => !openDocumentIds.includes(doc.id))
		.map((doc) => ({ documentId: doc.id, label: doc.title }));
}

/** Primary (chat) surface: open linked or referenced artifacts in the companion. */
export function SessionArtifactsControl({
	documents,
	epciDocuments,
	linkedDocumentIds,
	openDocumentIds,
	messageBodies,
	onOpenDocument,
}: {
	documents: Document[];
	epciDocuments: { id: string; title: string }[];
	linkedDocumentIds: string[];
	openDocumentIds: string[];
	messageBodies?: string[];
	onOpenDocument: (documentId: string) => void;
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const entries = useMemo(
		() => buildSessionArtifactEntries(documents, epciDocuments, linkedDocumentIds, openDocumentIds, messageBodies),
		[documents, epciDocuments, linkedDocumentIds, openDocumentIds, messageBodies],
	);

	return (
		<PopoverMenu open={menuOpen} onOpenChange={setMenuOpen}>
			<PopoverMenuTrigger
				nativeButton
				render={
					<Button
						type="button"
						variant="ghost"
						size="small"
						className={cn(
							'epci-session-artifacts__trigger shrink-0 gap-1 px-1.5 text-muted-foreground hover:text-foreground',
						)}
						aria-label={`Artifacts, ${openDocumentIds.length} open`}
						title="Artifacts"
					>
						<Icon aria-hidden name="FileText" size={16} strokeWidth={1.5} />
						<span className="epci-session-artifacts__count tabular-nums">{openDocumentIds.length}</span>
					</Button>
				}
			/>
			<PopoverMenuContent align="start" className="w-64">
				{entries.length === 0 ? (
					<PopoverMenuItem disabled>No documents to open</PopoverMenuItem>
				) : (
					entries.map((entry) => (
						<PopoverMenuItem
							key={entry.documentId}
							icon="FileText"
							onClick={() => {
								setMenuOpen(false);
								onOpenDocument(entry.documentId);
							}}
						>
							{entry.label}
						</PopoverMenuItem>
					))
				)}
			</PopoverMenuContent>
		</PopoverMenu>
	);
}

