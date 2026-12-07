import type {
	AgentService,
	CompanyData,
	CompanyImportSession,
	User,
	Vocabularies,
	WorkspaceClient,
} from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CompanyWizardView } from './CompanyWizardView';

type WizardClient = Pick<WorkspaceClient, 'getVocabularies' | 'listEpciUsers' | 'mapTerm'> & {
	importCompanyData: NonNullable<WorkspaceClient['importCompanyData']>;
	publishCompanyData: NonNullable<WorkspaceClient['publishCompanyData']>;
	parkTerm?: (id: string, parked: boolean) => Promise<Vocabularies>;
};

const USERS: User[] = [
	{ id: 'u-ola', name: 'Ola', roleId: 'role-approver' },
	{ id: 'u-kari', name: 'Kari', roleId: 'role-engineer' },
];

const TERMS: Vocabularies['unmapped'] = [
	{
		id: 'term-1',
		term: 'Pr. Calculation report',
		family: 'unit' as const,
		suggestion: { kind: 'per_deliverable', confidence: 0.9 },
	},
	{ id: 'term-2', term: 'KZ code', family: 'status' as const, suggestion: { kind: 'draft', confidence: 0.7 } },
];

const SESSION: CompanyImportSession = {
	id: 'import-1',
	source: 'sample',
	state: 'imported',
	deltas: [
		{
			id: 'delta-statuses',
			kind: 'vocabulary',
			label: 'Statuses 7 -> 9',
			detail: 'Staged v0 statuses are replaced by the v1 set.',
		},
		{
			id: 'delta-disciplines',
			kind: 'vocabulary',
			label: 'Disciplines 12 -> 13',
			detail: 'Duplicate KZ code is resolved: Completion becomes KY.',
		},
		{
			id: 'delta-norms',
			kind: 'norm-library',
			label: 'Norm library v0 -> v1',
			detail: 'Staged v0 norm library is replaced.',
		},
	],
	unmappedCount: TERMS.length,
	version: 0,
	parkedIds: [],
};

function fakeClient() {
	let unmapped = [...TERMS];
	const vocab = (): Vocabularies => ({
		statuses: [],
		disciplines: [],
		units: [],
		roles: [],
		unmapped,
	});
	const client: WizardClient = {
		async importCompanyData() {
			return SESSION;
		},
		async publishCompanyData(note: string): Promise<CompanyData> {
			// Mirrors the server's relaxed publish: parked terms publish with a
			// note, only unparked unmapped terms block.
			const blocking = unmapped.filter((item) => !item.parked);
			if (blocking.length > 0) {
				throw new Error(`${blocking.length} unmapped terms remain; map them, or park them and publish again`);
			}
			const parked = unmapped.filter((item) => item.parked);
			const publishNote =
				parked.length > 0
					? `${note} (published with ${parked.length} parked unmapped term(s): ${parked.map((item) => item.id).join(', ')}; map or park the rest later)`
					: note;
			return {
				version: 1,
				note: publishNote,
				approvedBy: 'u-ola',
				at: '2026-12-05T12:00:00.000Z',
				changelog: [
					{ id: 'changelog-1', version: 1, note: publishNote, approvedBy: 'u-ola', at: '2026-12-05T12:00:00.000Z' },
				],
			};
		},
		async getVocabularies() {
			return vocab();
		},
		async parkTerm(id: string, parked: boolean) {
			let found = false;
			unmapped = unmapped.map((item) => {
				if (item.id === id) {
					found = true;
					return { ...item, parked };
				}
				return item;
			});
			expect(found).toBe(true);
			return vocab();
		},
		async mapTerm(id: string, kind: string) {
			const term = unmapped.find((item) => item.id === id);
			expect(term).toBeDefined();
			expect(kind).toBe(term?.suggestion?.kind);
			unmapped = unmapped.filter((item) => item.id !== id);
			return vocab();
		},
		async listEpciUsers() {
			return USERS;
		},
	};
	return client;
}

function fakeAgent(): AgentService {
	return {
		async *run() {
			yield { type: 'step', label: 'Reading the import workbook' };
			yield { type: 'step', label: 'Mapping terms to kinds' };
			yield { type: 'step', label: 'Cleaning the norm library' };
			yield {
				type: 'proposal',
				proposal: {
					id: 'prop-company-data',
					createdBy: 'agent',
					summary: 'Mapped vocabularies, cleaned norm library and two workflows',
					changes: [
						{
							op: 'update',
							objectType: 'vocabulary',
							patch: { term: 'Pr. Calculation report', kind: 'per_deliverable' },
						},
						{ op: 'update', objectType: 'norm-library', patch: { action: 'dedupe', count: 3 } },
						{ op: 'create', objectType: 'workflow', patch: { name: 'Offshore topside modification (brownfield)' } },
					],
					state: 'pending',
				},
			};
		},
	};
}

describe('company wizard', () => {
	it('never blocks on unmapped terms; Decide later parks and the count updates', async () => {
		render(<CompanyWizardView client={fakeClient()} agentService={fakeAgent()} />);

		fireEvent.click(screen.getByRole('button', { name: /use sample workbook/i }));
		await waitFor(() => expect(screen.getByText('Statuses 7 -> 9')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		fireEvent.click(screen.getByRole('button', { name: /run agent proposal/i }));
		await waitFor(() => expect(screen.getByText('Reading the import workbook')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /review vocabulary/i }));
		fireEvent.click(screen.getByRole('button', { name: /review norm library/i }));
		fireEvent.click(screen.getByRole('button', { name: /review workflows/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		await waitFor(() => expect(screen.getByText(/Pr\. Calculation report/)).toBeTruthy());
		expect(screen.getByRole('button', { name: /accept per_deliverable/i })).toBeTruthy();
		// The header shows the remaining count and Continue stays enabled.
		expect(screen.getByText('2 left to map or park')).toBeTruthy();
		expect((screen.getByRole('button', { name: /^continue$/i }) as HTMLButtonElement).disabled).toBe(false);
		expect(screen.getAllByRole('button', { name: /decide later/i })).toHaveLength(2);

		// Park the first term: it stays listed under Needs attention and the
		// remaining count drops.
		const firstDecideLater = screen.getAllByRole('button', { name: /decide later/i })[0];
		if (!firstDecideLater) throw new Error('expected a Decide later button');
		fireEvent.click(firstDecideLater);
		await waitFor(() => expect(screen.getByText('1 left to map or park')).toBeTruthy());
		await waitFor(() => expect(screen.getByText('Parked · Needs attention')).toBeTruthy());
		expect(screen.getAllByRole('button', { name: /decide later/i })).toHaveLength(1);
		expect(screen.getByRole('button', { name: /decide now/i })).toBeTruthy();

		// Park the second term too: zero unparked remain, publish opens up.
		const secondDecideLater = screen.getAllByRole('button', { name: /decide later/i })[0];
		if (!secondDecideLater) throw new Error('expected a Decide later button');
		fireEvent.click(secondDecideLater);
		await waitFor(() => expect(screen.getByText('All terms mapped or parked — you can publish.')).toBeTruthy());
		expect(screen.queryByText('No unmapped terms.')).toBeNull();
		expect(screen.getAllByText('Parked · Needs attention')).toHaveLength(2);
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		const approver = screen.getByLabelText('Approver') as HTMLSelectElement;
		await waitFor(() => expect(approver.options.length).toBeGreaterThan(1));
		fireEvent.change(approver, { target: { value: 'u-ola' } });
		fireEvent.click(screen.getByRole('button', { name: /approve vocabulary/i }));
		fireEvent.click(screen.getByRole('button', { name: /approve norm library/i }));
		fireEvent.click(screen.getByRole('button', { name: /approve workflows/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		await waitFor(() => expect(screen.getByText('Dry-run comparison')).toBeTruthy());
		const acceptButtons = screen.getAllByRole('button', { name: /accept change/i });
		expect(acceptButtons).toHaveLength(2);
		const first = acceptButtons[0];
		const second = acceptButtons[1];
		if (!first || !second) throw new Error('expected two dry-run accept buttons');
		fireEvent.click(first);
		fireEvent.click(second);

		fireEvent.change(screen.getByLabelText('Publish note'), { target: { value: 'Parked publish' } });
		fireEvent.click(screen.getByRole('button', { name: /^publish$/i }));

		await waitFor(() => expect(screen.getByText('Version 1')).toBeTruthy());
		expect(screen.getByText(/Parked publish/)).toBeTruthy();
		expect(screen.getByText(/parked unmapped term\(s\)/)).toBeTruthy();
	});

	it('publishes version 1 after mapping, approval and the dry run', async () => {
		render(<CompanyWizardView client={fakeClient()} agentService={fakeAgent()} />);

		fireEvent.click(screen.getByRole('button', { name: /use sample workbook/i }));
		await waitFor(() => expect(screen.getByText('Statuses 7 -> 9')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		fireEvent.click(screen.getByRole('button', { name: /run agent proposal/i }));
		await waitFor(() => expect(screen.getByText('Mapping terms to kinds')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /review vocabulary/i }));
		fireEvent.click(screen.getByRole('button', { name: /review norm library/i }));
		fireEvent.click(screen.getByRole('button', { name: /review workflows/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		await waitFor(() => expect(screen.getByText(/KZ code/)).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /accept per_deliverable/i }));
		fireEvent.click(screen.getByRole('button', { name: /accept draft/i }));
		await waitFor(() => expect(screen.getByText('No unmapped terms.')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		const approver = screen.getByLabelText('Approver') as HTMLSelectElement;
		await waitFor(() => expect(approver.options.length).toBeGreaterThan(1));
		fireEvent.change(approver, { target: { value: 'u-ola' } });
		fireEvent.click(screen.getByRole('button', { name: /approve vocabulary/i }));
		fireEvent.click(screen.getByRole('button', { name: /approve norm library/i }));
		fireEvent.click(screen.getByRole('button', { name: /approve workflows/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

		await waitFor(() => expect(screen.getByText('Statuses 7 -> 9')).toBeTruthy());
		expect(screen.getByText('Dry-run comparison')).toBeTruthy();
		expect(screen.queryByText('Publish')).toBeTruthy();
		const acceptButtons = screen.getAllByRole('button', { name: /accept change/i });
		expect(acceptButtons).toHaveLength(2);
		const first = acceptButtons[0];
		const second = acceptButtons[1];
		if (!first || !second) throw new Error('expected two dry-run accept buttons');
		fireEvent.click(first);
		fireEvent.click(second);

		fireEvent.change(screen.getByLabelText('Publish note'), { target: { value: 'Onboarding v1' } });
		fireEvent.click(screen.getByRole('button', { name: /^publish$/i }));

		await waitFor(() => expect(screen.getByText('Version 1')).toBeTruthy());
		expect(screen.getByText(/Onboarding v1/)).toBeTruthy();
	});
});
