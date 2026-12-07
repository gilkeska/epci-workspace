import type { AgentService, Handover } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { workspaceClient } from '../workspaceClient';
import { HandoverDialog } from './HandoverDialog';

const USERS = [
	{ id: 'u-ola', name: 'Ola Berg', roleId: 'role-em' },
	{ id: 'u-kari', name: 'Kari Næss', roleId: 'role-wp' },
];

const CONTEXT_PACK = {
	state: 'Draft',
	openQuestions: ['Spade or block and bleed?'],
	changedSinceLastIssue: ['Revised the isolation list'],
	sources: ['vendor datasheet'],
};

const SECTIONS = [
	{ id: 'purpose', title: 'Purpose' },
	{ id: 'open', title: 'Open items' },
];

const CREATED: Handover = {
	id: 'handover-1',
	projectId: 'proj-alfa',
	kind: 'continue',
	documentId: 'DOC-0042',
	fromId: 'u-ola',
	toId: 'u-kari',
	note: 'Please pick this up.',
	expectation: 'Continue the work',
	contextPack: CONTEXT_PACK,
	state: 'open',
	createdAt: '2026-05-01T09:00:00.000Z',
};

const DRAFTED_NOTE = 'The isolation plan is ready for your review.';

function draftAgentService(): AgentService {
	return {
		async *run(skill: string, input: Record<string, unknown>) {
			expect(skill).toBe('draft_handover_note');
			expect(input.docId).toBe('DOC-0042');
			yield { type: 'step', label: 'Reading the document state' } as const;
			yield {
				type: 'proposal',
				proposal: {
					id: 'prop-handover-note',
					createdBy: 'agent' as const,
					summary: 'Handover note for DOC-0042',
					changes: [
						{ op: 'update' as const, objectType: 'document', objectId: 'DOC-0042', patch: { note: DRAFTED_NOTE } },
					],
					state: 'pending' as const,
				},
			} as const;
		},
	};
}

function stubClient() {
	return workspaceClient({
		listEpciUsers: vi.fn(async () => USERS),
		buildEpciContextPack: vi.fn(async () => CONTEXT_PACK),
		createEpciHandover: vi.fn(async () => CREATED),
		getVocabularies: vi.fn(async () => ({
			statuses: [],
			disciplines: [],
			units: [],
			roles: [{ id: 'role-em', name: 'Engineering manager', rights: [] }],
			unmapped: [],
		})),
		getEpciDocument: vi.fn(async () => ({
			id: 'DOC-0042',
			projectId: 'proj-alfa',
			typeId: 'design-basis',
			title: 'Doc',
			revision: 'A',
			statusId: 'st-draft',
			ownerId: 'u-ola',
			markdown: '',
			lint: [],
			reviews: [],
			updatedAt: '',
			updatedBy: 'u-ola',
		})),
	});
}

function renderDialog(client: ReturnType<typeof stubClient>) {
	const onCreated = vi.fn();
	const onOpenChange = vi.fn();
	render(
		<HandoverDialog
			open
			client={client}
			documentId="DOC-0042"
			sections={SECTIONS}
			agentService={draftAgentService()}
			onCreated={onCreated}
			onOpenChange={onOpenChange}
		/>,
	);
	return { onCreated, onOpenChange };
}

async function selectOption(triggerName: string, optionName: string) {
	const trigger = screen.getByLabelText(triggerName);
	fireEvent.pointerDown(trigger);
	fireEvent.click(trigger);
	const option = await screen.findByRole('option', { name: optionName });
	fireEvent.pointerDown(option);
	fireEvent.pointerUp(option);
	fireEvent.click(option);
}

describe('HandoverDialog', () => {
	it('loads recipients and the read-only context pack, then submits a whole-document handover', async () => {
		const client = stubClient();
		const { onCreated, onOpenChange } = renderDialog(client);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
			expect(client.buildEpciContextPack).toHaveBeenCalledWith('DOC-0042');
		});
		expect(screen.getByText('What the recipient will see')).toBeTruthy();
		expect(screen.getByText('Continue context: state + what changed.')).toBeTruthy();
		// Plain-words Continue preview is collapsible — expand to read it.
		fireEvent.click(screen.getByText('Show'));
		expect(screen.getByText('State: Draft')).toBeTruthy();
		expect(screen.getByText('Changed: Revised the isolation list')).toBeTruthy();
		// Continue emphasizes state + changed-since, not open questions.
		expect(screen.queryByText(/Open question/)).toBeNull();

		const submit = screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);

		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Please pick this up.' } });
		await waitFor(() => {
			expect((screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement).disabled).toBe(false);
		});

		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalledWith({
				documentId: 'DOC-0042',
				kind: 'continue',
				toId: 'u-kari',
				note: 'Please pick this up.',
				expectation: 'Continue the work',
			});
		});
		expect(onCreated).toHaveBeenCalledWith(CREATED);
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it('pre-drafts the note through the agent service, clearly marked and editable', async () => {
		const client = stubClient();
		renderDialog(client);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
		});
		await waitFor(() => {
			expect((screen.getByLabelText('Note') as HTMLTextAreaElement).value).toBe(DRAFTED_NOTE);
		});
		expect(screen.getByText('Drafted by agent')).toBeTruthy();
		expect(screen.getByText(/check and edit before sending/)).toBeTruthy();
		expect(screen.getByText(/Reading the document state/)).toBeTruthy();
		// Editable.
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Edited.' } });
		expect((screen.getByLabelText('Note') as HTMLTextAreaElement).value).toBe('Edited.');
	});

	it('includes the checked sections when the scope is sections', async () => {
		const client = stubClient();
		renderDialog(client);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
		});
		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.click(screen.getByRole('button', { name: 'Change' }));
		fireEvent.click(screen.getByRole('radio', { name: 'Section' }));
		fireEvent.click(screen.getByText('Open items'));
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Scope note.' } });

		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalledWith(
				expect.objectContaining({ sectionIds: ['open'], note: 'Scope note.' }),
			);
		});
	});

	it('keeps the dialog open and shows the error when creation fails', async () => {
		const client = workspaceClient({
			listEpciUsers: vi.fn(async () => USERS),
			buildEpciContextPack: vi.fn(async () => CONTEXT_PACK),
			createEpciHandover: vi.fn(async () => {
				throw new Error('already handed over');
			}),
		});
		const onOpenChange = vi.fn();
		render(
			<HandoverDialog
				open
				client={client}
				documentId="DOC-0042"
				sections={SECTIONS}
				onCreated={vi.fn()}
				onOpenChange={onOpenChange}
			/>,
		);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
		});
		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Please pick this up.' } });
		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));

		expect((await screen.findByRole('alert')).textContent).toContain('already handed over');
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it('shows the suggested owner pill and selects kind via the segmented control', async () => {
		const client = stubClient();
		renderDialog(client);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
		});
		const pill = await screen.findByText('Suggested owner');
		expect(pill).toBeTruthy();
		fireEvent.click(screen.getByText('Ola Berg'));
		// Clicking the pill sets the recipient to the owner.
		await waitFor(() => {
			expect((screen.getByLabelText('Hand over to') as HTMLElement).textContent).toContain('Ola Berg');
		});
		// Kind segmented control.
		fireEvent.click(screen.getByRole('radio', { name: 'Review' }));
		await waitFor(() => {
			expect(screen.getByRole('radio', { name: 'Review' })).toBeTruthy();
		});
	});

	it('sends with Cmd+Enter', async () => {
		const client = stubClient();
		renderDialog(client);

		await waitFor(() => {
			expect(client.listEpciUsers).toHaveBeenCalledTimes(1);
		});
		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Send by keyboard.' } });
		await waitFor(() => {
			expect((screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement).disabled).toBe(false);
		});
		fireEvent.keyDown(window, { key: 'Enter', metaKey: true });
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalled();
		});
	});

	it('Other reveals a free-text kind field and sends the typed kind', async () => {
		const client = stubClient();
		renderDialog(client);
		await waitFor(() => expect(client.listEpciUsers).toHaveBeenCalledTimes(1));

		fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
		expect(screen.getByLabelText('Describe this handover')).toBeTruthy();
		fireEvent.change(screen.getByLabelText('Describe this handover'), {
			target: { value: 'Cross-check with contractor' },
		});
		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Please double-check.' } });
		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalledWith(
				expect.objectContaining({ kind: 'Cross-check with contractor' }),
			);
		});
	});

	it('Other with a blank free-text kind still sends as other (guide-don’t-gate)', async () => {
		const client = stubClient();
		renderDialog(client);
		await waitFor(() => expect(client.listEpciUsers).toHaveBeenCalledTimes(1));

		fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Hello.' } });
		await waitFor(() => {
			expect((screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement).disabled).toBe(false);
		});
		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalledWith(expect.objectContaining({ kind: 'other' }));
		});
	});

	it('tailors the recipient preview per kind and uses the note alone for Other', async () => {
		const client = stubClient();
		renderDialog(client);
		await waitFor(() => expect(client.listEpciUsers).toHaveBeenCalledTimes(1));

		// Review emphasizes open questions + policy depth.
		fireEvent.click(screen.getByRole('radio', { name: 'Review' }));
		expect(screen.getByText('Review pack: open questions + policy depth.')).toBeTruthy();
		fireEvent.click(screen.getByText('Show'));
		expect(screen.getByText('Open question: Spade or block and bleed?')).toBeTruthy();
		expect(screen.getByText('Policy / source depth: vendor datasheet')).toBeTruthy();
		fireEvent.click(screen.getByText('Hide'));

		// Input emphasizes scoped sections + what is missing.
		fireEvent.click(screen.getByRole('radio', { name: 'Input' }));
		expect(screen.getByText('Input pack: scoped sections + what is missing.')).toBeTruthy();
		fireEvent.click(screen.getByText('Show'));
		expect(screen.getByText('In scope: Whole document')).toBeTruthy();
		expect(screen.getByText('Still missing: Spade or block and bleed?')).toBeTruthy();
		fireEvent.click(screen.getByText('Hide'));

		// Other uses the note alone.
		fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
		expect(screen.getByText('Recipient will see your note only — no context pack is attached.')).toBeTruthy();
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: '' } });
		fireEvent.click(screen.getByText('Show'));
		expect(screen.getByText('(your note goes here)')).toBeTruthy();
	});

	it('defaults the scope chip to the current selection and widens inline to section/document', async () => {
		const client = stubClient();
		const onCreated = vi.fn();
		const onOpenChange = vi.fn();
		render(
			<HandoverDialog
				open
				client={client}
				documentId="DOC-0042"
				sections={SECTIONS}
				initialSelection={{ sectionIds: ['open'] }}
				agentService={draftAgentService()}
				onCreated={onCreated}
				onOpenChange={onOpenChange}
			/>,
		);
		await waitFor(() => expect(client.listEpciUsers).toHaveBeenCalledTimes(1));
		expect(screen.getByText(/Current selection · 1/)).toBeTruthy();

		fireEvent.click(screen.getByRole('button', { name: 'Change' }));
		expect(screen.getByText('Widen scope to')).toBeTruthy();
		fireEvent.click(screen.getByRole('radio', { name: 'Document' }));
		expect(screen.getAllByText('Document').length).toBeGreaterThan(0);

		await selectOption('Hand over to', 'Kari Næss');
		fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Wide scope note.' } });
		fireEvent.click(screen.getByRole('button', { name: 'Hand over' }));
		await waitFor(() => {
			expect(client.createEpciHandover).toHaveBeenCalledWith(expect.objectContaining({ note: 'Wide scope note.' }));
			const calls = (client.createEpciHandover as unknown as { mock: { calls: unknown[][] } }).mock.calls;
			const call = calls[0]?.[0] as Record<string, unknown>;
			expect(call.sectionIds).toBeUndefined();
		});
	});
});
