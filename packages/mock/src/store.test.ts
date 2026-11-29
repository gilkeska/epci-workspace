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
		expect(sent.assistantMessage.body).toBe('Noted: Check the blinds');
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
				projects: [{ id: 'project-1', title: 'Project', body: '' }],
				phases: [],
				modules: [],
				workItems: [],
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
		let clock = 20;
		const store = createWorkspaceStore({ now: () => clock, createId: () => 'unused' });
		const renamed = store.renameThread('thread-turnaround', '  Isolation review  ');
		expect(renamed.title).toBe('Isolation review');
		expect(renamed.updatedAtUnixMs).toBe(20);
		expect(store.getThread('thread-turnaround')?.title).toBe('Isolation review');
		expect(() => store.renameThread('thread-turnaround', '   ')).toThrow(/empty title/);
		expect(() => store.renameThread('missing', 'Title')).toThrow(/missing thread/);
	});

	it('archives a session and hides it from the default thread list', () => {
		let clock = 100;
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
		expect(store.listWorkItems().filter((item) => item.assigned).map((item) => item.title)).toContain(
			'Issue blind list',
		);
		expect(store.getWorkModule('phase', 'phase-planning', 'library').rows).toHaveLength(2);
		expect(() => store.getWorkModule('phase', 'phase-planning', 'diary')).toThrow(/diary is project only/);
		expect(() => store.getWorkModule('project', 'missing', 'overview')).toThrow(/missing project/);
	});
});
