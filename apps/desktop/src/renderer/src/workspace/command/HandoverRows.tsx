import type { Anchor, DocumentSummary, Handover, WorkspaceClient } from '@epci/client';
import { Badge, Button } from '@keska/ui';
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../errorMessage';
import { formatWhen } from '../format';
import { buildHandoverRows, type HandoverRow } from './commandPaletteModel';

function dueLabel(handover: Handover): string | null {
	if (!handover.dueAt) return null;
	const when = formatWhen(handover.dueAt);
	return when ? `Due ${when}` : `Due ${handover.dueAt}`;
}

function HandoverRowView({
	row,
	onOpenDocument,
}: {
	row: HandoverRow;
	onOpenDocument: (documentId: string, anchor?: Anchor) => void;
}) {
	const { handover, documentTitle, preview, anchor } = row;
	return (
		<article className="flex flex-col gap-1 rounded-md border border-border p-3 sm:flex-row sm:items-start sm:justify-between">
			<div className="min-w-0">
				<p className="text-sm font-medium text-foreground">{documentTitle}</p>
				<p className="truncate text-sm text-text-secondary">{handover.documentId}</p>
				{preview ? <p className="text-sm text-text-secondary">{preview}</p> : null}
				{!preview ? <p className="text-sm text-text-muted">No note on this handover.</p> : null}
				<div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
					<Badge variant="outline" tone="neutral" label={handover.kind} />
					{dueLabel(handover) ? <span>{dueLabel(handover)}</span> : <span>No due date — last to open</span>}
				</div>
			</div>
			<Button
				type="button"
				variant="outline"
				size="small"
				aria-label={`Open ${documentTitle}`}
				onClick={() => onOpenDocument(handover.documentId, anchor)}
			>
				Open
			</Button>
		</article>
	);
}

/**
 * Incoming handovers for the current session, soonest due first. Empty
 * handovers simply render nothing; an open failure names the way past.
 */
export function HandoverRows({
	client,
	onOpenDocument,
}: {
	client: WorkspaceClient;
	onOpenDocument: (documentId: string, anchor?: Anchor) => void;
}) {
	const [rows, setRows] = useState<HandoverRow[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		if (!client.listEpciHandovers) return;
		try {
			const session = await client.getEpciSession();
			const [all, documents] = await Promise.all([
				client.listEpciHandovers(),
				client.listEpciDocuments().catch(() => [] as DocumentSummary[]),
			]);
			const mine = all.filter((item) => item.toId === session.id && item.state === 'open');
			setRows(buildHandoverRows(mine, documents));
			setError(null);
		} catch (failure: unknown) {
			setError(errorMessage(failure, 'Failed to load handovers'));
		}
	}, [client]);

	useEffect(() => {
		void load();
	}, [load]);

	if (rows === null || rows.length === 0) {
		if (!error) return null;
	}
	return (
		<section aria-label="Handovers to open" className="flex flex-col gap-2 border-b border-border-subtle px-3 py-3">
			<h2 className="text-sm font-semibold text-foreground">Handovers to open</h2>
			{(rows ?? []).map((row) => (
				<HandoverRowView key={row.handover.id} row={row} onOpenDocument={onOpenDocument} />
			))}
			{error ? (
				<p role="alert" className="text-sm text-destructive">
					{error} — you can still open the document from its session, or add it as a note.
				</p>
			) : null}
		</section>
	);
}
