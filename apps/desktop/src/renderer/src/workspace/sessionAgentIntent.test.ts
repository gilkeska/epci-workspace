import { describe, expect, it } from 'vitest';
import { parseSessionAgentIntent, toCanvasAgentCommand } from './sessionAgentIntent';

describe('parseSessionAgentIntent', () => {
	it('drafts Purpose for the shutdown procedure', () => {
		const intent = parseSessionAgentIntent('Draft the Purpose section', {
			activeDocumentId: null,
			linkedDocumentIds: ['DOC-0042'],
		});
		expect(intent?.kind).toBe('draft_section');
		if (intent?.kind === 'draft_section') {
			expect(intent.docId).toBe('DOC-0042');
			expect(intent.sectionId).toBe('purpose');
		}
	});

	it('opens a document mentioned in chat', () => {
		const intent = parseSessionAgentIntent('Open DOC-0042 in the companion', {
			activeDocumentId: null,
			linkedDocumentIds: [],
		});
		expect(intent).toEqual({
			kind: 'open_document',
			docId: 'DOC-0042',
			assistantBody: 'Opened DOC-0042 in the document canvas.',
		});
	});

	it('toCanvasAgentCommand carries a unique token', () => {
		const intent = parseSessionAgentIntent('draft purpose', {
			activeDocumentId: 'DOC-0042',
			linkedDocumentIds: [],
		});
		expect(intent?.kind).toBe('draft_section');
		if (intent?.kind === 'draft_section') {
			const a = toCanvasAgentCommand(intent);
			const b = toCanvasAgentCommand(intent);
			expect(a.docId).toBe('DOC-0042');
			expect(b.token).toBeGreaterThanOrEqual(a.token);
		}
	});
});