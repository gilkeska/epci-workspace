import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

function hoursOf(
	comp: Awaited<ReturnType<ReturnType<typeof createEpciDataService>['computeEstimate']>>,
	lineId: string,
) {
	return comp.lines.find((item) => item.lineId === lineId)?.hours ?? 0;
}

describe('epci estimate', () => {
	it('seeds the estimate from the seed module and rejects unknown ids', async () => {
		const api = createEpciDataService(instant);
		const estimate = await api.getEstimate('proj-alfa');
		expect(estimate.id).toBe('est-v1');
		expect(estimate.lines).toHaveLength(30);
		expect(estimate.frozen).toBe(false);
		expect(estimate.normLibraryVersion).toBe(0);
		await expect(api.getEstimate('nope')).rejects.toMatchObject({ code: 'not_found', message: 'missing estimate' });
		// copy semantics: mutating the result does not change the store
		if (estimate.lines[0]) estimate.lines[0].quantity = -999;
		const again = await api.getEstimate('proj-alfa');
		expect(again.lines[0]?.quantity).not.toBe(-999);
	});

	it('computes hours from norms honouring mode, quantityMod and rates-only lines', async () => {
		const api = createEpciDataService(instant);
		const comp = await api.computeEstimate('est-v1');
		// MTO normNew=20, normMod=12; seed process line qty=42 mode=modification -> 42*12
		expect(hoursOf(comp, 'est-process-1')).toBe(504);
		// fire-water medium has only normNew=90, no normMod -> falls back to normNew
		expect(hoursOf(comp, 'est-safety-1')).toBe(90);
		// rates-only line (no quantity) bills its fixed normHours
		expect(hoursOf(comp, 'est-process-5')).toBe(16);
		// quantity split across new and modification norms
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-split',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			quantity: 10,
			quantityMod: 5,
			normHours: 999,
			mode: 'new',
		});
		const split = await api.computeEstimate('est-v1');
		expect(hoursOf(split, 'est-test-split')).toBe(10 * 20 + 5 * 12);
		// upsert edits the same line instead of duplicating it
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-split',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			quantity: 1,
			normHours: 10,
			mode: 'new',
		});
		expect((await api.getEstimate('proj-alfa')).lines.filter((item) => item.id === 'est-test-split')).toHaveLength(1);
		expect(hoursOf(await api.computeEstimate('est-v1'), 'est-test-split')).toBe(20);
	});

	it('computes percent lines last against deliverable and total bases', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-asbuilt',
			projectId: 'proj-alfa',
			activityTypeId: 'act-asbuilt',
			disciplineId: 'disc-process',
			unitId: 'unit-percent',
			normHours: 0,
			mode: 'modification',
		});
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-lci',
			projectId: 'proj-alfa',
			activityTypeId: 'act-lci-a',
			disciplineId: 'disc-completion',
			unitId: 'unit-percent',
			normHours: 0,
			mode: 'modification',
		});
		const comp = await api.computeEstimate('est-v1');
		// deliverable basis: piping 3D 14*10 + instrument 3D 6*6 + safety fw-m 1*90 + safety fw-s 2*48
		const deliverableBasis = 140 + 36 + 90 + 96;
		expect(hoursOf(comp, 'est-test-asbuilt')).toBeCloseTo((10 / 100) * deliverableBasis, 10);
		// total_engineering basis: all non-percent lines, percent lines excluded from their own basis
		const nonPercentTotal = comp.totalHours - hoursOf(comp, 'est-test-asbuilt') - hoursOf(comp, 'est-test-lci');
		expect(hoursOf(comp, 'est-test-lci')).toBeCloseTo((1.5 / 100) * nonPercentTotal, 10);
		expect(nonPercentTotal).toBeGreaterThan(hoursOf(comp, 'est-process-1'));
	});

	it('skips lines that are not included and totals per discipline and block', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-excluded',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			quantity: 100,
			normHours: 10,
			mode: 'new',
			included: false,
		});
		const comp = await api.computeEstimate('est-v1');
		expect(hoursOf(comp, 'est-test-excluded')).toBe(0);
		expect(comp.totalHours).toBeCloseTo(
			comp.lines.filter((item) => item.lineId !== 'est-test-excluded').reduce((sum, item) => sum + item.hours, 0),
			10,
		);
		// process total must not contain the excluded 100*20=2000 hours
		expect(comp.perDiscipline['disc-process']).toBeLessThan(5000);
		// fw-m 90 + fw-s 2*48 + mto 9*12 + survey-prep 2*14 + two rates-only 12 + 10
		expect(comp.perDiscipline['disc-safety']).toBe(90 + 96 + 9 * 12 + 2 * 14 + 12 + 10);
		expect(Object.keys(comp.perBlock)).toEqual(expect.arrayContaining(['engineering', 'inquiry_po', 'supplier_docs']));
		expect(Object.values(comp.perBlock).reduce((sum, value) => sum + value, 0)).toBeCloseTo(comp.totalHours, 10);
		expect(Object.values(comp.perDiscipline).reduce((sum, value) => sum + value, 0)).toBeCloseTo(comp.totalHours, 10);
	});

	it('freezing blocks edits and writes one budgeted task per line', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-test-excluded',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			quantity: 100,
			normHours: 10,
			mode: 'new',
			included: false,
		});
		const comp = await api.computeEstimate('est-v1');
		const frozen = await api.freezeEstimate('est-v1');
		expect(frozen.frozen).toBe(true);
		expect(frozen.normLibraryVersion).toBe(1);
		expect((await api.listAudit('est-v1')).map((entry) => entry.action)).toContain('freeze_estimate');

		const tasks = (await api.listTasks()).filter((task) => task.source.type === 'estimate_line');
		const included = frozen.lines.filter((line) => line.included !== false);
		expect(tasks).toHaveLength(included.length);
		for (const line of included) {
			const task = tasks.find((item) => item.source.id === `est-v1#${line.id}`);
			expect(task).toBeDefined();
			expect(task?.budgetHours).toBeCloseTo(hoursOf(comp, line.id), 10);
			expect(task?.source).toEqual({ type: 'estimate_line', id: `est-v1#${line.id}` });
			expect(task?.status).toBe('open');
		}
		expect(tasks.find((item) => item.source.id === 'est-v1#est-test-excluded')).toBeUndefined();
		const pipingTask = tasks.find((item) => item.source.id === 'est-v1#est-piping-1');
		expect(pipingTask).toMatchObject({ discipline: 'Piping', title: '3D modelling', budgetHours: 140 });

		await expect(
			api.saveEstimateLine('est-v1', {
				id: 'est-test-late',
				projectId: 'proj-alfa',
				activityTypeId: 'act-disc-process-mto',
				disciplineId: 'disc-process',
				unitId: 'unit-mto',
				quantity: 1,
				normHours: 10,
				mode: 'new',
			}),
		).rejects.toMatchObject({ code: 'conflict', message: 'estimate is frozen' });
		await expect(api.freezeEstimate('est-v1')).rejects.toMatchObject({ code: 'conflict' });
	});

	it('validates saved estimate lines', async () => {
		const api = createEpciDataService(instant);
		const base = {
			id: 'est-test-invalid',
			projectId: 'proj-alfa',
			activityTypeId: 'act-disc-process-mto',
			disciplineId: 'disc-process',
			unitId: 'unit-mto',
			normHours: 10,
			mode: 'new' as const,
		};
		await expect(api.saveEstimateLine('est-v1', { ...base, id: '  ' })).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.saveEstimateLine('est-v1', { ...base, activityTypeId: '' })).rejects.toMatchObject({
			code: 'invalid',
		});
		await expect(api.saveEstimateLine('est-v1', { ...base, activityTypeId: 'act-nope' })).rejects.toMatchObject({
			code: 'invalid',
			message: 'unknown activity type',
		});
		await expect(api.saveEstimateLine('est-v1', { ...base, mode: 'weird' as 'new' })).rejects.toMatchObject({
			code: 'invalid',
		});
		await expect(api.saveEstimateLine('nope', { ...base, mode: 'new' })).rejects.toMatchObject({ code: 'not_found' });
	});
});
