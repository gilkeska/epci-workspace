import type { DocumentTypeSummary, EpciDocument, WorkspaceClient } from '@epci/client';
import {
	AdvancedSelect,
	Button,
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
} from '@keska/ui';
import { useEffect, useState } from 'react';
import { errorMessage } from '../errorMessage';

/**
 * Project scope for a document created from the session companion.
 *
 * The session mock has no real project context yet (project seeds land
 * separately), so a new EPCI document joins its already-loaded siblings by
 * reusing the first one's project. When nothing is loaded, 'proj-alfa' is the
 * mock seed project — this fallback is temporary and must go away once real
 * project scoping exists.
 */
export function resolveNewDocumentProjectId(epciDocuments: { projectId: string }[]): string {
	return epciDocuments[0]?.projectId ?? 'proj-alfa';
}

export function NewDocumentDialog({
	open,
	onOpenChange,
	client,
	projectId,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	client: WorkspaceClient;
	projectId: string;
	onCreated: (doc: EpciDocument) => void;
}) {
	const [types, setTypes] = useState<DocumentTypeSummary[]>([]);
	const [loadingTypes, setLoadingTypes] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [typeId, setTypeId] = useState('');
	const [title, setTitle] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!open) return;
		setTitle('');
		setError(null);
		setTypeId('');
		setLoadError(null);
		setLoadingTypes(true);
		let cancelled = false;
		void client.listEpciDocumentTypes().then(
			(next) => {
				if (cancelled) return;
				setTypes(next);
				setTypeId(next[0]?.id ?? '');
				setLoadingTypes(false);
			},
			(failure: unknown) => {
				if (cancelled) return;
				setTypes([]);
				setLoadError(errorMessage(failure, 'Failed to load document types'));
				setLoadingTypes(false);
			},
		);
		return () => {
			cancelled = true;
		};
	}, [client, open]);

	const canCreate = title.trim().length > 0 && typeId.length > 0 && !busy && !loadingTypes;

	async function submit() {
		const trimmed = title.trim();
		if (!trimmed || !typeId || busy) return;
		setBusy(true);
		setError(null);
		try {
			const created = await client.createEpciDocument(projectId, typeId, trimmed);
			onCreated(created);
			onOpenChange(false);
		} catch (failure: unknown) {
			setError(errorMessage(failure, 'Failed to create document'));
		} finally {
			setBusy(false);
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>New document</DialogTitle>
				</DialogHeader>
				<div className="flex flex-col gap-3 py-2">
					<Input
						autoFocus
						placeholder="Title"
						aria-label="Document title"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === 'Enter' && canCreate) void submit();
						}}
					/>
					<AdvancedSelect
						ariaLabel="Document type"
						loading={loadingTypes}
						options={types.map((type) => ({ label: type.name, value: type.id }))}
						placeholder="Document type"
						size="small"
						variant="underline"
						value={typeId}
						onChange={(next) => setTypeId(String(next))}
					/>
					{loadError ? (
						<p role="alert" className="text-sm text-destructive">
							{loadError}
						</p>
					) : null}
					{!loadingTypes && !loadError && types.length === 0 ? (
						<p className="text-sm text-text-secondary">No document types available.</p>
					) : null}
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
				</div>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" disabled={!canCreate} onClick={() => void submit()}>
						Create
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
