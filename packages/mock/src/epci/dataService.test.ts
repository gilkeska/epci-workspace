import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';
import { DISCIPLINES_V0 } from './seed/company-v0';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

describe('epci data service', () => {
	it('returns copies and records a user switch', async () => {
		const api = createEpciDataService(instant);
		const first = await api.listUsers();
		first[0]!.name = 'Changed';
		const second = await api.listUsers();
		expect(second[0]?.name).toBe('Ola Berg');
		await api.switchUser('u-kari');
		expect((await api.getCurrentUser()).id).toBe('u-kari');
		expect((await api.listAudit('session')).map((entry) => entry.action)).toEqual(['switch_user']);
	});

	it('keeps the v0 duplicate discipline code and clears a mapped term', async () => {
		const api = createEpciDataService(instant);
		const v0 = await api.getVocabularies(0);
		const shared = v0.disciplines.filter((item) => item.code === 'KZ');
		expect(shared.map((item) => item.name).sort()).toEqual(['Completion', 'Construction method']);
		expect(DISCIPLINES_V0.filter((item) => item.code === 'KZ')).toHaveLength(2);
		const v1 = await api.getVocabularies(1);
		expect(v1.disciplines.find((item) => item.name === 'Completion')?.code).toBe('KY');
		expect((await api.getNormLibrary(1)).activityTypes.length).toBeGreaterThanOrEqual(40);
		await api.mapTerm('um-1', 'per_deliverable');
		expect((await api.listUnmappedTerms()).some((item) => item.id === 'um-1')).toBe(false);
	});

	it('resets demo data', async () => {
		const api = createEpciDataService(instant);
		await api.switchUser('u-kari');
		await api.resetDemoData();
		expect((await api.getCurrentUser()).id).toBe('u-ola');
	});
});

describe('epci documents', () => {
	it('seeds the five §9 documents with owners and statuses', async () => {
		const api = createEpciDataService(instant);
		const list = await api.listDocuments();
		expect(list.map((item) => item.id).sort()).toEqual(['DOC-0007', 'DOC-0042', 'DOC-0051', 'DOC-0060', 'DOC-0071']);
		expect(list.every((item) => !('markdown' in item))).toBe(true);
		const doc = await api.getDocument('DOC-0042');
		expect(doc).toMatchObject({
			revision: 'A',
			statusId: 'st-draft',
			ownerId: 'u-ola',
			title: expect.stringContaining('M2'),
		});
		const issued = await api.getDocument('DOC-0007');
		expect(issued.statusId).toBe('st-issued');
	});

	it('lints seeded documents against their type rules', async () => {
		const api = createEpciDataService(instant);
		const doc = await api.getDocument('DOC-0042');
		const checks = doc.lint.map((item) => item.ruleId);
		expect(checks).toContain('required-filled');
		expect(checks).toContain('no-decisions');
		expect(checks).toContain('no-questions');
		expect(checks).not.toContain('refs-ok');
		expect(doc.lint.every((item) => item.severity === 'error')).toBe(true);

		const hazop = await api.getDocument('DOC-0060');
		expect(hazop.lint).toHaveLength(1);
		expect(hazop.lint[0]).toMatchObject({ ruleId: 'row-owners', rowId: 'r6' });

		const requisition = await api.getDocument('DOC-0071');
		expect(requisition.lint.map((item) => item.ruleId)).toEqual(['no-questions']);
	});

	it('creates documents from type templates with fresh ids', async () => {
		const api = createEpciDataService(instant);
		const types = await api.listDocumentTypes();
		expect(types.map((item) => item.id)).toContain('shutdown-isolation-procedure');
		const created = await api.createDocument('proj-alfa', 'design-basis', 'New design basis');
		expect(created.id).toMatch(/^DOC-/);
		expect(created).toMatchObject({ revision: 'A', statusId: 'st-draft', ownerId: 'u-ola', title: 'New design basis' });
		expect(created.markdown).toContain(`id: ${created.id}`);
		expect(created.markdown).toContain('title: New design basis');
		const list = await api.listDocuments();
		expect(list.some((item) => item.id === created.id)).toBe(true);
		await expect(api.createDocument('proj-alfa', 'nope', 'Title')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.createDocument('proj-alfa', 'design-basis', '  ')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('saves with optimistic concurrency and keeps revisions', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0042');
		const markdown = before.markdown.replace(
			'Purpose {#purpose required}\n\n## Scope',
			'Purpose {#purpose required}\nIsolate module M2.\n\n## Scope',
		);
		const saved = await api.saveDocument('DOC-0042', markdown, 'A');
		expect(saved.revision).toBe('B');
		expect(saved.markdown).toContain('Isolate module M2.');
		expect(saved.markdown).toContain('revision: B');
		expect(saved.notice).toBeUndefined();
		const revisions = await api.listRevisions('DOC-0042');
		expect(revisions.map((item) => item.revision)).toEqual(['A', 'B']);
		expect(revisions[1]?.byId).toBe('u-ola');
		const audit = await api.listAudit('DOC-0042');
		expect(audit.map((entry) => entry.action)).toContain('save_document');

		await expect(api.saveDocument('DOC-0042', saved.markdown, 'A')).rejects.toMatchObject({ code: 'conflict' });
		await expect(api.getDocument('DOC-9999')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.saveDocument('DOC-0042', 'not markdown', 'B')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.saveDocument('DOC-0051', saved.markdown, 'A')).rejects.toMatchObject({ code: 'invalid' });
	});
});

describe('epci handovers', () => {
	const handoverInput = {
		documentId: 'DOC-0042',
		kind: 'continue' as const,
		toId: 'u-tor',
		note: 'Please finish the isolation steps',
		expectation: 'Ready for review',
	};

	it('creates and lists handovers with a context pack', async () => {
		const api = createEpciDataService(instant);
		const created = await api.createHandover(handoverInput);
		expect(created).toMatchObject({
			documentId: 'DOC-0042',
			projectId: 'proj-alfa',
			kind: 'continue',
			fromId: 'u-ola',
			toId: 'u-tor',
			note: 'Please finish the isolation steps',
			expectation: 'Ready for review',
			state: 'open',
		});
		expect(created.contextPack.state).toBe('Draft');
		expect(created.contextPack.openQuestions.length).toBeGreaterThan(0);
		expect(created.contextPack.changedSinceLastIssue).toEqual([]);
		await expect(api.listHandovers()).resolves.toHaveLength(1);
		expect((await api.listHandovers('DOC-0042')).map((item) => item.id)).toEqual([created.id]);
		expect(await api.listHandovers('DOC-0051')).toEqual([]);
		expect((await api.listAudit(created.id)).map((entry) => entry.action)).toEqual(['create_handover']);
		await expect(api.buildContextPack('DOC-9999')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.createHandover({ ...handoverInput, documentId: 'DOC-9999' })).rejects.toMatchObject({
			code: 'not_found',
		});
		await expect(api.createHandover({ ...handoverInput, toId: 'u-nobody' })).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.createHandover({ ...handoverInput, kind: '  ' })).rejects.toMatchObject({ code: 'invalid' });
	});

	it('reflects open questions, sources and revisions after a save', async () => {
		const api = createEpciDataService(instant);
		const issued = await api.buildContextPack('DOC-0007');
		expect(issued.state).toBe('Issued');
		expect(issued.openQuestions).toEqual([]);
		expect(issued.sources).toEqual(['Havbris Energy letter 2026-04-02', 'NORSOK P-100 ed. 2019', 'IEC 60079-10-1']);
		expect(issued.changedSinceLastIssue).toEqual([]);

		const before = await api.getDocument('DOC-0042');
		const pack = await api.buildContextPack('DOC-0042');
		expect(pack.state).toBe('Draft');
		expect(pack.openQuestions.length).toBeGreaterThan(0);
		expect(new Set(pack.openQuestions).size).toBe(pack.openQuestions.length);
		const markdown = before.markdown.replace(
			'Purpose {#purpose required}\n\n## Scope',
			'Purpose {#purpose required}\nIsolate module M2.\n\n## Scope',
		);
		await api.saveDocument('DOC-0042', markdown, before.revision);
		const after = await api.buildContextPack('DOC-0042');
		expect(after.state).toBe('Draft');
		expect(after.openQuestions.length).toBeGreaterThan(0);
		expect(after.changedSinceLastIssue).toEqual([]);
	});

	it('accept sets the whole-document owner and records audit', async () => {
		const api = createEpciDataService(instant);
		const created = await api.createHandover(handoverInput);
		await api.switchUser('u-tor');
		const accepted = await api.respondHandover(created.id, 'accept');
		expect(accepted.state).toBe('accepted');
		expect((await api.getDocument('DOC-0042')).ownerId).toBe('u-tor');
		expect((await api.listAudit(created.id)).map((entry) => entry.action)).toEqual([
			'create_handover',
			'respond_handover',
		]);
		expect((await api.listAudit('DOC-0042')).map((entry) => entry.action)).toContain('accept_handover');
	});

	it('decline and done do not move ownership', async () => {
		const api = createEpciDataService(instant);
		const declined = await api.createHandover(handoverInput);
		const done = await api.createHandover({ ...handoverInput, documentId: 'DOC-0051' });
		await api.switchUser('u-tor');
		expect((await api.respondHandover(declined.id, 'decline')).state).toBe('declined');
		expect((await api.respondHandover(done.id, 'done')).state).toBe('done');
		expect((await api.getDocument('DOC-0042')).ownerId).toBe('u-ola');
		expect((await api.getDocument('DOC-0051')).ownerId).toBe('u-tor');
		await expect(api.respondHandover(declined.id, 'accept')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('only the recipient may respond', async () => {
		const api = createEpciDataService(instant);
		const created = await api.createHandover(handoverInput);
		await expect(api.respondHandover(created.id, 'accept')).rejects.toMatchObject({ code: 'forbidden' });
		await expect(api.respondHandover(created.id, 'done')).rejects.toMatchObject({ code: 'forbidden' });
		await expect(api.respondHandover('handover-9999', 'accept')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.respondHandover(created.id, 'maybe' as 'accept')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('the sender may decline their own still-open handover (recall)', async () => {
		const api = createEpciDataService(instant);
		const created = await api.createHandover(handoverInput);
		// Sender is u-ola (default); declining their own handover recalls it.
		const recalled = await api.respondHandover(created.id, 'decline');
		expect(recalled.state).toBe('recalled');
		expect((await api.listAudit(created.id)).map((entry) => entry.action)).toContain('recall_handover');
		// Once recalled, the recipient can no longer respond.
		await api.switchUser('u-tor');
		await expect(api.respondHandover(created.id, 'accept')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('saves while an open handover points elsewhere with an advisory notice', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0042');
		const markdown = before.markdown.replace(
			'Purpose {#purpose required}\n\n## Scope',
			'Purpose {#purpose required}\nIsolate module M2.\n\n## Scope',
		);
		const created = await api.createHandover(handoverInput);
		const saved = await api.saveDocument('DOC-0042', markdown, before.revision);
		expect(saved.revision).toBe('B');
		expect(saved.notice).toContain('handed over');
		expect(saved.notice).toContain('keep editing');
		expect((await api.listRevisions('DOC-0042'))[1]?.byId).toBe('u-ola');
		await api.switchUser('u-tor');
		const resaved = await api.saveDocument('DOC-0042', saved.markdown, saved.revision);
		expect(resaved.revision).toBe('C');
		// u-tor is now the current editor (no outbound handover) but is still
		// not the owner, so the ownership notice fires instead.
		expect(resaved.notice).toContain('not the owner');
		await api.respondHandover(created.id, 'decline');
		await api.switchUser('u-ola');
		const doc = await api.getDocument('DOC-0042');
		// Owner is still u-ola (decline does not move ownership), no open
		// handover anymore: a plain save with no notice.
		const last = await api.saveDocument('DOC-0042', doc.markdown, doc.revision);
		expect(last.revision).toBe('D');
		expect(last.notice).toBeUndefined();
	});

	it('accepts free-text handover kinds and rejects only an empty kind', async () => {
		const api = createEpciDataService(instant);
		const other = await api.createHandover({ ...handoverInput, kind: 'other' });
		expect(other.kind).toBe('other');
		const custom = await api.createHandover({ ...handoverInput, documentId: 'DOC-0051', kind: 'custom pack' });
		expect(custom.kind).toBe('custom pack');
		await expect(api.createHandover({ ...handoverInput, kind: '   ' })).rejects.toMatchObject({ code: 'invalid' });
	});
});

describe('epci checklist/worksheet/release', () => {
	it('promotes a checklist item to a task and writes the task id back', async () => {
		const api = createEpciDataService(instant);
		const task = await api.promoteChecklistItem('DOC-0051', 'c3');
		expect(task).toMatchObject({
			projectId: 'proj-alfa',
			title: 'Work pack printed and available at the job site',
			source: { type: 'checklist_item', id: 'DOC-0051#c3' },
			status: 'open',
		});
		expect(task.id).toMatch(/^task-/);
		expect(task.discipline).toBe('Construction method');
		const doc = await api.getDocument('DOC-0051');
		expect(doc.revision).toBe('B');
		expect(doc.markdown).toContain(`task=${task.id}`);
		expect((await api.listAudit('DOC-0051')).map((entry) => entry.action)).toContain('promote_checklist_item');
		expect((await api.listAudit(task.id)).map((entry) => entry.action)).toEqual(['create_task']);
		await expect(api.promoteChecklistItem('DOC-0051', 'c3')).rejects.toMatchObject({ code: 'conflict' });
		await expect(api.promoteChecklistItem('DOC-0051', 'nope')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.promoteChecklistItem('DOC-9999', 'c3')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.promoteChecklistItem('DOC-0042', 'c3')).rejects.toMatchObject({ code: 'not_found' });
	});

	it('maps role case-insensitively and falls back to unassigned', async () => {
		const api = createEpciDataService(instant);
		// c1 role=process matches Process discipline -> Kari (role-process)
		const assigned = await api.promoteChecklistItem('DOC-0051', 'c1');
		expect(assigned.discipline).toBe('Process');
		expect(assigned.assignee).toBe('u-kari');
		expect(assigned.assigned).toBe(true);
		// c2 role=hse matches no discipline -> unassigned fallback
		const unassigned = await api.promoteChecklistItem('DOC-0051', 'c2');
		expect(unassigned.discipline).toBe('');
		expect(unassigned.assignee).toBe('');
		expect(unassigned.assigned).toBe(false);
	});

	it('blocks promotion while an open handover points elsewhere', async () => {
		const api = createEpciDataService(instant);
		await api.createHandover({
			documentId: 'DOC-0051',
			kind: 'continue',
			toId: 'u-tor',
			note: 'take it',
			expectation: 'done',
		});
		await expect(api.promoteChecklistItem('DOC-0051', 'c3')).rejects.toMatchObject({ code: 'forbidden' });
	});

	it('starts a checklist run by copying template markdown to a new id', async () => {
		const api = createEpciDataService(instant);
		const run = await api.startChecklistRun('DOC-0051');
		expect(run.id).not.toBe('DOC-0051');
		expect(run.id).toMatch(/^DOC-/);
		expect(run.revision).toBe('A');
		expect(run.statusId).toBe('st-draft');
		expect(run.ownerId).toBe('u-ola');
		expect(run.markdown).toContain(`id: ${run.id}`);
		expect(run.markdown).toContain('Work pack printed and available at the job site');
		expect((await api.listDocuments()).some((item) => item.id === run.id)).toBe(true);
		expect((await api.listAudit(run.id)).map((entry) => entry.action)).toEqual(['start_checklist_run']);
		await expect(api.startChecklistRun('DOC-9999')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.startChecklistRun('DOC-0042')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.startChecklistRun('DOC-0060')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('promotes a worksheet recommendation row to a task', async () => {
		const api = createEpciDataService(instant);
		const task = await api.promoteWorksheetRow('DOC-0060', 'r1');
		expect(task).toMatchObject({
			projectId: 'proj-alfa',
			title: 'Add LAL on suction',
			source: { type: 'worksheet_row', id: 'DOC-0060#r1' },
			status: 'open',
		});
		expect(task.discipline).toBe('Process');
		expect(task.assignee).toBe('u-kari');
		expect(task.assigned).toBe(true);
		expect((await api.listAudit('DOC-0060')).map((entry) => entry.action)).toContain('promote_worksheet_row');
		await expect(api.promoteWorksheetRow('DOC-0060', 'r1')).rejects.toMatchObject({ code: 'conflict' });
		await expect(api.promoteWorksheetRow('DOC-0060', 'nope')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.promoteWorksheetRow('DOC-9999', 'r1')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.promoteWorksheetRow('DOC-0042', 'r1')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('rejects estimate_line promotion with a clear invalid error', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0060');
		const markdown = before.markdown.replace(
			'  - { id: recommendation, label: Recommendation, type: text }',
			'  - { id: recommendation, label: Recommendation, type: text, promotes: estimate_line }',
		);
		await api.saveDocument('DOC-0060', markdown, before.revision);
		await expect(api.promoteWorksheetRow('DOC-0060', 'r1')).rejects.toMatchObject({
			code: 'invalid',
			message: expect.stringContaining('estimate_line'),
		});
	});

	it('checkRelease requires every section state=ready and clean lint', async () => {
		const api = createEpciDataService(instant);
		const check = await api.checkRelease('DOC-0071');
		expect(check.ready).toBe(false);
		expect(check.conditions.filter((c) => c.id.startsWith('section:')).map((c) => c.satisfied)).toEqual([
			true,
			true,
			false,
			false,
			false,
		]);
		expect(check.conditions.find((c) => c.id === 'lint-clean')?.satisfied).toBe(false);
		expect(check.lint.map((item) => item.ruleId)).toContain('no-questions');
		await expect(api.checkRelease('DOC-9999')).rejects.toMatchObject({ code: 'not_found' });

		const ready = await api.checkRelease('DOC-0007');
		expect(ready.ready).toBe(false);
		expect(ready.conditions.find((c) => c.id === 'lint-clean')?.satisfied).toBe(true);
		expect(ready.conditions.filter((c) => c.id.startsWith('section:')).every((c) => !c.satisfied)).toBe(true);
	});

	it('saves with an advisory notice when the editor is not the owner', async () => {
		const api = createEpciDataService(instant);
		// DOC-0051 is owned by u-tor; default user is u-ola.
		const before = await api.getDocument('DOC-0051');
		expect(before.ownerId).toBe('u-tor');
		const saved = await api.saveDocument('DOC-0051', before.markdown, before.revision);
		expect(saved.revision).toBe('B');
		expect(saved.notice).toContain('not the owner');
		expect(saved.notice).toContain('u-tor'.length > 0 ? 'saved' : '');
		expect((await api.listRevisions('DOC-0051'))[1]?.byId).toBe('u-ola');
	});

	it('changes a non-issue status with lint warnings without an override and returns them', async () => {
		const api = createEpciDataService(instant);
		// DOC-0042 is draft with lint errors; moving to in_check must succeed.
		const result = await api.changeDocumentStatus('DOC-0042', 'st-idc');
		expect(result.document.statusId).toBe('st-idc');
		expect(result.document.revision).toBe('B');
		expect(result.document.markdown).toContain('status: Interdisciplinary check');
		expect(result.warnings.length).toBeGreaterThan(0);
		expect(result.warnings.map((item) => item.ruleId)).toContain('required-filled');
		expect((await api.listAudit('DOC-0042')).map((entry) => entry.action)).toContain('change_document_status');
		await expect(api.changeDocumentStatus('DOC-0042', 'nope')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.changeDocumentStatus('DOC-9999', 'st-idc')).rejects.toMatchObject({ code: 'not_found' });
	});

	it('requires a reason to issue with warnings and stores it on the revision and audit', async () => {
		const api = createEpciDataService(instant);
		await expect(api.changeDocumentStatus('DOC-0042', 'st-issued')).rejects.toMatchObject({ code: 'invalid' });
		expect((await api.getDocument('DOC-0042')).statusId).toBe('st-draft');
		const result = await api.changeDocumentStatus('DOC-0042', 'st-issued', {
			reason: 'Customer accepted the open items for this milestone',
		});
		expect(result.document.statusId).toBe('st-issued');
		expect(result.warnings.length).toBeGreaterThan(0);
		const revisions = await api.listRevisions('DOC-0042');
		expect(revisions[1]?.note).toBe('Customer accepted the open items for this milestone');
		const audit = await api.listAudit('DOC-0042');
		expect(audit.find((entry) => entry.action === 'change_document_status')?.note).toBe(
			'Customer accepted the open items for this milestone',
		);
	});

	it('requires a reason to approve-for-construction with warnings too', async () => {
		const api = createEpciDataService(instant);
		await expect(api.changeDocumentStatus('DOC-0042', 'st-afc')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.changeDocumentStatus('DOC-0042', 'st-afc', { reason: '  ' })).rejects.toMatchObject({
			code: 'invalid',
		});
		const result = await api.changeDocumentStatus('DOC-0042', 'st-afc', { reason: 'Early issue agreed' });
		expect(result.document.statusId).toBe('st-afc');
	});

	it('issues a lint-clean document without an override', async () => {
		const api = createEpciDataService(instant);
		const result = await api.changeDocumentStatus('DOC-0007', 'st-issued');
		expect(result.document.statusId).toBe('st-issued');
		expect(result.warnings).toEqual([]);
	});

	it('appends attestations to the document and writes audit', async () => {
		const api = createEpciDataService(instant);
		const attested = await api.attestReview('DOC-0042', {
			depth: 'full',
			sectionsReviewed: ['purpose', 'scope'],
			note: 'Checked against M2 scope',
		});
		expect(attested.reviews).toHaveLength(1);
		expect(attested.reviews[0]).toMatchObject({
			byId: 'u-ola',
			depth: 'full',
			sectionsReviewed: ['purpose', 'scope'],
			note: 'Checked against M2 scope',
		});
		expect(attested.reviews[0]?.id).toMatch(/^attestation-/);
		const again = await api.attestReview('DOC-0042', { depth: 'skim', sectionsReviewed: [] });
		expect(again.reviews).toHaveLength(2);
		expect(again.reviews[1]?.note).toBeUndefined();
		expect((await api.listAudit('DOC-0042')).map((entry) => entry.action)).toEqual(['attest_review', 'attest_review']);
		await expect(api.attestReview('DOC-0042', { depth: 'deep' as 'full', sectionsReviewed: [] })).rejects.toMatchObject(
			{
				code: 'invalid',
			},
		);
		await expect(api.attestReview('DOC-9999', { depth: 'skim', sectionsReviewed: [] })).rejects.toMatchObject({
			code: 'not_found',
		});
	});

	it('checkRelease is ready when all sections are state=ready and lint is clean', async () => {
		const api = createEpciDataService(instant);
		const before = await api.getDocument('DOC-0071');
		let markdown = before.markdown
			.replace(
				'## Instrumentation {#instrumentation owner=u-mina state=not_started}',
				'## Instrumentation {#instrumentation owner=u-mina state=ready}',
			)
			.replace(
				'## Electrical {#electrical owner=u-per state=not_started}',
				'## Electrical {#electrical owner=u-per state=ready}',
			)
			.replace('## Safety {#safety owner=u-ola state=not_started}', '## Safety {#safety owner=u-ola state=ready}');
		markdown = markdown.replace(
			':::open-question id=q2 owner=u-mina\nLocal or remote start for P-301 during commissioning?\n:::\n',
			'',
		);
		const saved = await api.saveDocument('DOC-0071', markdown, before.revision);
		const check = await api.checkRelease(saved.id);
		expect(check.ready).toBe(true);
		expect(check.conditions.every((c) => c.satisfied)).toBe(true);
		expect(check.lint).toEqual([]);
	});
});
