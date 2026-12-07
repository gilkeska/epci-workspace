import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

function hoursOf(
	comp: Awaited<ReturnType<ReturnType<typeof createEpciDataService>['computeEstimate']>>,
	lineId: string,
) {
	return comp.lines.find((item) => item.lineId === lineId)?.hours ?? 0;
}

describe('estimate percent-last edge cases (gap fill)', () => {
	it('ignores quantity on a percent line: hours come from the basis only', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-percent-qty',
			projectId: 'proj-alfa',
			activityTypeId: 'act-lci-a',
			disciplineId: 'disc-completion',
			unitId: 'unit-percent',
			quantity: 1000,
			quantityMod: 500,
			normHours: 9999,
			mode: 'new',
		});
		const withQty = await api.computeEstimate('est-v1');
		// Percent lines never use quantity / normHours; they must have a finite,
		// basis-derived value, not 1000*9999 etc.
		expect(hoursOf(withQty, 'est-percent-qty')).toBeGreaterThan(0);
		expect(hoursOf(withQty, 'est-percent-qty')).toBeLessThan(withQty.totalHours);
		expect(hoursOf(withQty, 'est-percent-qty')).toBeLessThan(5000);
	});

	it('excludes an excluded percent line from the total and from its own basis', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-percent-lci',
			projectId: 'proj-alfa',
			activityTypeId: 'act-lci-a',
			disciplineId: 'disc-completion',
			unitId: 'unit-percent',
			normHours: 0,
			mode: 'modification',
		});
		const before = await api.computeEstimate('est-v1');
		const percentIds = (await api.getEstimate('proj-alfa')).lines
			.filter((line) => line.activityTypeId === 'act-lci-a')
			.map((line) => line.id);
		expect(percentIds.length).toBeGreaterThan(0);
		for (const id of percentIds) {
			const lines = (await api.getEstimate('proj-alfa')).lines;
			const line = lines.find((item) => item.id === id);
			if (!line) throw new Error(`missing estimate line ${id}`);
			await api.saveEstimateLine('est-v1', { ...line, included: false });
		}
		const after = await api.computeEstimate('est-v1');
		for (const id of percentIds) expect(hoursOf(after, id)).toBe(0);
		// Total drops by the previously computed percent hours.
		expect(after.totalHours).toBeCloseTo(
			before.totalHours - percentIds.reduce((sum, id) => sum + hoursOf(before, id), 0),
			10,
		);
	});

	it('computes a percent line against as-built deliverables only, not the full total', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-percent-asbuilt',
			projectId: 'proj-alfa',
			activityTypeId: 'act-asbuilt',
			disciplineId: 'disc-process',
			unitId: 'unit-percent',
			normHours: 0,
			mode: 'modification',
		});
		const comp = await api.computeEstimate('est-v1');
		const asBuiltIds = (await api.getEstimate('proj-alfa')).lines
			.filter((line) => line.activityTypeId === 'act-asbuilt')
			.map((line) => line.id);
		expect(asBuiltIds.length).toBeGreaterThan(0);
		for (const id of asBuiltIds) {
			const hours = hoursOf(comp, id);
			expect(hours).toBeGreaterThan(0);
			// 10% of the deliverable basis: strictly less than the 10%-of-total value.
			expect(hours).toBeLessThan(0.1 * comp.totalHours);
		}
	});

	it('total-hours percent lines use the non-percent subtotal, not the reported total', async () => {
		const api = createEpciDataService(instant);
		await api.saveEstimateLine('est-v1', {
			id: 'est-percent-lci-total',
			projectId: 'proj-alfa',
			activityTypeId: 'act-lci-a',
			disciplineId: 'disc-completion',
			unitId: 'unit-percent',
			normHours: 0,
			mode: 'modification',
		});
		const comp = await api.computeEstimate('est-v1');
		const library = await api.getNormLibrary(1);
		const percentActivities = library.activityTypes.filter(
			(item) => item.percentOf?.basis === 'total_engineering_hours',
		);
		const estimate = await api.getEstimate('proj-alfa');
		for (const activity of percentActivities) {
			const lines = estimate.lines.filter((line) => line.activityTypeId === activity.id && line.included !== false);
			if (lines.length === 0) continue;
			const lineHours = lines.reduce((sum, line) => sum + hoursOf(comp, line.id), 0);
			// Basis must be smaller than the reported total (which includes
			// percent hours), so percent hours must be below percent*total.
			const percent = activity.percentOf?.percent ?? 0;
			expect(lineHours).toBeLessThan((percent / 100) * comp.totalHours + 1e-9);
		}
	});

	it('per-discipline and per-block totals still sum to the total with percent lines present', async () => {
		const api = createEpciDataService(instant);
		const comp = await api.computeEstimate('est-v1');
		expect(comp.totalHours).toBeGreaterThan(0);
		expect(Object.values(comp.perDiscipline).reduce((a, b) => a + b, 0)).toBeCloseTo(comp.totalHours, 10);
		expect(Object.values(comp.perBlock).reduce((a, b) => a + b, 0)).toBeCloseTo(comp.totalHours, 10);
		expect(comp.lines.map((line) => line.lineId).sort()).toEqual(
			(await api.getEstimate('proj-alfa')).lines.map((line) => line.id).sort(),
		);
	});
});
