import type { Finding, Proposal } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type FindingsClient, NeedsAttentionView } from './NeedsAttentionView';

const SEED_FINDINGS: Finding[] = [
	{
		id: 'finding-1',
		projectId: 'proj-alfa',
		monitorId: 'late-hold-point',
		title: 'Hold point c10 sits after the installation steps it gates.',
		evidence: ['Hold point c10 sits after the installation steps it gates.'],
		objectRefs: ['DOC-0051'],
		state: 'open',
		proposalId: 'prop-finding-1',
	},
	{
		id: 'finding-2',
		projectId: 'proj-alfa',
		monitorId: 'orphan-tag',
		title: 'Tag 20-I-301 has no :::ref block — it is invisible to the tag registry.',
		evidence: ['Tag 20-I-301 has no :::ref block — it is invisible to the tag registry.'],
		objectRefs: ['DOC-0042'],
		state: 'open',
		proposalId: 'prop-finding-2',
	},
	{
		id: 'finding-3',
		projectId: 'proj-alfa',
		monitorId: 'unmapped-term',
		title: 'Unmapped term "Pr. Calculation report" has no mapped unit yet.',
		evidence: ['Unmapped term "Pr. Calculation report" has no mapped unit yet.'],
		objectRefs: ['company-v0'],
		state: 'open',
		proposalId: 'prop-finding-3',
	},
];

const SEED_PROPOSALS: Proposal[] = [
	{
		id: 'prop-finding-1',
		createdBy: 'agent',
		summary: 'Move hold point c10 before spool SP-201 torque',
		findingId: 'finding-1',
		changes: [
			{
				op: 'create',
				objectType: 'task',
				patch: { title: 'Move hold point c10 before spool SP-201 torque', discipline: 'Process' },
			},
		],
		state: 'pending',
	},
	{
		id: 'prop-finding-2',
		createdBy: 'agent',
		summary: 'Create a datasheet placeholder for orphan tag 20-I-301',
		findingId: 'finding-2',
		changes: [{ op: 'create', objectType: 'deliverable', patch: { kind: 'datasheet', title: 'Datasheet 20-I-301' } }],
		state: 'pending',
	},
	{
		id: 'prop-finding-3',
		createdBy: 'agent',
		summary: 'Map "Pr. Calculation report" to a unit',
		findingId: 'finding-3',
		changes: [
			{
				op: 'create',
				objectType: 'task',
				patch: { title: 'Map "Pr. Calculation report" to a unit', discipline: 'Process' },
			},
		],
		state: 'pending',
	},
];

/** Local fake client: mirrors the dataService contract, no server, no workspaceClient.ts. */
function fakeClient(): FindingsClient {
	let findings = SEED_FINDINGS.map((finding) => ({ ...finding }));
	const proposals = SEED_PROPOSALS.map((proposal) => ({
		...proposal,
		changes: proposal.changes.map((change) => ({ ...change, patch: { ...change.patch } })),
	}));
	const deliverables: { title: string; kind: string; status: string }[] = [];
	return {
		listFindings: async () => findings.map((finding) => ({ ...finding })),
		getProposal: async (id: string) => {
			const found = proposals.find((proposal) => proposal.id === id);
			if (!found) throw new Error('missing proposal');
			return { ...found, changes: found.changes.map((change) => ({ ...change, patch: { ...change.patch } })) };
		},
		decideProposal: async (id: string, decision: 'accept' | 'reject') => {
			const proposal = proposals.find((item) => item.id === id);
			if (!proposal) throw new Error('missing proposal');
			if (proposal.state !== 'pending') throw new Error('proposal is not pending');
			proposal.state = decision === 'accept' ? 'accepted' : 'rejected';
			let finding: Finding | undefined;
			if (decision === 'accept') {
				for (const change of proposal.changes) {
					if (change.objectType === 'deliverable') {
						deliverables.push({
							title: String(change.patch.title ?? proposal.summary),
							kind: String(change.patch.kind ?? 'other'),
							status: 'placeholder',
						});
					}
				}
				if (proposal.findingId) {
					findings = findings.map((item) => (item.id === proposal.findingId ? { ...item, state: 'resolved' } : item));
					finding = findings.find((item) => item.id === proposal.findingId);
				}
			}
			const result: { proposal: Proposal; finding?: Finding } = {
				proposal: {
					...proposal,
					changes: proposal.changes.map((change) => ({ ...change, patch: { ...change.patch } })),
				},
			};
			if (finding) result.finding = finding;
			return result;
		},
		dismissFinding: async (id: string, reason: string) => {
			if (!reason.trim()) throw new Error('dismiss reason is required');
			const found = findings.find((item) => item.id === id);
			if (!found) throw new Error('missing finding');
			if (found.state !== 'open') throw new Error('finding is not open');
			findings = findings.map((item) => (item.id === id ? { ...item, state: 'dismissed' } : item));
			return findings.find((item) => item.id === id) as Finding;
		},
	};
}

async function openFinding(id: string) {
	fireEvent.click(await screen.findByRole('button', { name: `Open finding ${id}` }));
	await screen.findByText('Suggested action');
}

describe('NeedsAttentionView', () => {
	it('lists open findings with monitor, objects, evidence and state', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		expect(await screen.findByRole('button', { name: 'Open finding finding-1' })).toBeTruthy();
		expect(screen.getByText('Tag 20-I-301 has no :::ref block — it is invisible to the tag registry.')).toBeTruthy();
		expect(screen.getByText('orphan-tag')).toBeTruthy();
		expect(screen.getByText('DOC-0042')).toBeTruthy();
		expect(screen.getAllByText('1 item')).toHaveLength(3);
		expect(screen.getByText('Title')).toBeTruthy();
		expect(screen.getByText('Monitor')).toBeTruthy();
		expect(screen.getByText('Objects')).toBeTruthy();
		expect(screen.getByText('Evidence')).toBeTruthy();
		expect(screen.getByText('State')).toBeTruthy();
	});

	it('accepting finding 2 shows the created deliverable placeholder and the row leaves the open list', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		await openFinding('finding-2');
		expect(screen.getByText('Create a datasheet placeholder for orphan tag 20-I-301')).toBeTruthy();

		fireEvent.click(screen.getByRole('button', { name: 'Accept' }));

		await waitFor(() => {
			expect(screen.getByRole('status').textContent).toContain('Datasheet 20-I-301');
			expect(screen.getByRole('status').textContent).toContain('placeholder');
		});
		fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
		await waitFor(() => {
			expect(screen.queryByRole('button', { name: 'Open finding finding-2' })).toBeNull();
		});
		expect(screen.getByRole('button', { name: 'Open finding finding-1' })).toBeTruthy();
	});

	it('rejecting keeps the finding open', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		await openFinding('finding-1');

		fireEvent.click(screen.getByRole('button', { name: 'Reject' }));

		await waitFor(() => {
			expect(screen.getByRole('status').textContent).toContain('rejected');
		});
		fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
		expect(await screen.findByRole('button', { name: 'Open finding finding-1' })).toBeTruthy();
	});

	it('renders each objectRef as a chip and pluralises the evidence count', async () => {
		const multiRef: Finding = {
			id: 'finding-multi',
			projectId: 'proj-alfa',
			monitorId: 'late-hold-point',
			title: 'Multi-ref finding.',
			evidence: ['First source line.', 'Second source line.'],
			objectRefs: ['DOC-0001', 'DOC-0002'],
			state: 'open',
		};
		const client = fakeClient();
		const wrapped: FindingsClient = {
			...client,
			listFindings: async () => [multiRef],
		};
		render(<NeedsAttentionView client={wrapped} />);
		expect(await screen.findByText('DOC-0001')).toBeTruthy();
		expect(screen.getByText('DOC-0002')).toBeTruthy();
		expect(screen.getByText('2 items')).toBeTruthy();
	});

	it('shows the monitor label when vocab labels are provided, otherwise the raw monitorId', async () => {
		const { rerender } = render(<NeedsAttentionView client={fakeClient()} />);
		expect(await screen.findByText('orphan-tag')).toBeTruthy();

		rerender(<NeedsAttentionView client={fakeClient()} monitorLabels={{ 'orphan-tag': 'Orphan tag monitor' }} />);
		expect(await screen.findByText('Orphan tag monitor')).toBeTruthy();
		expect(screen.queryByText('orphan-tag')).toBeNull();
	});

	it('opens the focused finding with E after moving with J/K', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		const section = await screen.findByRole('button', { name: 'Open finding finding-1' });
		const list = section.closest('section[aria-label="Needs attention"]');
		expect(list).not.toBeNull();

		fireEvent.keyDown(list as HTMLElement, { key: 'j' });
		fireEvent.keyDown(list as HTMLElement, { key: 'e' });
		await screen.findByText('Suggested action');
		expect(screen.getByText('Create a datasheet placeholder for orphan tag 20-I-301')).toBeTruthy();
		expect(
			screen.getAllByText('Tag 20-I-301 has no :::ref block — it is invisible to the tag registry.').length,
		).toBeGreaterThan(0);

		fireEvent.keyDown(list as HTMLElement, { key: 'k' });
		await screen.findByText('Move hold point c10 before spool SP-201 torque');
	});

	it('links evidence sources to their objectRefs in the drawer', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		await openFinding('finding-1');
		const link = screen.getByRole('link', { name: 'DOC-0051' });
		expect(link.getAttribute('href')).toBe('#DOC-0051');
		expect(screen.getAllByText('Hold point c10 sits after the installation steps it gates.').length).toBeGreaterThan(0);
	});

	it('dismiss requires a reason', async () => {
		render(<NeedsAttentionView client={fakeClient()} />);
		await openFinding('finding-3');

		const dismissButton = screen.getByRole('button', { name: 'Dismiss' });
		expect((dismissButton as HTMLButtonElement).disabled).toBe(true);

		fireEvent.change(screen.getByLabelText('Dismiss with reason'), {
			target: { value: 'Not applicable to this project' },
		});
		await waitFor(() => {
			expect((dismissButton as HTMLButtonElement).disabled).toBe(false);
		});

		fireEvent.click(dismissButton);

		await waitFor(() => {
			expect(screen.queryByRole('button', { name: 'Open finding finding-3' })).toBeNull();
		});
		expect(screen.getByRole('button', { name: 'Open finding finding-1' })).toBeTruthy();
	});
});
