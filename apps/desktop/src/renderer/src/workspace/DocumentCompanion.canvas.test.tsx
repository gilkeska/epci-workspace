import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../test/canvasMock';
import { DocumentCompanion } from './DocumentCompanion';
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

function renderCompanion() {
	const handlers = {
		onOpenDocumentIdsChange: vi.fn(),
		onActiveDocumentIdChange: vi.fn(),
		onOpenDocument: vi.fn(),
		onEpciDocumentCreated: vi.fn(),
		onActionError: vi.fn(),
	};
	const { rerender } = render(
		<DocumentCompanion
			client={stubClient()}
			documents={LEGACY}
			epciDocuments={[]}
			openDocumentIds={['doc-a', 'doc-b']}
			activeDocumentId="doc-a"
			{...handlers}
		/>,
	);
	return {
		...handlers,
		closeTab: (id: string) => {
			rerender(
				<DocumentCompanion
					client={stubClient()}
					documents={LEGACY}
					epciDocuments={[]}
					openDocumentIds={['doc-a', 'doc-b'].filter((item) => item !== id)}
					activeDocumentId={id === 'doc-a' ? 'doc-b' : 'doc-a'}
					{...handlers}
				/>,
			);
		},
	};
}

describe('DocumentCompanion canvas tabs', () => {
	it('reopens the last closed tab on Cmd+Shift+T', async () => {
		const handlers = renderCompanion();
		await screen.findByTestId('document-canvas');

		fireEvent.click(tabStrip().getByRole('button', { name: 'Close Blind list' }));
		expect(handlers.onOpenDocumentIdsChange).toHaveBeenCalledWith(['doc-a']);
		handlers.closeTab('doc-b');

		fireEvent.keyDown(window, { key: 't', metaKey: true, shiftKey: true });
		expect(handlers.onOpenDocument).toHaveBeenCalledWith('doc-b');
		expect(handlers.onActiveDocumentIdChange).toHaveBeenCalledWith('doc-b');
	});

	it('keeps tab labels as full-title tooltips on the tab button', () => {
		renderCompanion();
		expect(tabStrip().getByRole('button', { name: 'Blind list' }).getAttribute('title')).toBe('Blind list');
	});
});