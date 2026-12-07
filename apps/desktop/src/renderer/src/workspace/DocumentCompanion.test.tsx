import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../test/canvasMock';
import { DocumentCompanion, nextActiveAfterClose } from './DocumentCompanion';
import { workspaceClient } from './workspaceClient';

function tabStrip() {
	return within(screen.getByTestId('companion-tabs'));
}

const LEGACY = [
	{ id: 'doc-a', title: 'Isolation plan', body: 'Confirm blinds.', updatedAtUnixMs: 1 },
	{ id: 'doc-b', title: 'Blind list', body: 'List the blinds.', updatedAtUnixMs: 2 },
];

function stubClient() {
	const fallback = LEGACY[0] as (typeof LEGACY)[number];
	return workspaceClient({
		getDocument: vi.fn(async (id: string) => LEGACY.find((doc) => doc.id === id) ?? fallback),
	});
}

function renderCompanion(overrides: object = {}) {
	const handlers = {
		onOpenDocumentIdsChange: vi.fn(),
		onActiveDocumentIdChange: vi.fn(),
		onOpenDocument: vi.fn(),
		onEpciDocumentCreated: vi.fn(),
		onActionError: vi.fn(),
	};
	render(
		<DocumentCompanion
			client={stubClient()}
			documents={LEGACY}
			epciDocuments={[]}
			openDocumentIds={['doc-a', 'doc-b']}
			activeDocumentId="doc-a"
			{...handlers}
			{...overrides}
		/>,
	);
	return handlers;
}

describe('DocumentCompanion tabs', () => {
	it('removes the closed tab and activates the next tab', () => {
		const handlers = renderCompanion();

		fireEvent.click(tabStrip().getByRole('button', { name: 'Close Isolation plan' }));

		expect(handlers.onOpenDocumentIdsChange).toHaveBeenCalledWith(['doc-b']);
		expect(handlers.onActiveDocumentIdChange).toHaveBeenCalledWith('doc-b');
	});

	it('keeps the active tab when closing an inactive tab', () => {
		const handlers = renderCompanion();

		fireEvent.click(tabStrip().getByRole('button', { name: 'Close Blind list' }));

		expect(handlers.onOpenDocumentIdsChange).toHaveBeenCalledWith(['doc-a']);
		expect(handlers.onActiveDocumentIdChange).toHaveBeenCalledWith('doc-a');
	});

	it('closes a tab on middle-click', () => {
		const handlers = renderCompanion();

		fireEvent(
			tabStrip().getByRole('button', { name: 'Blind list' }),
			new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }),
		);

		expect(handlers.onOpenDocumentIdsChange).toHaveBeenCalledWith(['doc-a']);
		expect(handlers.onActiveDocumentIdChange).toHaveBeenCalledWith('doc-a');
	});

	it('opens an unopened EPCI document from the files menu', async () => {
		const handlers = renderCompanion({
			epciDocuments: [
				{
					id: 'DOC-1',
					projectId: 'proj-alfa',
					typeId: 'memo',
					title: 'Memo one',
					revision: 'A',
					statusId: 'st-draft',
					ownerId: 'u-ola',
				},
			],
		});

		fireEvent.click(await screen.findByRole('button', { name: 'Add or open document' }));
		fireEvent.click(await screen.findByText('Memo one'));

		expect(handlers.onOpenDocument).toHaveBeenCalledWith('DOC-1');
	});

	it('renders the document canvas without loading legacy document bodies', async () => {
		const getDocument = vi.fn(async () => {
			throw new Error('not_found');
		});
		const onActionError = vi.fn();
		const { resetDocumentStoreCache } = await import('../editors/canvas/seed');
		resetDocumentStoreCache();
		renderCompanion({
			client: workspaceClient({ getDocument }),
			documents: [],
			epciDocuments: [
				{
					id: 'DOC-0042',
					projectId: 'proj-alfa',
					typeId: 'shutdown-isolation-procedure',
					title: 'Shutdown procedure',
					revision: 'A',
					statusId: 'st-draft',
					ownerId: 'u-ola',
				},
			],
			openDocumentIds: ['DOC-0042'],
			activeDocumentId: 'DOC-0042',
			onActionError,
		});

		expect(await screen.findByTestId('document-canvas')).toBeTruthy();
		expect(screen.getByText(/Design pressure for the isolated section is/i)).toBeTruthy();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(getDocument).not.toHaveBeenCalled();
		expect(onActionError).not.toHaveBeenCalled();
	});

	it('opens the new-document dialog from the files menu', async () => {
		renderCompanion();

		fireEvent.click(await screen.findByRole('button', { name: 'Add or open document' }));
		fireEvent.click(await screen.findByText('New document'));

		expect(await screen.findByPlaceholderText('Title')).toBeTruthy();
	});
});

describe('nextActiveAfterClose', () => {
	it('activates the next tab when the active tab closes', () => {
		expect(nextActiveAfterClose(['a', 'b', 'c'], 'b', 'b')).toBe('c');
	});

	it('activates the previous tab when the last active tab closes', () => {
		expect(nextActiveAfterClose(['a', 'b', 'c'], 'c', 'c')).toBe('b');
	});

	it('keeps the active tab when an inactive tab closes', () => {
		expect(nextActiveAfterClose(['a', 'b', 'c'], 'a', 'b')).toBe('a');
	});

	it('returns null when the last tab closes', () => {
		expect(nextActiveAfterClose(['a'], 'a', 'a')).toBeNull();
	});
});