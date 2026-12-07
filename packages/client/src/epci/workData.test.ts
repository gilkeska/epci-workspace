import type { Server } from 'node:http';
import { startWorkspaceServer } from '@epci/mock';
import { afterEach, describe, expect, it } from 'vitest';
import { createWorkspaceClient } from '../index';

const servers: Server[] = [];

afterEach(async () => {
	await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

async function createClient() {
	const server = await startWorkspaceServer({ port: 0 });
	servers.push(server);
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('missing port');
	return createWorkspaceClient({ baseUrl: `http://127.0.0.1:${address.port}`, getAccessToken: () => 'dev-token' });
}

describe('epci work data over Connect', () => {
	it('lists seeded tasks, my work, deliverables and tags', async () => {
		const client = await createClient();
		const tasks = await client.listTasks!();
		expect(tasks).toHaveLength(8);
		expect(tasks.every((task) => task.status === 'open')).toBe(true);
		expect(await client.listTasks!('proj-other')).toEqual([]);

		const mine = await client.listMyWork!();
		expect(mine.length).toBeGreaterThan(0);
		expect(mine.every((task) => task.assignee === 'u-ola')).toBe(true);

		const deliverables = await client.listDeliverables!();
		expect(deliverables).toHaveLength(14);
		expect(deliverables.some((item) => item.kind === 'datasheet')).toBe(true);

		const tags = await client.listTags!();
		expect(tags).toHaveLength(25);
		expect(new Set(tags.map((tag) => tag.kind))).toEqual(new Set(['valve', 'instrument', 'cable', 'equipment']));
		expect(tags.find((tag) => tag.code === '20-P-301')?.relations).toContain('tag-6');
	});

	it('updates a task and a deliverable and rejects missing ids', async () => {
		const client = await createClient();
		const updated = await client.updateTask!('task-seed-1', { status: 'done', title: 'Approve isolation plan, rev B' });
		expect(updated).toMatchObject({ status: 'done', title: 'Approve isolation plan, rev B' });
		expect((await client.listTasks!()).find((task) => task.id === 'task-seed-1')?.status).toBe('done');

		const deliverable = await client.updateDeliverable!('deliverable-seed-3', { status: 'draft' });
		expect(deliverable).toMatchObject({ status: 'draft' });

		await expect(client.updateTask!('task-missing', { status: 'done' })).rejects.toThrow(/missing task/);
		await expect(client.updateDeliverable!('deliverable-missing', { status: 'draft' })).rejects.toThrow(
			/missing deliverable/,
		);
		await expect(client.updateDeliverable!('deliverable-seed-1', { kind: 'nope' as 'drawing' })).rejects.toThrow();
	});

	it('saves vocabularies, norm library and policy; parks terms so publish passes', async () => {
		const client = await createClient();
		const vocab = await client.getVocabularies(0);
		const savedVocab = await client.saveVocabulary!(vocab, 'Vocabulary refresh');
		expect(savedVocab.statuses.length).toBeGreaterThan(0);

		const library = await client.getNormLibrary(1);
		const savedLibrary = await client.saveNormLibrary!(library, 'Norm refresh');
		expect(savedLibrary.id).toBe(library.id);

		const policy = await client.getPolicy!();
		expect(policy.reviewDefaultDepth).toBe('skim');
		const savedPolicy = await client.savePolicy!({ ...policy, reviewDefaultDepth: 'full' }, 'Full review default');
		expect(savedPolicy.reviewDefaultDepth).toBe('full');

		await expect(client.importCompanyData!('csv')).rejects.toThrow(/unknown import source/);

		const terms = (await client.getVocabularies(0)).unmapped;
		expect(terms.length).toBeGreaterThan(0);
		await expect(client.publishCompanyData!('early')).rejects.toThrow(/unmapped term/);
		for (const term of terms) {
			await client.parkTerm!(term.id, true);
		}
		const session = await client.importCompanyData!('sample');
		expect(session.parkedIds).toContain(terms[0]!.id);
		const data = await client.publishCompanyData!('Parked publish');
		const parkedEntry = data.changelog.find((entry) => entry.note.includes('parked'));
		expect(parkedEntry?.note).toContain('Parked publish');
		expect(parkedEntry?.version).toBe(data.version);
	}, 30000);

	it('compiles a requisition into filled sections and rejects unknown packages', async () => {
		const client = await createClient();
		const result = await client.compileRequisition!('DOC-0071');
		expect(result.packageDocId).toBe('DOC-0071');
		expect(result.sections.map((section) => section.sectionId).sort()).toEqual([
			'electrical',
			'instrumentation',
			'safety',
		]);
		expect(result.sections.every((section) => section.text.length > 50)).toBe(true);

		await expect(client.compileRequisition!('DOC-9999')).rejects.toThrow(/missing document/);
	});

	it('compile_requisition agent skill proposes three filled sections', async () => {
		const { createAgentService } = await import('./agent');
		const agent = createAgentService({ delayMs: 0 });
		const events: { type: string; proposal?: { changes: { patch: { sectionId?: string } }[] } }[] = [];
		for await (const event of agent.run('compile_requisition', { packageDocId: 'DOC-0071' })) {
			events.push(event as { type: string });
		}
		const last = events[events.length - 1] as {
			type: string;
			proposal: { changes: { patch: { sectionId?: string } }[] };
		};
		expect(last.type).toBe('proposal');
		expect(last.proposal.changes.map((change) => change.patch.sectionId).sort()).toEqual([
			'electrical',
			'instrumentation',
			'safety',
		]);
	});
});
