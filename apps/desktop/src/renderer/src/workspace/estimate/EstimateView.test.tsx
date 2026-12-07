import type {
	AgentService,
	EstimateComputation,
	EstimateLine,
	EstimateVersion,
	NormLibrary,
	Proposal,
	Vocabularies,
	WorkspaceClient,
} from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EstimateView } from './EstimateView';

const LINES: EstimateLine[] = [
	{
		id: 'est-piping-1',
		projectId: 'proj-alfa',
		activityTypeId: 'act-piping-3d',
		disciplineId: 'disc-piping',
		unitId: 'unit-drawing',
		quantity: 2,
		normHours: 20,
		mode: 'modification',
	},
	{
		id: 'est-process-1',
		projectId: 'proj-alfa',
		activityTypeId: 'act-disc-process-mto',
		disciplineId: 'disc-process',
		unitId: 'unit-mto',
		quantity: 42,
		normHours: 12,
		mode: 'modification',
	},
	{
		id: 'est-percent-contingency',
		projectId: 'proj-alfa',
		activityTypeId: 'act-contingency',
		disciplineId: 'disc-process',
		unitId: 'unit-percent',
		normHours: 0,
		mode: 'modification',
	},
];

const VOCAB: Vocabularies = {
	statuses: [],
	disciplines: [
		{ id: 'disc-process', code: 'KP', name: 'Process' },
		{ id: 'disc-piping', code: 'KL', name: 'Piping' },
	],
	units: [
		{ id: 'unit-drawing', label: 'Pr. drawing', unitKind: 'per_deliverable' },
		{ id: 'unit-mto', label: 'Pr. MTO', unitKind: 'per_item' },
		{ id: 'unit-percent', label: 'Percent of', unitKind: 'percent_of' },
	],
	roles: [],
	unmapped: [],
};

const LIBRARY: NormLibrary = {
	id: 'norm-v1',
	version: 1,
	effectiveFrom: '2026-01-01',
	activityTypes: [
		{
			id: 'act-piping-3d',
			name: '3D modelling',
			disciplineId: 'disc-piping',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-drawing',
			normMod: 20,
		},
		{
			id: 'act-disc-process-mto',
			name: 'MTO',
			disciplineId: 'disc-process',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-mto',
			normNew: 20,
			normMod: 12,
		},
		{
			id: 'act-contingency',
			name: 'Contingency',
			disciplineId: 'disc-process',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-percent',
			percentOf: { basis: 'total_engineering_hours', percent: 10 },
		},
	],
};

function compute(lines: EstimateLine[]): EstimateComputation {
	const byId = new Map(LIBRARY.activityTypes.map((item) => [item.id, item]));
	let nonPercentTotal = 0;
	const hoursByLine = new Map<string, number>();
	const percent: EstimateLine[] = [];
	for (const line of lines) {
		const activity = byId.get(line.activityTypeId);
		if (activity?.percentOf) {
			percent.push(line);
			continue;
		}
		let hours: number;
		if (line.quantity === undefined && line.quantityMod === undefined) {
			hours = line.normHours;
		} else if (line.quantityMod !== undefined) {
			hours =
				(line.quantity ?? 0) * (activity?.normNew ?? activity?.normMod ?? line.normHours) +
				line.quantityMod * (activity?.normMod ?? activity?.normNew ?? line.normHours);
		} else {
			const norm =
				(line.mode === 'new' ? (activity?.normNew ?? activity?.normMod) : (activity?.normMod ?? activity?.normNew)) ??
				line.normHours;
			hours = (line.quantity ?? 0) * norm;
		}
		hoursByLine.set(line.id, hours);
		nonPercentTotal += hours;
	}
	for (const line of percent) {
		const basis = byId.get(line.activityTypeId)?.percentOf?.basis;
		hoursByLine.set(line.id, ((byId.get(line.activityTypeId)?.percentOf?.percent ?? 0) / 100) * nonPercentTotal);
		void basis;
	}
	const perDiscipline: Record<string, number> = {};
	const perBlock: Record<string, number> = {};
	let total = 0;
	for (const line of lines) {
		const hours = hoursByLine.get(line.id) ?? 0;
		total += hours;
		perDiscipline[line.disciplineId] = (perDiscipline[line.disciplineId] ?? 0) + hours;
		const block = byId.get(line.activityTypeId)?.block ?? 'engineering';
		perBlock[block] = (perBlock[block] ?? 0) + hours;
	}
	return {
		estimateId: 'est-v1',
		lines: lines.map((line) => ({ lineId: line.id, hours: hoursByLine.get(line.id) ?? 0 })),
		totalHours: total,
		perDiscipline,
		perBlock,
	};
}

function createFakeClient(initial: EstimateLine[]) {
	const lines = initial.map((line) => ({ ...line }));
	let frozen = false;
	let frozenVersion = 0;
	const estimate = (): EstimateVersion => ({
		id: 'est-v1',
		projectId: 'proj-alfa',
		mode: 'modification',
		lines: lines.map((line) => ({ ...line })),
		frozen,
		normLibraryVersion: frozenVersion,
	});
	const client = {
		getEstimate: vi.fn(async () => estimate()),
		getVocabularies: vi.fn(async () => VOCAB),
		getNormLibrary: vi.fn(async () => LIBRARY),
		computeEstimate: vi.fn(async () => compute(lines)),
		saveEstimateLine: vi.fn(async (_estimateId: string, line: EstimateLine) => {
			if (frozen) throw new Error('estimate is frozen');
			const existing = lines.findIndex((item) => item.id === line.id);
			const stored = { ...line };
			if (existing >= 0) lines[existing] = stored;
			else lines.push(stored);
			return stored;
		}),
		freezeEstimate: vi.fn(async () => {
			frozen = true;
			frozenVersion = 1;
			return estimate();
		}),
		createEpciDocument: vi.fn(async (projectId: string, _typeId: string, title: string) => ({
			id: 'DOC-0200',
			projectId,
			typeId: 'basis-of-estimate',
			title,
			revision: 'A',
			statusId: 'st-draft',
			ownerId: 'u-ola',
			markdown: '',
			lint: [],
			reviews: [],
			updatedAt: '',
			updatedBy: 'u-ola',
		})),
	} as unknown as WorkspaceClient;
	return { client, getLines: () => lines };
}

function fakeAgent(proposal: Proposal): AgentService {
	return {
		async *run() {
			yield { type: 'step' as const, label: 'Reading the estimate lines' };
			yield { type: 'proposal' as const, proposal };
		},
	};
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe('EstimateView', () => {
	it('recomputes hours and totals when a quantity changes', async () => {
		const { client } = createFakeClient(LINES);
		render(<EstimateView client={client} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		await waitFor(() => expect(screen.getByText('Total 598.40 h')).toBeTruthy());
		const input = await screen.findByLabelText('Quantity new for est-piping-1');
		fireEvent.change(input, { target: { value: '3' } });
		await waitFor(() => expect(client.saveEstimateLine).toHaveBeenCalled());
		await waitFor(() => expect(screen.getByText('Total 620.40 h')).toBeTruthy());
	});

	it('freezes the grid read-only with the norm library banner', async () => {
		const { client } = createFakeClient(LINES);
		render(<EstimateView client={client} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		await waitFor(() => expect(screen.getByText('Total 598.40 h')).toBeTruthy());
		fireEvent.click(screen.getByText('Freeze'));
		await waitFor(() => expect(screen.getByText(/Frozen on norm library v1/)).toBeTruthy());
		const input = await screen.findByLabelText('Quantity new for est-piping-1');
		expect((input as HTMLInputElement).disabled || input.getAttribute('aria-readonly') === 'true').toBe(true);
		const calls = (client.saveEstimateLine as unknown as { mock: { calls: unknown[] } }).mock.calls.length;
		fireEvent.change(input, { target: { value: '99' } });
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect((client.saveEstimateLine as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(calls);
	});

	it('renders percent rows after the grouped lines', async () => {
		const { client } = createFakeClient(LINES);
		render(<EstimateView client={client} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		await waitFor(() => expect(screen.getByText('Total 598.40 h')).toBeTruthy());
		const rows = document.querySelectorAll('[data-estimate-line]');
		expect(rows.length).toBe(3);
		expect((rows[rows.length - 1] as HTMLElement).dataset.estimateLine).toBe('est-percent-contingency');
		expect(screen.getByText('Percent allowances')).toBeTruthy();
	});

	it('accepts an agent-proposed quantity per row', async () => {
		const { client } = createFakeClient(LINES);
		const proposal: Proposal = {
			id: 'prop-estimate',
			createdBy: 'agent',
			summary: 'Quantities for est-v1',
			changes: [
				{
					op: 'update',
					objectType: 'estimate-line',
					objectId: 'est-piping-1',
					patch: { quantity: 5, source: 'Two surveyors offshore for 8 days' },
				},
			],
			state: 'pending',
		};
		render(
			<EstimateView client={client} agentService={fakeAgent(proposal)} estimateId="est-v1" projectId="proj-alfa" />,
		);
		await waitFor(() => expect(screen.getByText('Total 598.40 h')).toBeTruthy());
		fireEvent.click(screen.getByText('Ask agent — fill quantities'));
		await waitFor(() => expect(screen.getByText('Two surveyors offshore for 8 days')).toBeTruthy());
		fireEvent.click(screen.getByText('Accept'));
		await waitFor(() => expect(screen.getByText('Total 664.40 h')).toBeTruthy());
	});
});
