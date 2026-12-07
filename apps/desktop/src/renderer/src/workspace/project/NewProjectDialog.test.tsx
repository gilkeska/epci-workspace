import type { EpciProject, EpciWorkflowTemplate, TemplatePreview } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../../test/canvasMock';
import { type NewProjectClient, NewProjectDialog, PinnedCompanyDataChip } from './NewProjectDialog';

const TEMPLATE_ID = 'tpl-shutdown';

const WORKFLOWS: EpciWorkflowTemplate[] = [
	{
		id: 'wf-procurement',
		title: 'KR - Procurement Package',
		objectType: 'activity',
		markdown: '# KR - Procurement Package',
		inputs: [],
	},
	{
		id: TEMPLATE_ID,
		title: 'Shutdown and isolation, module M2',
		objectType: 'project_template',
		markdown: '# Shutdown and isolation, module M2',
		inputs: [
			{ name: 'Module', type: 'text' },
			{ name: 'Disciplines involved', type: 'choices Process, Piping' },
		],
	},
];

const WORKFLOW: EpciWorkflowTemplate = WORKFLOWS[1] ?? {
	id: TEMPLATE_ID,
	title: 'Shutdown and isolation, module M2',
	objectType: 'project_template',
	markdown: '# Shutdown and isolation, module M2',
	inputs: [],
};

function isOff(value: string | undefined): boolean {
	if (value === undefined) return false;
	const normalized = value.trim().toLowerCase();
	return normalized === 'false' || normalized === 'no' || normalized === '0' || normalized === 'off';
}

function fakeClient(): NewProjectClient {
	return {
		listEpciWorkflowTemplates: vi.fn(async () => WORKFLOWS.map((item) => ({ ...item }))),
		getEpciWorkflowTemplate: vi.fn(async (id: string) => {
			if (id !== TEMPLATE_ID) throw new Error(`missing workflow ${id}`);
			return WORKFLOW;
		}),
		previewTemplate: vi.fn(async (templateId: string, inputs: Record<string, string>): Promise<TemplatePreview> => {
			if (templateId !== TEMPLATE_ID) throw new Error('missing template');
			const gatedOff = isOff(inputs['Disciplines involved']);
			return {
				templateId,
				title: WORKFLOW.title,
				inputs: WORKFLOW.inputs.map((field) => ({
					name: field.name,
					type: field.type,
					included: !isOff(inputs[field.name]),
				})),
				deliverables: [{ id: 'shutdown-procedure', title: 'Shutdown procedure', owner: 'Engineering manager' }],
				tasks: gatedOff
					? [{ id: 'reinstatement', title: 'Reinstatement and handback', owner: 'Construction lead' }]
					: [
							{ id: 'isolation-plan', title: 'Isolation plan', owner: 'Each discipline lead' },
							{ id: 'reinstatement', title: 'Reinstatement and handback', owner: 'Construction lead' },
						],
				studies: [{ id: 'hazop', title: 'HAZOP study', owner: 'Process lead' }],
			};
		}),
		createProjectFromTemplate: vi.fn(
			async (templateId: string, inputs: Record<string, string>): Promise<EpciProject> => ({
				id: 'proj-1',
				title: inputs['Project name'] || WORKFLOW.title,
				templateId,
				companyDataVersion: 1,
				inputs: { ...inputs },
				tasks: [],
				deliverables: [],
				tags: [],
			}),
		),
	};
}

function renderDialog(client: NewProjectClient, onCreated = vi.fn()) {
	const onOpenChange = vi.fn();
	render(<NewProjectDialog open client={client} onOpenChange={onOpenChange} onCreated={onCreated} />);
	return { onCreated, onOpenChange };
}

describe('NewProjectDialog', () => {
	it('filters the picker to project templates and shows the template form', async () => {
		const client = fakeClient();
		renderDialog(client);
		expect(await screen.findByLabelText('Module')).toBeTruthy();
		expect(screen.queryByText('KR - Procurement Package')).toBeNull();
		expect(client.listEpciWorkflowTemplates).toHaveBeenCalled();
		expect(client.getEpciWorkflowTemplate).toHaveBeenCalledWith(TEMPLATE_ID);
	});

	it('toggling an input off removes its gated tasks from the live preview', async () => {
		const client = fakeClient();
		renderDialog(client);
		expect(await screen.findByText('Isolation plan')).toBeTruthy();
		expect(client.previewTemplate).toHaveBeenCalledWith(TEMPLATE_ID, expect.anything());

		fireEvent.click(screen.getByLabelText('Include Disciplines involved'));

		await waitFor(() => expect(screen.queryByText('Isolation plan')).toBeNull());
		expect(screen.getByText('Reinstatement and handback')).toBeTruthy();
		expect(client.previewTemplate).toHaveBeenLastCalledWith(
			TEMPLATE_ID,
			expect.objectContaining({ 'Disciplines involved': 'false' }),
		);
	});

	it('create passes the typed inputs through and reports the pinned project', async () => {
		const client = fakeClient();
		const { onCreated, onOpenChange } = renderDialog(client);

		fireEvent.change(await screen.findByLabelText('Module'), { target: { value: 'M2' } });
		fireEvent.change(screen.getByLabelText('Project name'), { target: { value: 'Turnaround 2026' } });
		fireEvent.click(screen.getByLabelText('Include Disciplines involved'));
		await waitFor(() => screen.queryByText('Isolation plan') === null);

		fireEvent.click(screen.getByRole('button', { name: 'Create project' }));

		await waitFor(() =>
			expect(client.createProjectFromTemplate).toHaveBeenCalledWith(
				TEMPLATE_ID,
				expect.objectContaining({ Module: 'M2', 'Project name': 'Turnaround 2026', 'Disciplines involved': 'false' }),
			),
		);
		expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ companyDataVersion: 1 }));
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});

describe('PinnedCompanyDataChip', () => {
	it('renders the pinned company-data version', () => {
		render(<PinnedCompanyDataChip version={2} />);
		expect(screen.getByText('Pinned company data · v2')).toBeTruthy();
	});
});
