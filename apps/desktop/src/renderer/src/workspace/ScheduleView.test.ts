import type { PlanNode } from '@epci/client';
import { describe, expect, it } from 'vitest';
import { flatten } from './scheduleTree';

function node(id: string, parentId: string, kind: PlanNode['kind'], title: string): PlanNode {
	return {
		id,
		parentId,
		kind,
		title,
		discipline: '',
		assignee: '',
		startDate: '2026-05-01',
		endDate: '2026-06-01',
		plannedHours: 0,
		actualHours: 0,
		earnedHours: 0,
		plannedPercent: 0,
		actualPercent: 0,
		projectId: 'project-1',
		phaseId: kind === 'project' ? '' : 'phase-planning',
	};
}

describe('flatten', () => {
	const project = node('project', '', 'project', 'Refinery turnaround');
	const phase = node('phase', 'project', 'phase', 'Planning');
	const group = node('group', 'phase', 'activity-group', 'Mechanical isolation');
	const nested = node('nested', 'group', 'activity-group', 'Blind verification');
	const nestedActivity = node('spades', 'nested', 'activity', 'Spade and spectacle blinds');
	const direct = node('spool', 'phase', 'activity', 'Spool fabrication');
	const open = new Set(['project', 'phase', 'group', 'nested']);

	it('shows the same phase subtree when the project itself is outside the phase plan', () => {
		const master = flatten([project, phase, group, nested, nestedActivity, direct], open, false).map(
			(row) => row.node.title,
		);
		const phasePlan = flatten([phase, group, nested, nestedActivity, direct], open, false).map((row) => row.node.title);
		expect(master).toEqual([
			'Refinery turnaround',
			'Planning',
			'Mechanical isolation',
			'Blind verification',
			'Spade and spectacle blinds',
			'Spool fabrication',
		]);
		expect(phasePlan).toEqual(master.slice(1));
	});
});
