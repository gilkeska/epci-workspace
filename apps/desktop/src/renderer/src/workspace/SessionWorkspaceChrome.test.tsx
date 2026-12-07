import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { findReferencedEpciDocumentIds, SessionArtifactsControl } from './SessionWorkspaceChrome';

const LEGACY = [{ id: 'doc-a', title: 'Isolation plan', body: '', updatedAtUnixMs: 0 }];
const EPCI = [
	{ id: 'DOC-1', title: 'Memo one' },
	{ id: 'DOC-2', title: 'Memo two' },
];

describe('SessionArtifactsControl', () => {
	it('opens linked-but-closed documents from the Artifacts menu', () => {
		const onOpenDocument = vi.fn();
		render(
			<SessionArtifactsControl
				documents={LEGACY}
				epciDocuments={EPCI}
				linkedDocumentIds={['doc-a', 'DOC-1']}
				openDocumentIds={['doc-a']}
				onOpenDocument={onOpenDocument}
			/>,
		);

		fireEvent.click(screen.getByRole('button', { name: /Artifacts/i }));
		fireEvent.click(screen.getByText('Memo one'));
		expect(onOpenDocument).toHaveBeenCalledWith('DOC-1');
	});

	it('surfaces chat-referenced EPCI documents in the Artifacts menu', () => {
		const onOpenDocument = vi.fn();
		render(
			<SessionArtifactsControl
				documents={LEGACY}
				epciDocuments={EPCI}
				linkedDocumentIds={[]}
				openDocumentIds={[]}
				messageBodies={['Please review DOC-2 before Friday.']}
				onOpenDocument={onOpenDocument}
			/>,
		);

		fireEvent.click(screen.getByRole('button', { name: /Artifacts/i }));
		fireEvent.click(screen.getByText('Memo two'));
		expect(onOpenDocument).toHaveBeenCalledWith('DOC-2');
	});

	it('hides referenced documents that are already linked or open', () => {
		render(
			<SessionArtifactsControl
				documents={LEGACY}
				epciDocuments={EPCI}
				linkedDocumentIds={['DOC-1']}
				openDocumentIds={['DOC-1', 'DOC-2']}
				messageBodies={['See DOC-1 and DOC-2.']}
				onOpenDocument={vi.fn()}
			/>,
		);

		fireEvent.click(screen.getByRole('button', { name: /Artifacts/i }));
		expect(screen.queryByText('Memo one')).toBeNull();
		expect(screen.queryByText('Memo two')).toBeNull();
	});
});

describe('findReferencedEpciDocumentIds', () => {
	it('matches known ids and ignores unknown text', () => {
		expect(findReferencedEpciDocumentIds(['See DOC-1, then DOC-9.'], ['DOC-1', 'DOC-2'])).toEqual(['DOC-1']);
		expect(findReferencedEpciDocumentIds(['Nothing here.'], ['DOC-1'])).toEqual([]);
		expect(findReferencedEpciDocumentIds([], ['DOC-1'])).toEqual([]);
	});

	it('does not match id prefixes', () => {
		expect(findReferencedEpciDocumentIds(['See DOC-10.'], ['DOC-1'])).toEqual([]);
	});
});