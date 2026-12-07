import type { ActivityType, DisciplineDef, NormLibrary, StatusDef, UnitDef } from '../types';

export const STATUSES_V1: StatusDef[] = [
	{ id: 'st-placeholder', code: 'P', label: 'Placeholder', kind: 'placeholder', order: 1 },
	{ id: 'st-draft', code: 'D', label: 'Draft', kind: 'draft', order: 2 },
	{ id: 'st-idc', code: 'IDC', label: 'Interdisciplinary check', kind: 'in_check', order: 3 },
	{ id: 'st-ifr', code: 'IFR', label: 'Issued for review', kind: 'in_review', order: 4 },
	{ id: 'st-afc', code: 'AFC', label: 'Approved for construction', kind: 'approved', order: 5 },
	{ id: 'st-issued', code: 'ISS', label: 'Issued', kind: 'issued', order: 6 },
	{ id: 'st-sup', code: 'SUP', label: 'Superseded', kind: 'superseded', order: 7 },
	{ id: 'st-ab', code: 'AB', label: 'As-built', kind: 'as_built', order: 8 },
];

export const DISCIPLINES_V1: DisciplineDef[] = [
	{ id: 'disc-process', code: 'KP', name: 'Process' },
	{ id: 'disc-piping', code: 'KL', name: 'Piping' },
	{ id: 'disc-instrument', code: 'KJ', name: 'Instrumentation' },
	{ id: 'disc-electrical', code: 'KE', name: 'Electrical' },
	{ id: 'disc-structural', code: 'KN', name: 'Structural' },
	{ id: 'disc-safety', code: 'KS', name: 'Safety' },
	{ id: 'disc-construction', code: 'KZ', name: 'Construction method' },
	{ id: 'disc-completion', code: 'KY', name: 'Completion' },
];

export const UNITS_V1: UnitDef[] = [
	{ id: 'unit-drawing', label: 'Pr. drawing', unitKind: 'per_deliverable', deliverableKind: 'drawing' },
	{ id: 'unit-datasheet', label: 'Pr. data sheet', unitKind: 'per_deliverable', deliverableKind: 'datasheet' },
	{ id: 'unit-calc', label: 'Pr. calculation report', unitKind: 'per_deliverable', deliverableKind: 'calculation' },
	{ id: 'unit-day', label: 'Pr. day', unitKind: 'per_day' },
	{ id: 'unit-package', label: 'Pr. requisition package', unitKind: 'per_item' },
	{ id: 'unit-tag', label: 'Pr. tagged item', unitKind: 'per_item' },
	{ id: 'unit-mto', label: 'Pr. MTO', unitKind: 'per_item' },
	{ id: 'unit-wp', label: 'Pr. work package', unitKind: 'per_item' },
	{ id: 'unit-report', label: 'Pr. report', unitKind: 'per_deliverable', deliverableKind: 'report' },
	{ id: 'unit-percent', label: 'Percent of', unitKind: 'percent_of' },
];

const ENGINEERING = [
	'disc-process',
	'disc-piping',
	'disc-instrument',
	'disc-electrical',
	'disc-structural',
	'disc-safety',
] as const;

const SHARED: { name: string; unitId: string; kind: ActivityType['activityKind']; block: ActivityType['block'] }[] = [
	{ name: 'Survey, preparation', unitId: 'unit-day', kind: 'survey', block: 'engineering' },
	{ name: 'Survey, offshore', unitId: 'unit-day', kind: 'survey', block: 'engineering' },
	{ name: 'Survey, report', unitId: 'unit-report', kind: 'survey', block: 'engineering' },
	{ name: 'Create/reserve tag and relations', unitId: 'unit-tag', kind: 'coordinate', block: 'engineering' },
	{ name: 'MTO', unitId: 'unit-mto', kind: 'produce', block: 'engineering' },
	{ name: 'Input to technical requisition', unitId: 'unit-package', kind: 'procure_step', block: 'inquiry_po' },
	{ name: 'Bid evaluation input', unitId: 'unit-package', kind: 'review', block: 'inquiry_po' },
	{ name: 'Supplier document review', unitId: 'unit-drawing', kind: 'review', block: 'supplier_docs' },
];

function sharedActivities(): ActivityType[] {
	const rows: ActivityType[] = [];
	for (const disciplineId of ENGINEERING) {
		for (const item of SHARED) {
			const normNew = 8 + (item.name.length % 5) * 4;
			rows.push({
				id: `act-${disciplineId}-${item.name
					.toLowerCase()
					.replace(/[^a-z]+/g, '-')
					.replace(/^-|-$/g, '')}`,
				name: item.name,
				disciplineId,
				block: item.block,
				activityKind: item.kind,
				unitId: item.unitId,
				normNew,
				normMod: Math.round(normNew * 0.6),
			});
		}
	}
	return rows;
}

function namedActivities(): ActivityType[] {
	return [
		{
			id: 'act-piping-3d',
			name: '3D modelling',
			disciplineId: 'disc-piping',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-drawing',
			normNew: 20,
			normMod: 10,
			producesDeliverableKind: 'model',
		},
		{
			id: 'act-instrument-3d',
			name: '3D modelling',
			disciplineId: 'disc-instrument',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-drawing',
			normNew: 15,
			normMod: 6,
			producesDeliverableKind: 'model',
		},
		{
			id: 'act-safety-cfd',
			name: 'CFD analysis',
			disciplineId: 'disc-safety',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-calc',
			normNew: 100,
			producesDeliverableKind: 'calculation',
		},
		{
			id: 'act-safety-fw-s',
			name: 'Fire-water hydraulic calculation, small',
			disciplineId: 'disc-safety',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-calc',
			normNew: 48,
			producesDeliverableKind: 'calculation',
		},
		{
			id: 'act-safety-fw-m',
			name: 'Fire-water hydraulic calculation, medium',
			disciplineId: 'disc-safety',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-calc',
			normNew: 90,
			producesDeliverableKind: 'calculation',
		},
		{
			id: 'act-safety-fw-l',
			name: 'Fire-water hydraulic calculation, large',
			disciplineId: 'disc-safety',
			block: 'engineering',
			activityKind: 'produce',
			unitId: 'unit-calc',
			normNew: 180,
			producesDeliverableKind: 'calculation',
		},
		{
			id: 'act-asbuilt',
			name: 'As-built update',
			disciplineId: 'disc-process',
			block: 'as_built',
			activityKind: 'produce',
			unitId: 'unit-percent',
			percentOf: { basis: 'as_built_deliverables', percent: 10 },
		},
		{
			id: 'act-lci-a',
			name: 'LCI, commissioning dossier',
			disciplineId: 'disc-completion',
			block: 'as_built',
			activityKind: 'follow_up',
			unitId: 'unit-percent',
			percentOf: { basis: 'total_engineering_hours', percent: 1.5 },
		},
		{
			id: 'act-lci-b',
			name: 'LCI, punch',
			disciplineId: 'disc-completion',
			block: 'as_built',
			activityKind: 'follow_up',
			unitId: 'unit-percent',
			percentOf: { basis: 'total_engineering_hours', percent: 0.5 },
		},
		{
			id: 'act-lci-c',
			name: 'LCI, as-built check',
			disciplineId: 'disc-completion',
			block: 'as_built',
			activityKind: 'follow_up',
			unitId: 'unit-percent',
			percentOf: { basis: 'total_engineering_hours', percent: 1 },
		},
	];
}

export function normLibraryV1(): NormLibrary {
	return {
		id: 'norm-v1',
		version: 1,
		effectiveFrom: '2026-01-01',
		activityTypes: [...sharedActivities(), ...namedActivities()],
	};
}
