import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';
import { SEED_DELIVERABLES, SEED_TAGS, SEED_TASKS } from './seed/workData';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

describe('epci tasks', () => {
	it('seeds eight open tasks across the seven users and filters by project', async () => {
		const api = createEpciDataService(instant);
		const tasks = await api.listTasks();
		expect(tasks).toHaveLength(SEED_TASKS.length);
		expect(tasks.every((task) => task.status === 'open')).toBe(true);
		expect(new Set(tasks.map((task) => task.assignee)).size).toBeGreaterThanOrEqual(7);
		expect((await api.listTasks('proj-alfa')).length).toBe(SEED_TASKS.length);
		expect(await api.listTasks('proj-other')).toEqual([]);
	});

	it('listMyWork returns assigned tasks plus open handovers addressed to the current user', async () => {
		const api = createEpciDataService(instant);
		expect((await api.getCurrentUser()).id).toBe('u-ola');
		const mine = await api.listMyWork();
		expect(mine.every((task) => task.assignee === 'u-ola')).toBe(true);
		expect(mine.map((task) => task.id).sort()).toEqual(
			SEED_TASKS.filter((task) => task.assignee === 'u-ola')
				.map((task) => task.id)
				.sort(),
		);

		const handover = await api.createHandover({
			documentId: 'DOC-0042',
			kind: 'review',
			toId: 'u-ola',
			note: 'Review the isolation plan',
			expectation: 'Confirm F-12',
		});
		const withHandover = await api.listMyWork();
		const row = withHandover.find((task) => task.source.type === 'handover');
		expect(row).toMatchObject({
			id: handover.id,
			source: { type: 'handover', id: handover.id },
			assignee: 'u-ola',
			title: 'Review the isolation plan',
		});

		await api.switchUser('u-kari');
		const kari = await api.listMyWork();
		expect(kari.map((task) => task.id)).toContain('task-seed-2');
		expect(kari.some((task) => task.source.type === 'handover')).toBe(false);
	});

	it('updateTask applies a patch with audit and rejects missing/blank tasks', async () => {
		const api = createEpciDataService(instant);
		const updated = await api.updateTask('task-seed-1', { title: 'Approve isolation plan, rev B', status: 'done' });
		expect(updated).toMatchObject({ title: 'Approve isolation plan, rev B', status: 'done' });
		expect((await api.listTasks()).find((task) => task.id === 'task-seed-1')?.title).toBe(
			'Approve isolation plan, rev B',
		);
		expect((await api.listAudit('task-seed-1')).map((entry) => entry.action)).toContain('update_task');

		const reassigned = await api.updateTask('task-seed-1', { assignee: 'u-tor' });
		expect(reassigned).toMatchObject({ assignee: 'u-tor', assigned: true });
		const unassigned = await api.updateTask('task-seed-1', { assignee: '' });
		expect(unassigned).toMatchObject({ assignee: '', assigned: false });

		await expect(api.updateTask('task-missing', { title: 'x' })).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.updateTask('task-seed-1', { title: '  ' })).rejects.toMatchObject({ code: 'invalid' });
	});
});

describe('epci deliverables', () => {
	it('seeds fourteen deliverables across kinds and statuses and filters by project', async () => {
		const api = createEpciDataService(instant);
		const items = await api.listDeliverables();
		expect(items).toHaveLength(SEED_DELIVERABLES.length);
		expect(new Set(items.map((item) => item.kind)).size).toBeGreaterThanOrEqual(6);
		expect(new Set(items.map((item) => item.status)).size).toBeGreaterThanOrEqual(5);
		expect((await api.listDeliverables('proj-alfa')).length).toBe(SEED_DELIVERABLES.length);
		expect(await api.listDeliverables('proj-other')).toEqual([]);
	});

	it('updateDeliverable applies a patch with audit and rejects bad patches', async () => {
		const api = createEpciDataService(instant);
		const updated = await api.updateDeliverable('deliverable-seed-3', { status: 'draft', kind: 'datasheet' });
		expect(updated).toMatchObject({ status: 'draft', kind: 'datasheet' });
		expect((await api.listAudit('deliverable-seed-3')).map((entry) => entry.action)).toContain('update_deliverable');

		await expect(api.updateDeliverable('deliverable-missing', { status: 'draft' })).rejects.toMatchObject({
			code: 'not_found',
		});
		await expect(api.updateDeliverable('deliverable-seed-1', { title: '  ' })).rejects.toMatchObject({
			code: 'invalid',
		});
		await expect(api.updateDeliverable('deliverable-seed-1', { kind: 'nope' as 'drawing' })).rejects.toMatchObject({
			code: 'invalid',
		});
	});
});

describe('epci tags', () => {
	it('seeds twenty-five tags with valves, instruments, cables, equipment and relations', async () => {
		const api = createEpciDataService(instant);
		const tags = await api.listTags();
		expect(tags).toHaveLength(SEED_TAGS.length);
		expect(new Set(tags.map((tag) => tag.kind))).toEqual(new Set(['valve', 'instrument', 'cable', 'equipment']));
		expect(tags.some((tag) => tag.relations.length > 0)).toBe(true);
		const ids = new Set(tags.map((tag) => tag.id));
		expect(tags.every((tag) => tag.relations.every((rel) => ids.has(rel)))).toBe(true);
		expect((await api.listTags('proj-alfa')).length).toBe(SEED_TAGS.length);
		expect(await api.listTags('proj-other')).toEqual([]);
	});
});

describe('company data writes', () => {
	it('saveVocabulary creates a new version with a changelog entry and audit', async () => {
		const api = createEpciDataService(instant);
		const vocab = await api.getVocabularies(0);
		const saved = await api.saveVocabulary(vocab, 'Vocabulary refresh');
		expect(saved.statuses).toEqual(vocab.statuses);
		expect((await api.getVocabularies(0)).statuses).toEqual(saved.statuses);
		const audit = await api.listAudit('vocabulary');
		expect(audit.map((entry) => entry.action)).toContain('save_vocabulary');
		expect(audit[0]?.note).toBe('Vocabulary refresh');

		await expect(api.saveVocabulary(null as unknown as typeof vocab, 'x')).rejects.toMatchObject({
			code: 'invalid',
		});
	});

	it('saveNormLibrary and policy round-trip with version bumps', async () => {
		const api = createEpciDataService(instant);
		const library = await api.getNormLibrary(1);
		const savedLibrary = await api.saveNormLibrary(library, 'Norm refresh');
		expect(savedLibrary.id).toBe(library.id);
		expect((await api.getNormLibrary(1)).activityTypes.length).toBe(library.activityTypes.length);
		expect((await api.listAudit(library.id)).map((entry) => entry.action)).toContain('save_norm_library');

		await expect(api.saveNormLibrary({ ...library, id: '' }, 'x')).rejects.toMatchObject({ code: 'invalid' });
		await expect(
			api.saveNormLibrary({ ...library, activityTypes: null as unknown as typeof library.activityTypes }, 'x'),
		).rejects.toMatchObject({ code: 'invalid' });

		const policy = await api.getPolicy();
		expect(policy.reviewDefaultDepth).toBe('skim');
		const savedPolicy = await api.savePolicy({ ...policy, reviewDefaultDepth: 'full' }, 'Full review default');
		expect(savedPolicy.reviewDefaultDepth).toBe('full');
		expect((await api.getPolicy()).reviewDefaultDepth).toBe('full');
		expect((await api.listAudit(policy.id)).map((entry) => entry.action)).toContain('save_policy');

		await expect(api.savePolicy({ ...policy, reviewDefaultDepth: 'medium' as 'skim' }, 'x')).rejects.toMatchObject({
			code: 'invalid',
		});
	});

	it('parked terms publish with a note; unparked unmapped still block', async () => {
		const api = createEpciDataService(instant);
		await expect(api.publishCompanyData('early')).rejects.toMatchObject({ code: 'invalid' });

		const terms = await api.listUnmappedTerms();
		expect(terms.length).toBeGreaterThan(0);
		for (const term of terms) {
			await api.parkTerm(term.id, true);
		}
		const parked = await api.listUnmappedTerms();
		expect(parked.every((term) => term.parked)).toBe(true);

		await api.importCompanyData('sample');
		const session = await api.importCompanyData('sample');
		expect(session.parkedIds.length).toBe(terms.length);

		const data = await api.publishCompanyData('Parked publish');
		expect(data.version).toBeGreaterThan(0);
		expect(data.changelog[0]?.note).toContain('parked');

		await expect(api.parkTerm('term-missing', true)).rejects.toMatchObject({ code: 'not_found' });
	});

	it('unparking a term blocks publish again', async () => {
		const api = createEpciDataService(instant);
		const terms = await api.listUnmappedTerms();
		for (const term of terms) await api.parkTerm(term.id, true);
		await api.parkTerm(terms[0]!.id, false);
		await expect(api.publishCompanyData('still blocked')).rejects.toMatchObject({ code: 'invalid' });
	});
});

describe('compileRequisition', () => {
	it('returns filled instrumentation, electrical and safety sections', async () => {
		const api = createEpciDataService(instant);
		const result = await api.compileRequisition('DOC-0071');
		expect(result.packageDocId).toBe('DOC-0071');
		expect(result.sections.map((section) => section.sectionId).sort()).toEqual([
			'electrical',
			'instrumentation',
			'safety',
		]);
		expect(result.sections.every((section) => section.text.length > 50)).toBe(true);
		expect((await api.listAudit('DOC-0071')).map((entry) => entry.action)).toContain('compile_requisition');

		await expect(api.compileRequisition('DOC-9999')).rejects.toMatchObject({ code: 'not_found' });
	});
});
