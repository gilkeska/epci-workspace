import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

describe('company import and publish', () => {
	it('imports the sample, maps all terms, then publishes v1 with a changelog entry', async () => {
		const api = createEpciDataService(instant);
		const session = await api.importCompanyData('sample');
		expect(session.source).toBe('sample');
		expect(session.state).toBe('imported');
		expect(session.unmappedCount).toBe(4);
		expect(session.deltas.length).toBeGreaterThan(0);
		expect(session.deltas.some((delta) => delta.kind === 'vocabulary')).toBe(true);
		expect(session.deltas.some((delta) => delta.kind === 'norm-library')).toBe(true);
		expect(session.deltas.some((delta) => delta.kind === 'workflow')).toBe(true);

		await expect(api.publishCompanyData('early')).rejects.toThrowError(/unmapped terms remain/);

		for (const term of await api.listUnmappedTerms()) {
			await api.mapTerm(term.id, term.suggestion?.kind ?? term.family);
		}
		const data = await api.publishCompanyData('Onboarding v1');
		expect(data.version).toBe(1);
		expect(data.approvedBy).toBe('u-ola');
		expect(data.changelog).toHaveLength(1);
		expect(data.changelog[0]).toMatchObject({ version: 1, note: 'Onboarding v1', approvedBy: 'u-ola' });
		expect((await api.listAudit('company-data')).map((entry) => entry.action)).toContain('publish_company_data');
	});

	it('requires a named approver role to publish', async () => {
		const api = createEpciDataService(instant);
		for (const term of await api.listUnmappedTerms()) {
			await api.mapTerm(term.id, term.suggestion?.kind ?? term.family);
		}
		await api.switchUser('u-kari');
		await expect(api.publishCompanyData('nope')).rejects.toThrowError(/approver role required/);
	});

	it('rejects an unknown import source', async () => {
		const api = createEpciDataService(instant);
		await expect(api.importCompanyData('csv')).rejects.toThrowError(/unknown import source/);
	});
});

describe('template preview and project creation', () => {
	it('lists deliverables and tasks with input toggles', async () => {
		const api = createEpciDataService(instant);
		const full = await api.previewTemplate('wf-shutdown-isolation', { 'Disciplines involved': 'Process, Piping' });
		expect(full.title).toContain('Shutdown');
		expect(full.inputs.map((input) => input.name)).toContain('Disciplines involved');
		expect(full.inputs.every((input) => input.included)).toBe(true);
		expect(full.deliverables.map((item) => item.title)).toContain('Shutdown procedure');
		expect(full.tasks.map((item) => item.title)).toEqual([
			'Isolation plan',
			'Hold point: permit to work issued',
			'Reinstatement and handback',
		]);

		const toggled = await api.previewTemplate('wf-shutdown-isolation', { 'Disciplines involved': 'no' });
		expect(toggled.inputs.find((input) => input.name === 'Disciplines involved')?.included).toBe(false);
		expect(toggled.tasks.map((item) => item.title)).toEqual([
			'Hold point: permit to work issued',
			'Reinstatement and handback',
		]);
	});

	it('creates a project with tasks, deliverables and a pinned company data version', async () => {
		const api = createEpciDataService(instant);
		for (const term of await api.listUnmappedTerms()) {
			await api.mapTerm(term.id, term.suggestion?.kind ?? term.family);
		}
		await api.publishCompanyData('Onboarding v1');
		const project = await api.createProjectFromTemplate('wf-design-review', {
			'Project name': 'Beta field modification',
			'Disciplines involved': 'Process, Safety',
			Tags: 'beta, brownfield',
		});
		expect(project.companyDataVersion).toBe(1);
		expect(project.title).toBe('Beta field modification');
		expect(project.tags).toEqual(['beta', 'brownfield']);
		expect(project.tasks.map((task) => task.title)).toEqual([
			'Comment each section',
			'Resolve comments',
			'Issue for construction',
		]);
		expect(project.tasks.every((task) => task.projectId === project.id)).toBe(true);
		expect(project.tasks.every((task) => task.source.type === 'manual' && task.source.id.startsWith('wf-'))).toBe(true);
		expect(project.deliverables.map((item) => item.title)).toContain('Design review');
		expect(project.deliverables.every((item) => item.projectId === project.id)).toBe(true);
		const stored = await api.listTasks();
		expect(stored.filter((task) => task.projectId === project.id)).toHaveLength(project.tasks.length);
		const storedDeliverables = await api.listDeliverables();
		expect(storedDeliverables.filter((item) => item.projectId === project.id)).toHaveLength(
			project.deliverables.length,
		);
	});

	it('rejects an unknown template', async () => {
		const api = createEpciDataService(instant);
		await expect(api.previewTemplate('wf-missing', {})).rejects.toThrowError(/missing template/);
		await expect(api.createProjectFromTemplate('wf-missing', {})).rejects.toThrowError(/missing template/);
	});
});

describe('epci workflow templates', () => {
	it('lists templates with parsed object types and inputs', async () => {
		const api = createEpciDataService(instant);
		const templates = await api.listWorkflowTemplates();
		const brownfield = templates.find((item) => item.id === 'tpl-brownfield');
		expect(brownfield).toMatchObject({
			title: 'Offshore topside modification (brownfield)',
			objectType: 'project_template',
		});
		expect(brownfield?.inputs.map((input) => input.name)).toContain('Project name');
		expect(templates.find((item) => item.id === 'wf-shutdown-isolation')?.objectType).toBe('activity');
	});

	it('gets one template with markdown and inputs', async () => {
		const api = createEpciDataService(instant);
		const template = await api.getWorkflowTemplate('tpl-brownfield');
		expect(template.markdown).toContain('object: project_template');
		expect(template.inputs.map((input) => input.name)).toContain('Disciplines involved');
		await expect(api.getWorkflowTemplate('tpl-missing')).rejects.toThrowError(/missing template/);
	});
});
