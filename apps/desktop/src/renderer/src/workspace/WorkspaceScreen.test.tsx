import type {
	ChatMessage,
	Document,
	GlobalScreen,
	Phase,
	Project,
	Thread,
	WorkItem,
	WorkModuleId,
	WorkModuleView,
	WorkScope,
	WorkspaceClient,
} from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@keska/canvas', () => ({
	Gantt: () => <div data-testid="plan-gantt" />,
	KCanvas: () => <div data-testid="workflow-canvas" />,
	chromeHeaderDynamicObjectNode: (node: { id: string }) => node,
}));

import { WorkspaceScreen } from './WorkspaceScreen';
import { workspaceClient } from './workspaceClient';

const globalScreens: GlobalScreen[] = [
	{ id: 'global-my-work', title: 'My Work' },
	{ id: 'global-master-plan', title: 'Master Plan' },
];

const projects: Project[] = [{ id: 'project-1', title: 'Refinery turnaround', frameAgreementId: 'frame-refining' }];

const phases: Phase[] = [{ id: 'phase-planning', projectId: 'project-1', title: 'Planning', sortOrder: 1 }];

const threads: Thread[] = [
	{
		id: 't1',
		title: 'Isolation checklist',
		updatedAtUnixMs: 2,
		documentIds: ['d1'],
		parentKind: 'phase',
		parentId: 'phase-planning',
		archivedAtUnixMs: 0,
	},
	{
		id: 't2',
		title: 'TA kickoff notes',
		updatedAtUnixMs: 1,
		documentIds: [],
		parentKind: 'project',
		parentId: 'project-1',
		archivedAtUnixMs: 0,
	},
];

const messagesByThread: Record<string, ChatMessage[]> = {
	t1: [
		{
			id: 'm1',
			threadId: 't1',
			role: 'assistant',
			body: 'Start with the isolation plan.',
			createdAtUnixMs: 10,
		},
	],
};

const documents: Document[] = [{ id: 'd1', title: 'Isolation plan', body: 'Confirm blinds.', updatedAtUnixMs: 1 }];

function createFakeClient(): WorkspaceClient {
	const createThread = vi.fn(async (_title: string, parent: { kind: 'project' | 'phase'; id: string }) => ({
		id: 't3',
		title: 'New session',
		updatedAtUnixMs: 3,
		documentIds: [],
		parentKind: parent.kind,
		parentId: parent.id,
		archivedAtUnixMs: 0,
	}));
	const archiveThread = vi.fn(async (id: string) => ({
		...threads.find((thread) => thread.id === id)!,
		archivedAtUnixMs: 99,
	}));
	return workspaceClient({
		listThreads: vi.fn(async () => threads),
		getThread: vi.fn(async (id: string) => {
			const thread = threads.find((item) => item.id === id);
			if (!thread) throw new Error('missing thread');
			return thread;
		}),
		createThread,
		archiveThread,
		renameThread: vi.fn(async (id: string, title: string) => ({
			...threads.find((thread) => thread.id === id)!,
			title,
		})),
		listMessages: vi.fn(async (threadId: string) => messagesByThread[threadId] ?? []),
		sendMessage: vi.fn(),
		listDocuments: vi.fn(async () => documents),
		getDocument: vi.fn(async (id: string) => {
			const doc = documents.find((item) => item.id === id);
			if (!doc) {
				throw new Error('missing document');
			}
			return doc;
		}),
		updateDocument: vi.fn(async (id: string, body: string) => {
			const doc = documents.find((item) => item.id === id);
			if (!doc) {
				throw new Error('missing document');
			}
			return { ...doc, body, updatedAtUnixMs: doc.updatedAtUnixMs + 1 };
		}),
		listGlobalScreens: vi.fn(async () => globalScreens),
		listProjects: vi.fn(async () => projects),
		listPhases: vi.fn(async () => phases),
		getOverview: vi.fn(async (target) => ({
			id: target.id,
			title: target.kind === 'global' ? 'My Work' : 'Overview',
			body: 'Overview body',
		})),
		updateWorkItemStatus: vi.fn(async (id: string, status: string) => ({
			id,
			title: 'Issue blind list',
			projectTitle: 'Refinery turnaround',
			priority: 'Medium',
			status,
			startDate: '2026-11-05',
			endDate: '2026-11-30',
			createdBy: 'Richard Stahl',
			assignee: 'Richard Stahl',
			assigned: true,
			following: false,
		})),
		listWorkItems: vi.fn(
			async (): Promise<WorkItem[]> => [
				{
					id: 'work-blinds',
					title: 'Issue blind list',
					projectTitle: 'Refinery turnaround',
					priority: 'Medium',
					status: 'Pending',
					startDate: '2026-11-05',
					endDate: '2026-11-30',
					createdBy: 'Richard Stahl',
					assignee: 'Richard Stahl',
					assigned: true,
					following: false,
				},
			],
		),
		getMasterPlan: vi.fn(async () => []),
		getProjectPlan: vi.fn(async () => [
			{
				id: 'node-weld',
				parentId: 'phase-planning',
				kind: 'activity' as const,
				title: 'Weld packs',
				discipline: 'Welding',
				assignee: 'Gil Ben Moshe',
				startDate: '2026-05-01',
				endDate: '2026-06-01',
				plannedHours: 4000,
				actualHours: 1500,
				earnedHours: 1500,
				plannedPercent: 40,
				actualPercent: 38,
				projectId: 'project-1',
				phaseId: 'phase-planning',
			},
		]),
		listLibraryRecords: vi.fn(async () => []),
		listWorkflows: vi.fn(async () => []),
		getWorkflow: vi.fn(async () => {
			throw new Error('missing workflow');
		}),
		listCompanyCatalog: vi.fn(async () => []),
		getWorkModule: vi.fn(
			async (scope: WorkScope, module: WorkModuleId): Promise<WorkModuleView> => ({
				module,
				description: `${scope.kind} ${module} body`,
				metrics: module === 'overview' ? [{ label: 'Activities', value: '2', hint: 'In this phase' }] : [],
				rows:
					module === 'plan'
						? [{ id: 'plan-iso', title: 'Isolation checklist', detail: '2,400 h planned', status: '60%' }]
						: [],
				objects: [],
			}),
		),
	});
}

describe('WorkspaceScreen', () => {
	it('shows global overview, switches to a session, and creates a session from a phase', async () => {
		const client = createFakeClient();
		render(<WorkspaceScreen client={client} sessionLabel="operator@plant.example" onLogout={async () => {}} />);

		expect((await screen.findByRole('navigation', { name: 'Location' })).textContent).toContain('My Work');
		const board = await screen.findByRole('tab', { name: 'Board' });
		expect(board.closest('header')).toBeTruthy();
		const filters = await screen.findAllByRole('button', { name: 'Filter' });
		expect(filters.length).toBeGreaterThan(0);
		expect(filters.every((button) => button.closest('header') === null)).toBe(true);
		expect(screen.getByRole('combobox', { name: 'Group' }).closest('header')).toBeNull();
		expect(await screen.findByText('Issue blind list')).toBeTruthy();
		expect(
			screen.getByRole('button', { name: /^My Work/ }).querySelector('.keska-rail-nav__item-badge')?.textContent,
		).toBe('1');
		expect(await screen.findByText('Merer AI')).toBeTruthy();
		expect(await screen.findByRole('button', { name: /^My Work/ })).toBeTruthy();
		expect(await screen.findByRole('button', { name: 'Expand Planning' })).toBeTruthy();

		fireEvent.click(await screen.findByRole('button', { name: 'Planning' }));
		await waitFor(() => {
			expect(client.getWorkModule).toHaveBeenCalledWith({ kind: 'phase', id: 'phase-planning' }, 'overview');
		});
		const phasePath = await screen.findByRole('navigation', { name: 'Location' });
		expect(phasePath.textContent).toContain('Planning');
		expect(phasePath.textContent).toContain('Overview');
		expect(phasePath.textContent).not.toContain('Refinery turnaround');
		expect(screen.queryByRole('tab', { name: 'Board' })).toBeNull();
		expect(screen.getByRole('tab', { name: 'Overview' })).toBeTruthy();
		expect(screen.getByRole('tab', { name: 'Plan' })).toBeTruthy();
		expect(screen.queryByRole('tab', { name: 'Diary' })).toBeNull();
		expect(await screen.findByText('Need attention')).toBeTruthy();
		expect(await screen.findByText('Weld packs')).toBeTruthy();
		fireEvent.click(await screen.findByRole('button', { name: 'Isolation checklist' }));
		expect((await screen.findByRole('navigation', { name: 'Location' })).textContent).toContain('Planning');
		expect((await screen.findByRole('navigation', { name: 'Location' })).textContent).toContain('Isolation checklist');
		expect(await screen.findByText('Start with the isolation plan.')).toBeTruthy();
		fireEvent.click(await screen.findByRole('button', { name: 'Open Isolation plan' }));
		await waitFor(() => {
			expect(screen.getByDisplayValue('Confirm blinds.')).toBeTruthy();
		});

		fireEvent.click(await screen.findByRole('button', { name: 'New session under Planning' }));
		await waitFor(() => {
			expect(client.createThread).toHaveBeenCalledWith('New session', { kind: 'phase', id: 'phase-planning' });
		});

		fireEvent.click(await screen.findByRole('button', { name: 'Archive TA kickoff notes' }));
		await waitFor(() => {
			expect(client.archiveThread).toHaveBeenCalledWith('t2');
		});
		expect(screen.queryByRole('button', { name: 'TA kickoff notes' })).toBeNull();

		fireEvent.click(await screen.findByRole('button', { name: 'Rename Isolation checklist' }));
		const renameInput = await screen.findByRole('textbox', { name: 'Rename Isolation checklist' });
		fireEvent.change(renameInput, { target: { value: 'Blinds review' } });
		fireEvent.keyDown(renameInput, { key: 'Enter' });
		fireEvent.blur(renameInput);
		await waitFor(() => {
			expect(client.renameThread).toHaveBeenCalledTimes(1);
			expect(client.renameThread).toHaveBeenCalledWith('t1', 'Blinds review');
		});
		expect(await screen.findByRole('button', { name: 'Blinds review' })).toBeTruthy();
		expect(screen.queryByText('Something went wrong')).toBeNull();
	});

	it('keeps the previous session title when rename is cancelled or the service rejects it', async () => {
		const client = createFakeClient();
		client.renameThread = vi.fn(async () => {
			throw new Error('missing thread');
		});
		render(<WorkspaceScreen client={client} sessionLabel="operator@plant.example" onLogout={async () => {}} />);

		fireEvent.click(await screen.findByRole('button', { name: 'Planning' }));
		fireEvent.click(await screen.findByRole('button', { name: 'Rename Isolation checklist' }));
		const renameInput = await screen.findByRole('textbox', { name: 'Rename Isolation checklist' });
		fireEvent.change(renameInput, { target: { value: 'Discarded name' } });
		fireEvent.keyDown(renameInput, { key: 'Escape' });
		fireEvent.blur(renameInput);
		expect(client.renameThread).not.toHaveBeenCalled();
		expect(await screen.findByRole('button', { name: 'Isolation checklist' })).toBeTruthy();

		fireEvent.click(screen.getByRole('button', { name: 'Rename Isolation checklist' }));
		const retryInput = await screen.findByRole('textbox', { name: 'Rename Isolation checklist' });
		fireEvent.change(retryInput, { target: { value: 'Blinds review' } });
		fireEvent.keyDown(retryInput, { key: 'Enter' });
		fireEvent.blur(retryInput);
		expect(await screen.findByText('missing thread')).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Isolation checklist' })).toBeTruthy();
		expect(screen.queryByRole('button', { name: 'Blinds review' })).toBeNull();
	});
});
