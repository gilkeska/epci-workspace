import type { Document } from '@epci/client';
import { Button, useKeskaWorkspaceCompanionOptional } from '@keska/ui';
import { useEffect, useRef } from 'react';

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

export function SessionLinkedDocumentActions({
	documents,
	linkedDocumentIds,
	openDocumentIds,
	onOpenDocument,
}: {
	documents: Document[];
	linkedDocumentIds: string[];
	openDocumentIds: string[];
	onOpenDocument: (documentId: string) => void;
}) {
	const closedLinkedIds = linkedDocumentIds.filter((id) => !openDocumentIds.includes(id));
	if (closedLinkedIds.length === 0) {
		return null;
	}

	return (
		<div className="flex min-w-0 items-center gap-1">
			{closedLinkedIds.map((documentId) => {
				const title = documents.find((doc) => doc.id === documentId)?.title ?? documentId;
				return (
					<Button
						key={documentId}
						type="button"
						variant="secondary"
						size="small"
						onClick={() => onOpenDocument(documentId)}
					>
						Open {title}
					</Button>
				);
			})}
		</div>
	);
}