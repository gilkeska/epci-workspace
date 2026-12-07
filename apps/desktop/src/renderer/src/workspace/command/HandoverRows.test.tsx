import type { Anchor, Handover } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { workspaceClient } from '../workspaceClient';
import { HandoverRows } from './HandoverRows';

function handover(overrides: Partial<Handover> = {}): Handover {
	return {
		id: 'h-1',
		projectId: 'proj-alfa',
		kind: 'continue',
		documentId: 'DOC-0042',
		fromId: 'u-kari',
		toId: 'u-ola',
		note: 'Checked the line labels',
		expectation: 'Continue',
		contextPack: { state: '', openQuestions: [], changedSinceLastIssue: [], sources: [] },
		state: 'open',
		createdAt: '2026-01-01T00:00:00Z',
		...overrides,
	};
}

describe('HandoverRows', () => {
	it('shows handovers soonest due first with note preview and anchor', async () => {
		const onOpenDocument = vi.fn();
		const client = workspaceClient({
			getEpciSession: vi.fn(async () => ({ id: 'u-ola', name: 'Ola Berg', roleId: 'role-em' })),
			listEpciHandovers: vi.fn(async () => [
				handover({ id: 'late', documentId: 'DOC-0042', dueAt: '2026-12-01', sectionIds: ['sec-late'] }),
				handover({
					id: 'soon',
					documentId: 'DOC-0042',
					dueAt: '2026-02-01',
					note: 'Please check blinds',
					rowIds: ['r-7'],
				}),
				handover({ id: 'other-user', toId: 'u-kari', dueAt: '2026-01-01' }),
			]),
			listEpciDocuments: vi.fn(async () => [
				{
					id: 'DOC-0042',
					projectId: 'proj-alfa',
					typeId: 'design-basis',
					title: 'Blind list',
					revision: 'A',
					statusId: 'st-draft',
					ownerId: 'u-ola',
				},
			]),
		});
		render(<HandoverRows client={client} onOpenDocument={onOpenDocument} />);

		const headings = await screen.findAllByRole('button', { name: /Open Blind list/i });
		expect(headings).toHaveLength(2);
		expect(screen.getByText('Please check blinds')).not.toBeNull();

		fireEvent.click(headings[0]!);
		expect(onOpenDocument).toHaveBeenCalledWith('DOC-0042', { blockId: 'r-7' } satisfies Anchor);

		fireEvent.click(headings[1]!);
		expect(onOpenDocument).toHaveBeenCalledWith('DOC-0042', { blockId: 'sec-late' });
	});

	it('renders nothing when there is nothing handed to you', async () => {
		const client = workspaceClient({
			getEpciSession: vi.fn(async () => ({ id: 'u-ola', name: 'Ola Berg', roleId: 'role-em' })),
			listEpciHandovers: vi.fn(async () => []),
		});
		const { container } = render(<HandoverRows client={client} onOpenDocument={vi.fn()} />);
		expect(container.textContent).toBe('');
	});
});
