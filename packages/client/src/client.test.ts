import type { Server } from 'node:http';
import { startWorkspaceServer } from '@epci/mock';
import { afterEach, describe, expect, it } from 'vitest';
import { createWorkspaceClient } from './index';

const servers: Server[] = [];

afterEach(async () => {
	await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

describe('createWorkspaceClient', () => {
	it('sends the bearer and maps seeded records', async () => {
		const server = await startWorkspaceServer({ port: 0 });
		servers.push(server);
		const address = server.address();
		if (!address || typeof address === 'string') throw new Error('missing port');
		const baseUrl = `http://127.0.0.1:${address.port}`;

		const anonymous = createWorkspaceClient({ baseUrl, getAccessToken: () => null });
		await expect(anonymous.listThreads()).rejects.toThrow(/Sign in required/);

		const client = createWorkspaceClient({ baseUrl, getAccessToken: () => 'dev-token' });
		const threads = await client.listThreads();
		expect(threads[0]).toMatchObject({
			id: 'thread-turnaround',
			title: 'Isolation checklist',
			parentKind: 'phase',
			parentId: 'phase-planning',
		});
		expect(threads[0]?.documentIds).toEqual(['doc-isolation']);

		const sent = await client.sendMessage('thread-turnaround', 'Check the blinds');
		expect(sent.userMessage.role).toBe('user');
		expect(sent.assistantMessage).toMatchObject({ role: 'assistant', body: 'Noted: Check the blinds' });

		const saved = await client.updateDocument('doc-isolation', 'Updated blinds.');
		expect(saved.body).toBe('Updated blinds.');
		expect(typeof saved.updatedAtUnixMs).toBe('number');

		const globals = await client.listGlobalScreens();
		expect(globals.map((screen) => screen.title)).toContain('My Work');
		const overview = await client.getOverview({ kind: 'global', id: 'global-my-work' });
		expect(overview.body.length).toBeGreaterThan(0);
		const work = await client.listWorkItems();
		expect(work.some((item) => item.title === 'Issue blind list' && item.assigned)).toBe(true);
		const blinds = work.find((item) => item.title === 'Issue blind list');
		expect(blinds).toBeTruthy();
		const moved = await client.updateWorkItemStatus(blinds?.id ?? '', 'Done');
		expect(moved.status).toBe('Done');
		const plan = await client.getWorkModule({ kind: 'project', id: 'project-refinery-ta' }, 'plan');
		expect(plan.rows.map((row) => row.title)).toEqual(['Discovery', 'Planning', 'Execution']);
		const diary = await client.getWorkModule({ kind: 'project', id: 'project-refinery-ta' }, 'diary');
		expect(diary.objects.find((object) => object.id === 'diary-scaffold')).toMatchObject({
			type: 'diary-post',
			author: 'Jonah Hale',
			fileSizeBytes: 184320,
		});
		await expect(client.getWorkModule({ kind: 'phase', id: 'phase-planning' }, 'diary')).rejects.toThrow();
		const master = await client.getMasterPlan('frame-refining');
		expect(master.some((node) => node.title === 'Refinery turnaround' && node.kind === 'project')).toBe(true);
		expect(master.some((node) => node.title === 'Mechanical isolation' && node.kind === 'activity-group')).toBe(true);
		expect(master.some((node) => node.title === 'Catalyst changeout')).toBe(false);
		const phasePlan = await client.getProjectPlan({ kind: 'phase', id: 'phase-planning' });
		expect(phasePlan.some((node) => node.title === 'Mechanical isolation' && node.kind === 'activity-group')).toBe(
			true,
		);
		expect(phasePlan.some((node) => node.title === 'Spade and spectacle blinds' && node.kind === 'activity')).toBe(true);
		const projects = await client.listProjects();
		expect(projects.length).toBeGreaterThan(100);
		expect(projects.find((project) => project.id === 'project-refinery-ta')?.frameAgreementId).toBe('frame-refining');
		const library = await client.listLibraryRecords({ kind: 'project', id: 'project-refinery-ta' }, 'phase');
		expect(library.map((row) => row.title)).toContain('Planning');
		const workflow = await client.getWorkflow('wf-procurement');
		expect(workflow.inputs.map((field) => field.name)).toContain('Package owner');
		const storage = await client.listCompanyCatalog('storage');
		expect(storage.flatMap((row) => (row.type === 'storage' ? [row.code] : []))).toContain('MP2H');

		const renamed = await client.renameThread('thread-turnaround', 'Isolation review');
		expect(renamed.title).toBe('Isolation review');
		const after = await client.listThreads();
		expect(after.find((thread) => thread.id === 'thread-turnaround')?.title).toBe('Isolation review');
		await expect(client.renameThread('missing-thread', 'Nope')).rejects.toThrow();
	});
});
