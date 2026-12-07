import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';
import { DETECT_FINDINGS_PROPOSAL } from './seed/agent/detect_findings';
import { SEED_DELIVERABLES, SEED_TASKS } from './seed/workData';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

describe('epci findings', () => {
	it('seeds the three findings with their fix proposals', async () => {
		const api = createEpciDataService(instant);
		const findings = await api.listFindings();
		expect(findings.map((item) => item.id)).toEqual(['finding-1', 'finding-2', 'finding-3']);
		expect(findings.every((item) => item.state === 'open')).toBe(true);
		expect(findings.every((item) => item.proposalId)).toBe(true);
		expect(
			findings.every((item) => item.title.length > 0 && item.evidence.length > 0 && item.objectRefs.length > 0),
		).toBe(true);
		expect(findings.find((item) => item.id === 'finding-1')).toMatchObject({
			monitorId: 'late-hold-point',
			objectRefs: ['DOC-0051'],
			state: 'open',
		});
		expect((await api.listFindings('proj-alfa')).length).toBe(3);
		expect(await api.listFindings('proj-other')).toEqual([]);

		const canned = DETECT_FINDINGS_PROPOSAL;
		expect(canned.changes.map((change) => change.patch.id)).toEqual(['finding-1', 'finding-2', 'finding-3']);
		expect(canned.changes.every((change) => typeof change.patch.title === 'string')).toBe(true);

		const proposal = await api.getProposal('prop-finding-2');
		expect(proposal).toMatchObject({ findingId: 'finding-2', state: 'pending' });
		expect(proposal.changes[0]).toMatchObject({ op: 'create', objectType: 'deliverable' });
		await expect(api.getProposal('prop-nope')).rejects.toMatchObject({
			code: 'not_found',
			message: 'missing proposal',
		});
	});

	it('accepting finding 2 creates a datasheet deliverable placeholder and resolves the finding', async () => {
		const api = createEpciDataService(instant);
		const decided = await api.decideProposal('prop-finding-2', 'accept');
		expect(decided.state).toBe('accepted');

		const before = SEED_DELIVERABLES.length;
		const deliverables = await api.listDeliverables();
		expect(deliverables).toHaveLength(before + 1);
		const created = deliverables[deliverables.length - 1]!;
		expect(created).toMatchObject({ kind: 'datasheet', status: 'placeholder', title: 'Datasheet 20-I-301' });

		const findings = await api.listFindings();
		expect(findings.find((item) => item.id === 'finding-2')?.state).toBe('resolved');

		const audit = await api.listAudit(created.id);
		expect(audit.map((entry) => entry.action)).toEqual(['create_deliverable']);
		expect(audit[0]?.byAgent).toBe(true);

		await expect(api.decideProposal('prop-finding-2', 'accept')).rejects.toMatchObject({
			code: 'invalid',
			message: 'proposal is not pending',
		});
	});

	it('accepting a task proposal creates the task through the normal store', async () => {
		const api = createEpciDataService(instant);
		await api.decideProposal('prop-finding-1', 'accept');
		const tasks = await api.listTasks();
		expect(tasks).toHaveLength(SEED_TASKS.length + 1);
		const created = tasks[tasks.length - 1]!;
		expect(created).toMatchObject({
			title: 'Move hold point c10 before spool SP-201 torque',
			source: { type: 'manual', id: 'prop-finding-1' },
		});
		expect(created.discipline).toBe('Process');
		const audit = await api.listAudit(created.id);
		expect(audit[0]).toMatchObject({ action: 'create_task', byAgent: true });
		expect((await api.listFindings()).find((item) => item.id === 'finding-1')?.state).toBe('resolved');
	});

	it('dismisses a finding with a reason', async () => {
		const api = createEpciDataService(instant);
		const dismissed = await api.dismissFinding('finding-3', 'Mapped by hand in the norm library');
		expect(dismissed).toMatchObject({ state: 'dismissed' });
		const audit = await api.listAudit('finding-3');
		expect(audit.map((entry) => entry.action)).toEqual(['dismiss_finding']);
		expect(audit[0]?.note).toBe('Mapped by hand in the norm library');

		await expect(api.dismissFinding('finding-3', 'again')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.dismissFinding('finding-nope', 'reason')).rejects.toMatchObject({
			code: 'not_found',
			message: 'missing finding',
		});
		await expect(api.dismissFinding('finding-1', '  ')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('rejecting a proposal applies nothing', async () => {
		const api = createEpciDataService(instant);
		const decided = await api.decideProposal('prop-finding-3', 'reject');
		expect(decided.state).toBe('rejected');
		expect((await api.listTasks()).length).toBe(SEED_TASKS.length);
		expect((await api.listDeliverables()).length).toBe(SEED_DELIVERABLES.length);
		expect((await api.listFindings()).find((item) => item.id === 'finding-3')?.state).toBe('open');
		const audit = await api.listAudit('prop-finding-3');
		expect(audit.map((entry) => entry.action)).toEqual(['reject_proposal']);
		expect(audit[0]?.byAgent).toBeUndefined();
		await expect(api.decideProposal('prop-finding-3', 'maybe' as 'accept')).rejects.toMatchObject({
			code: 'invalid',
			message: expect.stringContaining('proposal is not pending'),
		});
	});

	it('resets findings, proposals and deliverables with demo data', async () => {
		const api = createEpciDataService(instant);
		await api.decideProposal('prop-finding-2', 'accept');
		await api.resetDemoData();
		expect((await api.listFindings()).every((item) => item.state === 'open')).toBe(true);
		expect((await api.getProposal('prop-finding-2')).state).toBe('pending');
		expect((await api.listDeliverables()).length).toBe(SEED_DELIVERABLES.length);
		expect((await api.listTasks()).length).toBe(SEED_TASKS.length);
	});
});
