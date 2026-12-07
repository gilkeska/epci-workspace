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

function defined<T>(value: T | undefined): T {
	if (value === undefined) throw new Error('expected an optional client method to exist');
	return value;
}

describe('handover / context-pack converter round-trips (gap fill)', () => {
	it('round-trips a scoped handover with dueAt and an embedded context pack', async () => {
		const client = await createClient();
		const doc = await client.getEpciDocument('DOC-0042');
		const created = await defined(client.createEpciHandover)({
			documentId: 'DOC-0042',
			kind: 'review',
			sectionIds: ['purpose'],
			rowIds: ['r1'],
			toId: 'u-tor',
			note: 'Please review.',
			expectation: 'Review and comment',
			dueAt: '2026-06-01',
		});
		expect(created).toMatchObject({
			documentId: 'DOC-0042',
			kind: 'review',
			sectionIds: ['purpose'],
			rowIds: ['r1'],
			toId: 'u-tor',
			dueAt: '2026-06-01',
		});
		expect(created.contextPack.state).toBe(doc.statusId ? 'Draft' : '');
		expect(created.contextPack.openQuestions.length).toBeGreaterThan(0);
		expect(Array.isArray(created.contextPack.sources)).toBe(true);

		// List round-trip preserves the same converter output.
		const listed = await defined(client.listEpciHandovers)('DOC-0042');
		expect(listed).toHaveLength(1);
		expect(listed[0]).toMatchObject({ id: created.id, sectionIds: ['purpose'], rowIds: ['r1'], dueAt: '2026-06-01' });

		// Direct buildContextPack round-trips the same four fields.
		const pack = await defined(client.buildEpciContextPack)('DOC-0042');
		expect(Object.keys(pack).sort()).toEqual(['changedSinceLastIssue', 'openQuestions', 'sources', 'state']);
		expect(pack).toEqual(created.contextPack);
	});

	it('omits empty sectionIds/rowIds and dueAt on a whole-document handover', async () => {
		const client = await createClient();
		const created = await defined(client.createEpciHandover)({
			documentId: 'DOC-0042',
			kind: 'continue',
			toId: 'u-tor',
			note: 'Take it.',
			expectation: 'Continue the work',
		});
		expect('sectionIds' in created).toBe(false);
		expect('rowIds' in created).toBe(false);
		expect('dueAt' in created).toBe(false);

		const responded = await (async () => {
			await client.switchEpciSession('u-tor');
			return defined(client.respondEpciHandover)(created.id, 'accept');
		})();
		expect(responded.state).toBe('accepted');
		expect('sectionIds' in responded).toBe(false);
		expect(responded.contextPack.state).toBeTruthy();
	});

	it('preserves percentOf basis and percent through the norm library converter', async () => {
		const client = await createClient();
		const library = await defined(client.getNormLibrary)(1);
		const asBuilt = library.activityTypes.find((item) => item.id === 'act-asbuilt');
		expect(asBuilt?.percentOf).toEqual({ basis: 'as_built_deliverables', percent: 10 });
		const lci = library.activityTypes.find((item) => item.id === 'act-lci-a');
		expect(lci?.percentOf).toEqual({ basis: 'total_engineering_hours', percent: 1.5 });
		expect(library.activityTypes.filter((item) => item.percentOf !== undefined).length).toBeGreaterThanOrEqual(3);
	});

	it('round-trips quantityMod and included flag on an estimate line', async () => {
		const client = await createClient();
		const saved = await defined(client.saveEstimateLine)('est-v1', {
			id: 'est-roundtrip',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			quantity: 3,
			quantityMod: 2,
			normHours: 7,
			mode: 'modification',
			included: false,
		});
		expect(saved).toMatchObject({ id: 'est-roundtrip', quantity: 3, quantityMod: 2, included: false });
		const estimate = await defined(client.getEstimate)('proj-alfa');
		expect(estimate.lines.find((line) => line.id === 'est-roundtrip')).toMatchObject({
			quantity: 3,
			quantityMod: 2,
			included: false,
		});
		const computation = await defined(client.computeEstimate)('est-v1');
		expect(computation.lines.find((line) => line.lineId === 'est-roundtrip')?.hours).toBe(0);
	});
});
