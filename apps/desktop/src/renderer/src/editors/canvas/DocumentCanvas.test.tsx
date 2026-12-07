import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, beforeEach } from 'vitest';
import '../../test/canvasMock';
import { DocumentCanvas } from './DocumentCanvas';
import { resetDocumentStoreCache } from './seed';

describe('DocumentCanvas procedure seed', () => {
	beforeEach(() => {
		resetDocumentStoreCache();
	});

	it('renders procedure title and scope copy from DOC-0042 seed', async () => {
		render(
			<DocumentCanvas
				documentId="DOC-0042"
				title="Shutdown and isolation procedure, module M2"
			/>,
		);

		expect(await screen.findByTestId('document-canvas')).toBeTruthy();
		expect(screen.getByTestId('doc-title').textContent).toContain(
			'Shutdown and isolation procedure, module M2',
		);
		expect(screen.getByTestId('section-scope').textContent).toBe('Scope');
		const page = screen.getByTestId('document-canvas');
		expect(page.textContent).toMatch(/Design pressure for the isolated section is/i);
		expect(page.textContent).toMatch(/module M2 topside/i);
		expect(screen.getByTestId('suggestion-bar')).toBeTruthy();
	});

	it('assigns a person from an empty verifier cell', async () => {
		render(
			<DocumentCanvas
				documentId="DOC-0042"
				title="Shutdown and isolation procedure, module M2"
			/>,
		);

		const assign = (await screen.findAllByRole('button', { name: 'Assign' }))[0];
		if (!assign) throw new Error('Assign control missing');
		fireEvent.click(assign);
		const kari = await screen.findByRole('menuitem', { name: 'Kari' });
		kari.dispatchEvent(new MouseEvent('click', { bubbles: true }));

		expect(await screen.findByRole('button', { name: 'Assigned to Kari' })).toBeTruthy();
	});
});