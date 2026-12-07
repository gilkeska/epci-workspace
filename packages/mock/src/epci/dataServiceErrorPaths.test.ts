import { describe, expect, it } from 'vitest';
import { createEpciDataService, EpciError } from './dataService';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

async function expectCode(promise: Promise<unknown>, code: string, message?: string): Promise<void> {
	try {
		await promise;
		throw new Error(`expected rejection with code ${code}`);
	} catch (error) {
		expect(error).toBeInstanceOf(EpciError);
		expect((error as EpciError).code).toBe(code);
		if (message !== undefined) expect((error as Error).message).toContain(message);
	}
}

describe('dataService error paths (gap fill)', () => {
	it('rejects a stale baseRevision with conflict and keeps the stored revision', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0042');
		const markdown = before.markdown.replace(
			'Purpose {#purpose required}\n\n## Scope',
			'Purpose {#purpose required}\nIsolate module M2.\n\n## Scope',
		);
		const saved = await api.saveDocument('DOC-0042', markdown, before.revision);
		expect(saved.revision).toBe('B');
		await expectCode(api.saveDocument('DOC-0042', saved.markdown, before.revision), 'conflict', 'changed since load');
		// The failed save must not have bumped the revision or added a revision entry.
		expect((await api.getDocument('DOC-0042')).revision).toBe('B');
		expect((await api.listRevisions('DOC-0042')).map((item) => item.revision)).toEqual(['A', 'B']);
	});

	it('saveDocument succeeds with an advisory notice while an open handover points at another user', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0042');
		const markdown = before.markdown.replace(
			'Purpose {#purpose required}\n\n## Scope',
			'Purpose {#purpose required}\nIsolate module M2.\n\n## Scope',
		);
		await api.createHandover({
			documentId: 'DOC-0042',
			kind: 'continue',
			toId: 'u-tor',
			note: 'take it',
			expectation: 'done',
		});
		const saved = await api.saveDocument('DOC-0042', markdown, before.revision);
		expect(saved.revision).toBe('B');
		expect(saved.notice).toContain('handed over');
		expect((await api.listRevisions('DOC-0042'))[1]?.byId).toBe('u-ola');
		// The handover is untouched by the save.
		expect((await api.listHandovers('DOC-0042')).filter((item) => item.state === 'open')).toHaveLength(1);
	});

	it('rejects a second checklist promote with conflict and creates no extra task', async () => {
		const api = createEpciDataService(instant);
		const first = await api.promoteChecklistItem('DOC-0051', 'c3');
		expect((await api.listTasks()).filter((task) => task.source.id === 'DOC-0051#c3')).toHaveLength(1);
		await expectCode(api.promoteChecklistItem('DOC-0051', 'c3'), 'conflict', 'already promoted');
		const tasks = (await api.listTasks()).filter((task) => task.source.id === 'DOC-0051#c3');
		expect(tasks).toHaveLength(1);
		expect(tasks[0]?.id).toBe(first.id);
	});

	it('rejects a second worksheet promote with conflict and creates no extra task', async () => {
		const api = createEpciDataService(instant);
		const first = await api.promoteWorksheetRow('DOC-0060', 'r1');
		await expectCode(api.promoteWorksheetRow('DOC-0060', 'r1'), 'conflict', 'already promoted');
		const tasks = (await api.listTasks()).filter((task) => task.source.id === 'DOC-0060#r1');
		expect(tasks).toHaveLength(1);
		expect(tasks[0]?.id).toBe(first.id);
	});

	it('rejects a double freeze with conflict and does not duplicate budgeted tasks', async () => {
		const api = createEpciDataService(instant);
		const frozen = await api.freezeEstimate('est-v1');
		expect(frozen.frozen).toBe(true);
		const tasksAfterFirst = (await api.listTasks()).filter((task) => task.source.type === 'estimate_line');
		await expectCode(api.freezeEstimate('est-v1'), 'conflict', 'already frozen');
		const tasksAfterSecond = (await api.listTasks()).filter((task) => task.source.type === 'estimate_line');
		expect(tasksAfterSecond).toHaveLength(tasksAfterFirst.length);
		// Editing a frozen estimate is also a conflict.
		await expectCode(
			api.saveEstimateLine('est-v1', {
				id: 'est-late',
				projectId: 'proj-alfa',
				activityTypeId: 'act-disc-process-mto',
				disciplineId: 'disc-process',
				unitId: 'unit-mto',
				normHours: 1,
				mode: 'new',
			}),
			'conflict',
			'frozen',
		);
	});

	it('rejects publish while unmapped terms remain (invalid) and keeps version 0', async () => {
		const api = createEpciDataService(instant);
		expect((await api.listUnmappedTerms()).length).toBeGreaterThan(0);
		await expectCode(api.publishCompanyData('too early'), 'invalid', 'unmapped terms remain');
		for (const term of await api.listUnmappedTerms()) {
			await api.mapTerm(term.id, term.suggestion?.kind ?? term.family);
		}
		const data = await api.publishCompanyData('Onboarding v1');
		expect(data.version).toBe(1);
	});

	it('rejects publish without approver rights (forbidden) after terms are mapped', async () => {
		const api = createEpciDataService(instant);
		for (const term of await api.listUnmappedTerms()) {
			await api.mapTerm(term.id, term.suggestion?.kind ?? term.family);
		}
		await api.switchUser('u-kari');
		await expectCode(api.publishCompanyData('nope'), 'forbidden', 'approver role required');
	});

	it('decideProposal reject applies nothing: no tasks, no deliverables, finding stays open', async () => {
		const api = createEpciDataService(instant);
		const tasksBefore = await api.listTasks();
		const deliverablesBefore = await api.listDeliverables();
		const findingsBefore = await api.listFindings();
		const decided = await api.decideProposal('prop-finding-1', 'reject');
		expect(decided.state).toBe('rejected');
		expect(await api.listTasks()).toEqual(tasksBefore);
		expect(await api.listDeliverables()).toEqual(deliverablesBefore);
		const findingsAfter = await api.listFindings();
		expect(findingsAfter.find((item) => item.id === 'finding-1')?.state).toBe('open');
		expect(findingsAfter).toEqual(findingsBefore);
		// A rejected proposal cannot be decided again.
		await expectCode(api.decideProposal('prop-finding-1', 'accept'), 'invalid', 'not pending');
	});

	it('rejects an unknown proposal decision (invalid)', async () => {
		const api = createEpciDataService(instant);
		await expectCode(api.decideProposal('prop-finding-1', 'maybe' as 'accept'), 'invalid', 'unknown proposal decision');
	});
});
