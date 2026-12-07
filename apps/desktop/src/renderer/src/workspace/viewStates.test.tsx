import type {
	AgentService,
	EstimateComputation,
	EstimateVersion,
	NormLibrary,
	Proposal,
	Vocabularies,
	WorkspaceClient,
} from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../test/canvasMock';
import { CompanyWizardView } from './company/CompanyWizardView';
import { HandoverDialog } from './documents/HandoverDialog';
import { EstimateView } from './estimate/EstimateView';
import { type FindingsClient, NeedsAttentionView } from './findings/NeedsAttentionView';
import { type NewProjectClient, NewProjectDialog } from './project/NewProjectDialog';
import { workspaceClient } from './workspaceClient';

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

const EMPTY_VOCAB: Vocabularies = { statuses: [], disciplines: [], units: [], roles: [], unmapped: [] };
const EMPTY_LIBRARY: NormLibrary = { id: 'norm-v1', version: 1, effectiveFrom: '2026-01-01', activityTypes: [] };
const EMPTY_ESTIMATE: EstimateVersion = { id: 'est-v1', projectId: 'proj-alfa', mode: 'modification', lines: [] };
const EMPTY_COMPUTATION: EstimateComputation = {
	estimateId: 'est-v1',
	lines: [],
	totalHours: 0,
	perDiscipline: {},
	perBlock: {},
};

function estimateClient(overrides: Partial<WorkspaceClient> = {}): WorkspaceClient {
	return {
		getEstimate: async () => EMPTY_ESTIMATE,
		getVocabularies: async () => EMPTY_VOCAB,
		getNormLibrary: async () => EMPTY_LIBRARY,
		computeEstimate: async () => EMPTY_COMPUTATION,
		...overrides,
	} as unknown as WorkspaceClient;
}

describe('EstimateView loading/empty/error states', () => {
	it('shows the loading state while the request is pending', async () => {
		const gate = deferred<EstimateVersion>();
		const client = estimateClient({ getEstimate: () => gate.promise });
		render(<EstimateView client={client} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		expect(screen.getByText('Loading estimate…')).toBeTruthy();
		gate.resolve(EMPTY_ESTIMATE);
		await waitFor(() => expect(screen.getByText('Total 0.00 h')).toBeTruthy());
	});

	it('renders the empty state for an estimate with no lines', async () => {
		render(<EstimateView client={estimateClient()} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		await waitFor(() => expect(screen.getByText('Total 0.00 h')).toBeTruthy());
		expect(screen.queryByText('Loading estimate…')).toBeNull();
		expect(screen.queryByText('Estimate unavailable')).toBeNull();
	});

	it('renders the error state when loading fails', async () => {
		const client = estimateClient({
			getEstimate: async () => {
				throw new Error('estimate backend gone');
			},
		});
		render(<EstimateView client={client} agentService={null} estimateId="est-v1" projectId="proj-alfa" />);
		expect(await screen.findByText('Estimate unavailable')).toBeTruthy();
		expect(screen.getByText('estimate backend gone')).toBeTruthy();
	});
});

describe('NeedsAttentionView loading/empty/error states', () => {
	it('shows loading, then the empty state for no open findings', async () => {
		const gate = deferred<never[]>();
		const client: FindingsClient = {
			listFindings: () => gate.promise,
			getProposal: async () => {
				throw new Error('unused');
			},
			decideProposal: async () => {
				throw new Error('unused');
			},
			dismissFinding: async () => {
				throw new Error('unused');
			},
		};
		render(<NeedsAttentionView client={client} />);
		expect(screen.getByText('Loading findings…')).toBeTruthy();
		gate.resolve([]);
		await waitFor(() => expect(screen.getByText('No open findings.')).toBeTruthy());
		expect(screen.queryByText('Loading findings…')).toBeNull();
	});

	it('renders the error state when the findings request fails', async () => {
		const client: FindingsClient = {
			listFindings: async () => {
				throw new Error('findings backend gone');
			},
			getProposal: async () => {
				throw new Error('unused');
			},
			decideProposal: async () => {
				throw new Error('unused');
			},
			dismissFinding: async () => {
				throw new Error('unused');
			},
		};
		render(<NeedsAttentionView client={client} />);
		expect((await screen.findByRole('alert')).textContent).toContain('findings backend gone');
		expect(screen.queryByText('No open findings.')).toBeNull();
	});
});

const WIZARD_SESSION = {
	id: 'import-1',
	source: 'sample',
	state: 'imported',
	deltas: [
		{ id: 'delta-statuses', kind: 'vocabulary' as const, label: 'Statuses 7 -> 9', detail: 'd' },
		{ id: 'delta-norms', kind: 'norm-library' as const, label: 'Norm library v0 -> v1', detail: 'd' },
	],
	unmappedCount: 1,
	version: 0,
};

function wizardAgent(): AgentService {
	return {
		async *run() {
			yield { type: 'step', label: 'Reading the import workbook' };
			yield {
				type: 'proposal',
				proposal: {
					id: 'prop-1',
					createdBy: 'agent',
					summary: 'Mapped vocabularies',
					changes: [{ op: 'update', objectType: 'vocabulary', patch: {} }],
					state: 'pending',
				} satisfies Proposal,
			};
		},
	};
}

describe('CompanyWizardView loading/empty/error states', () => {
	it('shows the empty state before any workbook is imported', () => {
		const client = {
			importCompanyData: async () => WIZARD_SESSION,
			publishCompanyData: async () => {
				throw new Error('unused');
			},
			getVocabularies: async () => EMPTY_VOCAB,
			mapTerm: async () => EMPTY_VOCAB,
			listEpciUsers: async () => [],
		} as never;
		render(<CompanyWizardView client={client} agentService={wizardAgent()} />);
		expect(screen.getByText('No workbook imported yet.')).toBeTruthy();
		expect(screen.queryByText('No proposal yet.')).toBeNull();
	});

	it('shows the loading state while importing', async () => {
		const gate = deferred<typeof WIZARD_SESSION>();
		const client = {
			importCompanyData: () => gate.promise,
			publishCompanyData: async () => {
				throw new Error('unused');
			},
			getVocabularies: async () => EMPTY_VOCAB,
			mapTerm: async () => EMPTY_VOCAB,
			listEpciUsers: async () => [],
		} as never;
		render(<CompanyWizardView client={client} agentService={wizardAgent()} />);
		fireEvent.click(screen.getByRole('button', { name: /use sample workbook/i }));
		expect(screen.getByRole('button', { name: /importing…/i })).toBeTruthy();
		gate.resolve(WIZARD_SESSION);
		await waitFor(() => expect(screen.getByText('Statuses 7 -> 9')).toBeTruthy());
	});

	it('renders the error state when importing fails', async () => {
		const client = {
			importCompanyData: async () => {
				throw new Error('workbook unreadable');
			},
			publishCompanyData: async () => {
				throw new Error('unused');
			},
			getVocabularies: async () => EMPTY_VOCAB,
			mapTerm: async () => EMPTY_VOCAB,
			listEpciUsers: async () => [],
		} as never;
		render(<CompanyWizardView client={client} agentService={wizardAgent()} />);
		fireEvent.click(screen.getByRole('button', { name: /use sample workbook/i }));
		await waitFor(() => expect(screen.getByText('workbook unreadable')).toBeTruthy());
		expect(screen.getByText('No workbook imported yet.')).toBeTruthy();
	});

	it('shows the vocabularies loading state on the map step', async () => {
		const gate = deferred<Vocabularies>();
		const client = {
			importCompanyData: async () => WIZARD_SESSION,
			publishCompanyData: async () => {
				throw new Error('unused');
			},
			getVocabularies: () => gate.promise,
			mapTerm: async () => EMPTY_VOCAB,
			listEpciUsers: async () => [],
		} as never;
		render(<CompanyWizardView client={client} agentService={wizardAgent()} />);
		fireEvent.click(screen.getByRole('button', { name: /use sample workbook/i }));
		await waitFor(() => expect(screen.getByText('Statuses 7 -> 9')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
		fireEvent.click(screen.getByRole('button', { name: /run agent proposal/i }));
		await waitFor(() => expect(screen.getByText('Reading the import workbook')).toBeTruthy());
		fireEvent.click(screen.getByRole('button', { name: /review vocabulary/i }));
		fireEvent.click(screen.getByRole('button', { name: /review norm library/i }));
		fireEvent.click(screen.getByRole('button', { name: /review workflows/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
		fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
		expect(await screen.findByText('Loading unmapped terms…')).toBeTruthy();
		gate.resolve({ ...EMPTY_VOCAB, unmapped: [] });
		await waitFor(() => expect(screen.getByText('No unmapped terms.')).toBeTruthy());
	});
});

describe('NewProjectDialog loading/empty/error states', () => {
	function renderDialog(client: NewProjectClient) {
		render(<NewProjectDialog open client={client} onOpenChange={() => undefined} onCreated={() => undefined} />);
	}

	it('shows the loading state while templates load', async () => {
		const gate = deferred<never[]>();
		const client = {
			listEpciWorkflowTemplates: () => gate.promise,
			getEpciWorkflowTemplate: async () => {
				throw new Error('unused');
			},
			previewTemplate: async () => {
				throw new Error('unused');
			},
			createProjectFromTemplate: async () => {
				throw new Error('unused');
			},
		} as unknown as NewProjectClient;
		renderDialog(client);
		expect(await screen.findByText('Loading templates')).toBeTruthy();
		gate.resolve([]);
		await waitFor(() => expect(screen.getByText(/No project templates/)).toBeTruthy());
	});

	it('renders the empty state when no project templates are published', async () => {
		const client = {
			listEpciWorkflowTemplates: async () => [
				{ id: 'wf-activity', title: 'Activity workflow', objectType: 'activity' },
			],
			getEpciWorkflowTemplate: async () => {
				throw new Error('unused');
			},
			previewTemplate: async () => {
				throw new Error('unused');
			},
			createProjectFromTemplate: async () => {
				throw new Error('unused');
			},
		} as unknown as NewProjectClient;
		renderDialog(client);
		expect(await screen.findByText(/No project templates/)).toBeTruthy();
	});

	it('renders the error state when templates fail to load', async () => {
		const client = {
			listEpciWorkflowTemplates: async () => {
				throw new Error('template backend gone');
			},
			getEpciWorkflowTemplate: async () => {
				throw new Error('unused');
			},
			previewTemplate: async () => {
				throw new Error('unused');
			},
			createProjectFromTemplate: async () => {
				throw new Error('unused');
			},
		} as unknown as NewProjectClient;
		renderDialog(client);
		expect(await screen.findByText('Could not load templates')).toBeTruthy();
		expect(screen.getByText('template backend gone')).toBeTruthy();
	});
});

describe('HandoverDialog loading/empty/error states', () => {
	it('disables submission while recipients load, then renders an empty context pack', async () => {
		const gate = deferred<never[]>();
		const client = workspaceClient({
			listEpciUsers: () => gate.promise,
			buildEpciContextPack: vi.fn(async () => ({
				state: '',
				openQuestions: [],
				changedSinceLastIssue: [],
				sources: [],
			})),
			createEpciHandover: vi.fn(async () => {
				throw new Error('unused');
			}),
		});
		render(
			<HandoverDialog
				open
				client={client}
				documentId="DOC-0042"
				sections={[]}
				onCreated={() => undefined}
				onOpenChange={() => undefined}
			/>,
		);
		expect((screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement).disabled).toBe(true);
		gate.resolve([]);
		await waitFor(() => expect(screen.getByText('Continue context: state + what changed.')).toBeTruthy());
		fireEvent.click(screen.getByText('Show'));
		expect(screen.getByText('State: —')).toBeTruthy();
		expect((screen.getByRole('button', { name: 'Hand over' }) as HTMLButtonElement).disabled).toBe(true);
	});

	it('renders the error state when recipients fail to load', async () => {
		const client = workspaceClient({
			listEpciUsers: vi.fn(async () => {
				throw new Error('users backend gone');
			}),
			buildEpciContextPack: vi.fn(async () => ({
				state: '',
				openQuestions: [],
				changedSinceLastIssue: [],
				sources: [],
			})),
			createEpciHandover: vi.fn(async () => {
				throw new Error('unused');
			}),
		});
		render(
			<HandoverDialog
				open
				client={client}
				documentId="DOC-0042"
				sections={[]}
				onCreated={() => undefined}
				onOpenChange={() => undefined}
			/>,
		);
		expect((await screen.findByRole('alert')).textContent).toContain('users backend gone');
	});

	it('shows the no-sections empty state for a sections scope with no sections', async () => {
		const client = workspaceClient({
			listEpciUsers: vi.fn(async () => [{ id: 'u-tor', name: 'Tor Vik', roleId: 'role-pre' }]),
			buildEpciContextPack: vi.fn(async () => ({
				state: 'Draft',
				openQuestions: [],
				changedSinceLastIssue: [],
				sources: [],
			})),
			createEpciHandover: vi.fn(async () => {
				throw new Error('unused');
			}),
		});
		render(
			<HandoverDialog
				open
				client={client}
				documentId="DOC-0042"
				sections={[]}
				onCreated={() => undefined}
				onOpenChange={() => undefined}
			/>,
		);
		await waitFor(() => expect(client.listEpciUsers).toHaveBeenCalled());
		fireEvent.click(screen.getByRole('button', { name: 'Change' }));
		fireEvent.click(screen.getByRole('radio', { name: 'Section' }));
		expect(screen.getByText(/This document has no sections to select/)).toBeTruthy();
	});
});
