import { describe, expect, it } from 'vitest';
import { createWorkspaceStore } from './store';

describe('createWorkspaceStore', () => {
	it('seeds threads newest first and echoes a sent message', () => {
		let clock = 1_763_000_000_100;
		let ids = 0;
		const store = createWorkspaceStore({
			now: () => clock,
			createId: () => `id-${++ids}`,
		});

		expect(store.listThreads().map((thread) => thread.id)).toEqual([
			'thread-turnaround',
			'thread-weld',
			'thread-project-brief',
		]);
		expect(store.listMessages('thread-turnaround')).toHaveLength(2);

		clock = 1_763_000_000_150;
		const sent = store.sendMessage('thread-turnaround', '  Check the blinds  ');
		expect(sent.userMessage.body).toBe('Check the blinds');
		expect(sent.assistantMessage.body).toContain('suggestions on the canvas');
		expect(store.listThreads()[0]?.id).toBe('thread-turnaround');
		expect(store.getThread('missing')).toBeUndefined();
	});

	it('rejects an empty message and names a blank thread', () => {
		const store = createWorkspaceStore({
			seed: {
				threads: [],
				messages: [],
				documents: [],
				globalScreens: [],
				projects: [{ id: 'project-1', title: 'Project', body: '', frameAgreementId: 'frame-refining' }],
				phases: [],
				modules: [],
				workItems: [],
				planNodes: [],
				library: [],
				workflows: [],
				company: [],
			},
			now: () => 1,
			createId: () => 'thread-1',
		});
		const created = store.createThread('   ', { kind: 'project', id: 'project-1' });
		expect(created.title).toBe('New session');
		expect(() => store.sendMessage(created.id, '   ')).toThrow(/empty message/);
		expect(store.updateDocument('missing', 'x')).toBeUndefined();
	});

	it('renames a session and rejects a blank title', () => {
		const clock = 20;
		const store = createWorkspaceStore({ now: () => clock, createId: () => 'unused' });
		const renamed = store.renameThread('thread-turnaround', '  Isolation review  ');
		expect(renamed.title).toBe('Isolation review');
		expect(renamed.updatedAtUnixMs).toBe(20);
		expect(store.getThread('thread-turnaround')?.title).toBe('Isolation review');
		expect(() => store.renameThread('thread-turnaround', '   ')).toThrow(/empty title/);
		expect(() => store.renameThread('missing', 'Title')).toThrow(/missing thread/);
	});

	it('archives a session and hides it from the default thread list', () => {
		const clock = 100;
		const store = createWorkspaceStore({ now: () => clock, createId: () => 'unused' });
		const archived = store.archiveThread('thread-weld');
		expect(archived.archivedAtUnixMs).toBe(100);
		expect(store.listThreads().map((thread) => thread.id)).not.toContain('thread-weld');
		expect(store.listThreads({ includeArchived: true }).map((thread) => thread.id)).toContain('thread-weld');
	});

	it('saves document body', () => {
		let clock = 5;
		const store = createWorkspaceStore({ now: () => clock, createId: () => 'unused' });
		clock = 9;
		const saved = store.updateDocument('doc-isolation', 'Updated blinds.');
		expect(saved?.body).toBe('Updated blinds.');
		expect(saved?.updatedAtUnixMs).toBe(9);
		expect(store.getDocument('doc-isolation')?.body).toBe('Updated blinds.');
	});

	it('serves project modules and refuses a phase diary', () => {
		const store = createWorkspaceStore();
		const plan = store.getWorkModule('project', 'project-refinery-ta', 'plan');
		expect(plan.rows.map((row) => row.title)).toEqual(['Discovery', 'Planning', 'Execution']);
		const refining = store.getMasterPlan('frame-refining').map((node) => node.title);
		expect(refining).toContain('Refinery turnaround');
		expect(refining).toContain('Offsites upgrade');
		expect(refining).not.toContain('Catalyst changeout');
		expect(store.getMasterPlan('frame-process').map((node) => node.title)).toContain('Catalyst changeout');
		const planning = store.getProjectPlan('phase', 'phase-planning');
		expect(planning.map((node) => node.title)).toEqual(
			expect.arrayContaining([
				'Planning',
				'Mechanical isolation',
				'Issue blind list',
				'Blind verification',
				'Spade and spectacle blinds',
				'Spool fabrication',
			]),
		);
		expect(planning.find((node) => node.title === 'Blind verification')?.parentId).toBe('plan-group-isolation');
		expect(planning.find((node) => node.title === 'Spool fabrication')?.parentId).toBe('plan-planning');
		const masterIds = new Set(store.getMasterPlan('frame-refining').map((node) => node.id));
		expect(planning.every((node) => masterIds.has(node.id))).toBe(true);
		expect(store.listLibraryRecords('project', 'project-refinery-ta', 'phase').map((row) => row.title)).toContain(
			'Planning',
		);
		expect(store.getWorkflow('wf-procurement').title).toBe('KR - Procurement Package');
		expect(store.listCompanyCatalog('storage').flatMap((row) => (row.type === 'storage' ? [row.code] : []))).toContain(
			'MP2H',
		);
		expect(
			store
				.listWorkItems()
				.filter((item) => item.assigned)
				.map((item) => item.title),
		).toContain('Issue blind list');
		const moved = store.listWorkItems().find((item) => item.title === 'Issue blind list');
		expect(moved).toBeTruthy();
		const created = store.createWorkItem({
			title: 'New checklist',
			projectTitle: 'Refinery turnaround',
			assignee: 'Gil Ben Moshe',
			startDate: '2026-12-01',
			endDate: '2026-12-15',
		});
		expect(created.assigned).toBe(true);
		expect(created.startDate).toBe('2026-12-01');
		expect(created.endDate).toBe('2026-12-15');
		expect(store.listWorkItems()[0]?.title).toBe('New checklist');

		expect(store.updateWorkItemStatus(moved?.id ?? '', 'Done').status).toBe('Done');
		const patched = store.updateWorkItem(moved?.id ?? '', {
			title: 'Blinds updated',
			priority: 'High',
			startDate: '2026-11-01',
			endDate: '2026-11-28',
		});
		expect(patched.title).toBe('Blinds updated');
		expect(patched.priority).toBe('High');
		expect(() => store.updateWorkItemStatus('missing', 'Done')).toThrow(/missing work item/);
		expect(store.getWorkModule('phase', 'phase-planning', 'library').rows).toHaveLength(2);
		const diary = store.getWorkModule('project', 'project-refinery-ta', 'diary');
		expect(diary.objects.find((object) => object.id === 'diary-scaffold')).toMatchObject({
			type: 'diary-post',
			author: 'Jonah Hale',
			postedOn: '2026-04-16',
			fileName: 'piperack-access.pdf',
		});
		expect(() => store.getWorkModule('phase', 'phase-planning', 'diary')).toThrow(/diary is project only/);
		expect(() => store.getWorkModule('project', 'missing', 'overview')).toThrow(/missing project/);
	});
});
