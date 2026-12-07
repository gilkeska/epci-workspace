import type { WorkspaceClient } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import '../test/canvasMock';
import { ContentChromeProvider } from './contentChrome';

import { CompanyScreen } from './company/CompanyScreen';
import { LibraryScreen } from './LibraryScreen';
import { MasterPlanScreen } from './MasterPlanScreen';
import { workspaceClient } from './workspaceClient';

function client(): WorkspaceClient {
	return workspaceClient({
		listThreads: vi.fn(),
		getThread: vi.fn(),
		createThread: vi.fn(),
		archiveThread: vi.fn(),
		renameThread: vi.fn(),
		listMessages: vi.fn(),
		sendMessage: vi.fn(),
		listDocuments: vi.fn(),
		getDocument: vi.fn(),
		updateDocument: vi.fn(),
		listGlobalScreens: vi.fn(),
		listProjects: vi.fn(),
		listPhases: vi.fn(),
		getOverview: vi.fn(),
		getWorkModule: vi.fn(),
		listWorkItems: vi.fn(),
		updateWorkItemStatus: vi.fn(),
		getMasterPlan: vi.fn(async () => [
			{
				id: 'plan-refinery',
				parentId: '',
				kind: 'project' as const,
				title: 'Refinery turnaround',
				discipline: '',
				assignee: 'Richard Stahl',
				startDate: '2026-03-02',
				endDate: '2026-11-20',
				plannedHours: 2400,
				actualHours: 980,
				earnedHours: 860,
				plannedPercent: 62,
				actualPercent: 41,
				projectId: 'project-refinery-ta',
				phaseId: '',
			},
		]),
		getProjectPlan: vi.fn(async () => []),
		listLibraryRecords: vi.fn(async () => [
			{
				type: 'phase' as const,
				id: 'lib-phase-planning',
				projectTitle: 'Refinery turnaround',
				title: 'Planning',
				status: 'In progress',
				assignee: 'Amira Chen',
				startDate: '2026-04-27',
				endDate: '2026-07-31',
				plannedHours: 860,
				progress: 48,
				projectId: 'project-refinery-ta',
				phaseId: 'phase-planning',
			},
		]),
		listWorkflows: vi.fn(async () => [
			{ id: 'wf-procurement', title: 'KR - Procurement Package', objectType: 'Activity' },
		]),
		getWorkflow: vi.fn(async () => ({
			id: 'wf-procurement',
			title: 'KR - Procurement Package',
			objectType: 'Activity',
			description: 'Raise a procurement package from the confirmed scope.',
			markdown: '# KR - Procurement Package',
			inputs: [{ name: 'Package owner', type: 'Pick role', usedBy: 1 }],
			conditions: [],
			steps: [
				{
					id: 'step-package',
					parentId: '',
					title: 'Procurement Package',
					type: 'Activity',
					owner: 'Package owner',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'None',
				},
			],
		})),
		listCompanyCatalog: vi.fn(async () => [
			{ type: 'storage' as const, id: 'store-mp2h', code: 'MP2H', title: '1092-Prefab Hgsd', plantCode: 'NOHA' },
		]),
	});
}

function WithChrome({ children }: { children: ReactNode }) {
	const [trailing, setTrailing] = useState<HTMLElement | null>(null);
	return (
		<ContentChromeProvider leading={null} trailing={trailing}>
			<header>
				<div ref={setTrailing} />
			</header>
			{children}
		</ContentChromeProvider>
	);
}

describe('catalog screens', () => {
	it('shows the master plan project with the real chart chrome', async () => {
		render(<MasterPlanScreen client={client()} frameAgreementId="frame-refining" />);
		expect(await screen.findByText('Refinery turnaround')).toBeTruthy();
		expect(screen.getByText('62%')).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Today' })).toBeTruthy();
		expect(screen.getByRole('combobox', { name: 'Scale' })).toBeTruthy();
	});

	it('shows a library phase', async () => {
		render(
			<WithChrome>
				<LibraryScreen client={client()} scope={{ kind: 'project', id: 'project-refinery-ta' }} />
			</WithChrome>,
		);
		expect(await screen.findByText('Planning')).toBeTruthy();
		expect(screen.getByRole('tab', { name: 'Activities' })).toBeTruthy();
	});

	it('opens a workflow template from the company workflows tab', async () => {
		render(
			<WithChrome>
				<CompanyScreen client={client()} />
			</WithChrome>,
		);
		expect(screen.queryByRole('tab', { name: 'Resources' })).toBeNull();
		expect(screen.getByRole('button', { name: /Shared locations/ })).toBeTruthy();
		fireEvent.click(await screen.findByRole('tab', { name: 'Workflows' }));
		fireEvent.click(await screen.findByRole('button', { name: 'KR - Procurement Package' }, { timeout: 15000 }));
		// The workflows tab hosts the platform WorkflowStudio for editing; its
		// library screen (with New workflow) proves the slot mounted. Studio
		// internals belong to platform tests, not this suite.
		expect(await screen.findByRole('button', { name: 'New workflow' }, { timeout: 15000 })).toBeTruthy();
	}, 30000);
});
