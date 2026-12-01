import type { CompanyObject, CompanyObjectType, LibraryObject, LibraryObjectType } from '@epci/proto';

export type PlanNodeKindName = 'project' | 'phase' | 'activity-group' | 'activity' | 'task' | 'milestone';

export type PlanNodeRecord = {
	id: string;
	parentId: string;
	kind: PlanNodeKindName;
	title: string;
	discipline: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	actualHours: number;
	earnedHours: number;
	plannedPercent: number;
	actualPercent: number;
	projectId: string;
	phaseId: string;
};

export type LibraryKindName = LibraryObjectType;
export type LibraryRecord = LibraryObject;

export type WorkflowFieldRecord = { name: string; type: string; usedBy: number };
export type WorkflowStepRecord = {
	id: string;
	parentId: string;
	title: string;
	type: string;
	owner: string;
	repeatForEach: string;
	includeWhen: string;
	deps: string;
};
export type WorkflowRecord = {
	id: string;
	title: string;
	description: string;
	objectType: string;
	markdown: string;
	inputs: WorkflowFieldRecord[];
	conditions: WorkflowFieldRecord[];
	steps: WorkflowStepRecord[];
};

export type CompanyKindName = CompanyObjectType;
export type CompanyRecord = CompanyObject;

export const FRAME_REFINING = 'frame-refining';
export const FRAME_PROCESS = 'frame-process';
export const FRAME_INSPECTION = 'frame-insp';

const project = 'project-refinery-ta';
const projectTitle = 'Refinery turnaround';

export function seedPlanNodes(): PlanNodeRecord[] {
	return [
		node('plan-refinery', '', 'project', projectTitle, '', 'Richard Stahl', '2026-03-02', '2026-11-20', 2400, 980, 860, 62, 41, project, ''),
		node('plan-discovery', 'plan-refinery', 'phase', 'Discovery', 'Process', 'Richard Stahl', '2026-03-02', '2026-04-24', 420, 400, 390, 100, 96, project, 'phase-discovery'),
		node('plan-planning', 'plan-refinery', 'phase', 'Planning', 'Planning', 'Amira Chen', '2026-04-27', '2026-07-31', 860, 310, 240, 48, 28, project, 'phase-planning'),
		node('plan-group-isolation', 'plan-planning', 'activity-group', 'Mechanical isolation', 'Mechanical', 'Amira Chen', '2026-05-04', '2026-07-31', 480, 80, 40, 30, 14, project, 'phase-planning'),
		node('plan-blinds', 'plan-group-isolation', 'activity', 'Issue blind list', 'Mechanical', 'Amira Chen', '2026-05-04', '2026-05-29', 180, 40, 20, 35, 12, project, 'phase-planning'),
		node('plan-iso', 'plan-blinds', 'task', 'Isolation checklist', 'Mechanical', 'Richard Stahl', '2026-06-01', '2026-06-26', 220, 0, 0, 10, 0, project, 'phase-planning'),
		node('plan-group-blinds', 'plan-group-isolation', 'activity-group', 'Blind verification', 'Process', 'Richard Stahl', '2026-06-22', '2026-07-31', 280, 40, 20, 24, 10, project, 'phase-planning'),
		node('plan-spades', 'plan-group-blinds', 'activity', 'Spade and spectacle blinds', 'Mechanical', 'Amira Chen', '2026-06-22', '2026-07-17', 140, 20, 10, 22, 8, project, 'phase-planning'),
		node('plan-execution', 'plan-refinery', 'phase', 'Execution', 'Construction', 'Jonah Hale', '2026-08-03', '2026-11-20', 1120, 270, 230, 22, 18, project, 'phase-execution'),
		node('plan-weld', 'plan-execution', 'activity', 'Weld pack hold points', 'Welding', 'Jonah Hale', '2026-09-07', '2026-10-16', 640, 210, 180, 40, 28, project, 'phase-execution'),
		node('plan-mech-complete', 'plan-execution', 'milestone', 'Mechanical completion', '', 'Jonah Hale', '2026-11-13', '2026-11-13', 0, 0, 0, 0, 0, project, 'phase-execution'),
		node('plan-ready', 'plan-planning', 'milestone', 'Ready for execution', '', 'Amira Chen', '2026-07-31', '2026-07-31', 0, 0, 0, 0, 0, project, 'phase-planning'),
		node('plan-catalyst', '', 'project', 'Catalyst changeout', '', 'Priya Nair', '2026-04-06', '2026-09-18', 900, 120, 80, 30, 12, 'project-catalyst', ''),
		node('plan-cat-prep', 'plan-catalyst', 'phase', 'Preparation', 'Process', 'Priya Nair', '2026-04-06', '2026-06-12', 280, 60, 40, 40, 18, 'project-catalyst', 'phase-cat-prep'),
		node('plan-cat-outage', 'plan-catalyst', 'phase', 'Changeout', 'Mechanical', 'Jonah Hale', '2026-06-15', '2026-08-21', 420, 40, 24, 22, 8, 'project-catalyst', 'phase-cat-outage'),
		node('plan-reactor', 'plan-cat-outage', 'activity', 'Reactor loop tie-in', 'Mechanical', 'Priya Nair', '2026-07-06', '2026-08-14', 260, 40, 20, 25, 8, 'project-catalyst', 'phase-cat-outage'),
		node('plan-cat-restart', 'plan-catalyst', 'phase', 'Restart', 'Process', 'Priya Nair', '2026-08-24', '2026-09-18', 200, 20, 16, 15, 6, 'project-catalyst', 'phase-cat-restart'),
		node('plan-cat-onstream', 'plan-cat-restart', 'milestone', 'Catalyst on stream', '', 'Priya Nair', '2026-09-18', '2026-09-18', 0, 0, 0, 0, 0, 'project-catalyst', 'phase-cat-restart'),
		...refineryWork(),
		...portfolio(),
	];
}

function refineryWork(): PlanNodeRecord[] {
	const planning: Array<[string, string, string, string, string, number]> = [
		['Spool fabrication', 'Welding', 'Jonah Hale', '05-04', '05-29', 160],
		['Hydrotest pack', 'Inspection', 'Amira Chen', '05-18', '06-12', 120],
		['Scaffold access', 'Construction', 'Jonah Hale', '06-01', '06-19', 90],
		['Insulation removal', 'Mechanical', 'Richard Stahl', '06-08', '07-03', 140],
		['Valve overhaul', 'Mechanical', 'Amira Chen', '06-22', '07-24', 200],
		['Blind list verification', 'Process', 'Richard Stahl', '07-06', '07-31', 80],
	];
	const execution: Array<[string, string, string, string, string, number]> = [
		['Exchanger pull', 'Mechanical', 'Jonah Hale', '08-03', '08-28', 220],
		['Tray installation', 'Mechanical', 'Priya Nair', '08-17', '09-11', 180],
		['Nozzle inspection', 'Inspection', 'Amira Chen', '09-01', '09-18', 70],
		['Bolt tensioning', 'Mechanical', 'Jonah Hale', '09-14', '10-02', 110],
		['Flange management', 'Mechanical', 'Richard Stahl', '09-28', '10-23', 150],
		['NDT review', 'Inspection', 'Amira Chen', '10-12', '10-30', 60],
		['Punch closeout', 'Construction', 'Jonah Hale', '10-26', '11-20', 90],
	];
	return [
		...planning.map(([title, discipline, assignee, start, end, hours], index) =>
			node(
				`plan-plan-work-${index}`,
				title === 'Blind list verification' ? 'plan-group-blinds' : 'plan-planning',
				'activity',
				title,
				discipline,
				assignee,
				`2026-${start}`,
				`2026-${end}`,
				hours,
				Math.round(hours * 0.35),
				Math.round(hours * 0.22),
				40 + index * 4,
				18 + index * 3,
				project,
				'phase-planning',
			),
		),
		...execution.map(([title, discipline, assignee, start, end, hours], index) =>
			node(
				`plan-exec-work-${index}`,
				'plan-execution',
				'activity',
				title,
				discipline,
				assignee,
				`2026-${start}`,
				`2026-${end}`,
				hours,
				Math.round(hours * 0.2),
				Math.round(hours * 0.12),
				28 + index * 3,
				12 + index * 2,
				project,
				'phase-execution',
			),
		),
	];
}

function portfolio(): PlanNodeRecord[] {
	const programs: Array<{
		id: string;
		title: string;
		lead: string;
		start: string;
		end: string;
		phases: Array<{ name: string; discipline: string; start: string; end: string; work: string[] }>;
	}> = [
		{
			id: 'offsites',
			title: 'Offsites upgrade',
			lead: 'Celio Latorraca',
			start: '2026-02-02',
			end: '2026-10-30',
			phases: [
				{ name: 'Definition', discipline: 'Process', start: '2026-02-02', end: '2026-04-10', work: ['Plot plan freeze', 'Tie-in register', 'Hazard review'] },
				{ name: 'Procurement', discipline: 'Procurement', start: '2026-04-13', end: '2026-07-17', work: ['Pump package award', 'Pipe material release', 'Instrument datasheets'] },
				{ name: 'Construction', discipline: 'Construction', start: '2026-07-20', end: '2026-10-30', work: ['Piperack steel', 'Pump alignment', 'Loop checks'] },
			],
		},
		{
			id: 'tankfarm',
			title: 'Tank farm inspection',
			lead: 'Amira Chen',
			start: '2026-03-16',
			end: '2026-08-28',
			phases: [
				{ name: 'Preparation', discipline: 'Inspection', start: '2026-03-16', end: '2026-04-30', work: ['Tank cleaning plan', 'Confined space pack'] },
				{ name: 'Inspection', discipline: 'Inspection', start: '2026-05-04', end: '2026-07-24', work: ['Floor scan', 'Shell UT', 'Roof structure'] },
				{ name: 'Repair', discipline: 'Mechanical', start: '2026-07-27', end: '2026-08-28', work: ['Floor patch', 'Nozzle weld repair'] },
			],
		},
		{
			id: 'utilities',
			title: 'Utilities shutdown',
			lead: 'Jonah Hale',
			start: '2026-05-04',
			end: '2026-12-11',
			phases: [
				{ name: 'Isolation', discipline: 'Process', start: '2026-05-04', end: '2026-06-26', work: ['Steam header blinds', 'Cooling water drain'] },
				{ name: 'Overhaul', discipline: 'Mechanical', start: '2026-06-29', end: '2026-10-16', work: ['Boiler retube', 'Compressor overhaul', 'Switchgear service'] },
				{ name: 'Return to service', discipline: 'Process', start: '2026-10-19', end: '2026-12-11', work: ['System flush', 'Performance test'] },
			],
		},
	];

	const rows: PlanNodeRecord[] = [];
	for (const program of programs) {
		const projectId = `project-${program.id}`;
		rows.push(node(`plan-${program.id}`, '', 'project', program.title, '', program.lead, program.start, program.end, 1600, 480, 360, 44, 26, projectId, ''));
		program.phases.forEach((phase, phaseIndex) => {
			const phaseId = `phase-${program.id}-${phaseIndex}`;
			const phaseNodeId = `plan-${program.id}-phase-${phaseIndex}`;
			rows.push(
				node(phaseNodeId, `plan-${program.id}`, 'phase', phase.name, phase.discipline, program.lead, phase.start, phase.end, 480, 120, 80, 36, 18, projectId, phaseId),
			);
			phase.work.forEach((title, workIndex) => {
				const start = shiftDate(phase.start, workIndex * 10);
				const end = shiftDate(start, 18);
				rows.push(
					node(
						`plan-${program.id}-work-${phaseIndex}-${workIndex}`,
						phaseNodeId,
						'activity',
						title,
						phase.discipline,
						program.lead,
						start,
						end > phase.end ? phase.end : end,
						90 + workIndex * 20,
						20 + workIndex * 8,
						12 + workIndex * 4,
						30 + workIndex * 8,
						14 + workIndex * 4,
						projectId,
						phaseId,
					),
				);
			});
			rows.push(
				node(
					`plan-${program.id}-ms-${phaseIndex}`,
					phaseNodeId,
					'milestone',
					`${phase.name} complete`,
					'',
					program.lead,
					phase.end,
					phase.end,
					0,
					0,
					0,
					0,
					0,
					projectId,
					phaseId,
				),
			);
		});
	}
	return rows;
}

function shiftDate(iso: string, days: number): string {
	const date = new Date(`${iso}T00:00:00`);
	date.setDate(date.getDate() + days);
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

function node(
	id: string,
	parentId: string,
	kind: PlanNodeKindName,
	title: string,
	discipline: string,
	assignee: string,
	startDate: string,
	endDate: string,
	plannedHours: number,
	actualHours: number,
	earnedHours: number,
	plannedPercent: number,
	actualPercent: number,
	projectId: string,
	phaseId: string,
): PlanNodeRecord {
	return {
		id,
		parentId,
		kind,
		title,
		discipline,
		assignee,
		startDate,
		endDate,
		plannedHours,
		actualHours,
		earnedHours,
		plannedPercent,
		actualPercent,
		projectId,
		phaseId,
	};
}

const located = { projectId: project, phaseId: '' };

export function seedLibrary(): LibraryRecord[] {
	return [
		{
			type: 'phase',
			id: 'lib-phase-planning',
			title: 'Planning',
			projectTitle,
			status: 'In progress',
			assignee: 'Amira Chen',
			startDate: '2026-04-27',
			endDate: '2026-07-31',
			plannedHours: 860,
			progress: 48,
			projectId: project,
			phaseId: 'phase-planning',
		},
		{
			type: 'phase',
			id: 'lib-phase-execution',
			title: 'Execution',
			projectTitle,
			status: 'Pending',
			assignee: 'Jonah Hale',
			startDate: '2026-08-03',
			endDate: '2026-11-20',
			plannedHours: 1120,
			progress: 0,
			projectId: project,
			phaseId: 'phase-execution',
		},
		{
			type: 'activity-group',
			id: 'lib-group-mech',
			title: 'Mechanical isolation',
			projectTitle,
			status: 'In progress',
			priority: 'High',
			assignee: 'Amira Chen',
			discipline: 'Mechanical',
			startDate: '2026-05-04',
			endDate: '2026-06-26',
			projectId: project,
			phaseId: 'phase-planning',
		},
		{
			type: 'activity',
			id: 'lib-act-blinds',
			title: 'Issue blind list',
			projectTitle,
			status: 'Pending',
			assignee: 'Amira Chen',
			startDate: '2026-05-04',
			endDate: '2026-05-29',
			plannedHours: 180,
			progress: 12,
			projectId: project,
			phaseId: 'phase-planning',
		},
		{
			type: 'task',
			id: 'lib-task-iso',
			title: 'Isolation checklist',
			projectTitle,
			priority: 'Medium',
			assignee: 'Richard Stahl',
			status: 'Pending',
			startDate: '2026-06-01',
			endDate: '2026-06-26',
			projectId: project,
			phaseId: 'phase-planning',
		},
		{
			type: 'workorder',
			id: 'lib-wo-weld',
			title: 'Weld pack hold points',
			projectTitle,
			status: 'In progress',
			assignee: 'Jonah Hale',
			startDate: '2026-09-07',
			endDate: '2026-10-16',
			plannedHours: 640,
			progress: 28,
			projectId: project,
			phaseId: 'phase-execution',
		},
		{
			type: 'deliverable',
			id: 'lib-del-dossier',
			title: 'Turnover dossier',
			projectTitle,
			deliveryType: 'Dossier',
			status: 'Pending',
			assignee: 'Amira Chen',
			startDate: '2026-10-19',
			endDate: '2026-11-06',
			projectId: project,
			phaseId: 'phase-execution',
		},
		{
			type: 'milestone',
			id: 'lib-ms-mech',
			title: 'Mechanical completion',
			projectTitle,
			endDate: '2026-11-13',
			milestoneType: 'Gate',
			projectId: project,
			phaseId: 'phase-execution',
		},
		{
			type: 'document',
			id: 'lib-doc-pid',
			title: 'P&ID revision C',
			docId: 'PID-2201',
			status: 'Issued',
			projectTitle,
			...located,
		},
		{
			type: 'purchase-order',
			id: 'lib-po-valves',
			title: 'Blind and valve package',
			poNumber: 'PO-4418',
			purchaser: 'Procurement',
			poDate: '2026-05-11',
			status: 'Open',
			...located,
		},
		{
			type: 'purchase-order-item',
			id: 'lib-poi-blind',
			title: '8 inch spectacle blind',
			status: 'Open',
			quantity: 12,
			unit: 'EA',
			deliveryDate: '2026-07-17',
			...located,
		},
		...extraLibrary(),
	];
}

function extraLibrary(): LibraryRecord[] {
	const titles = ['Spool fabrication', 'Hydrotest pack', 'Scaffold access', 'Valve overhaul', 'Exchanger pull', 'NDT review'];
	const people = ['Richard Stahl', 'Amira Chen', 'Jonah Hale'];
	return titles.flatMap((title, index): LibraryRecord[] => {
		const person = people[index % people.length] ?? 'Amira Chen';
		const startDate = `2026-${String(index + 4).padStart(2, '0')}-04`;
		const endDate = `2026-${String(index + 5).padStart(2, '0')}-16`;
		const phaseId = index % 2 === 0 ? 'phase-planning' : 'phase-execution';
		const place = { projectId: project, phaseId, projectTitle };
		return [
			{
				type: 'activity',
				id: `lib-act-${index}`,
				title,
				status: index % 2 === 0 ? 'In progress' : 'Pending',
				assignee: person,
				startDate,
				endDate,
				plannedHours: 80 + index * 20,
				progress: 10 + index * 8,
				...place,
			},
			{
				type: 'document',
				id: `lib-doc-${index}`,
				title: `${title} drawing`,
				docId: `DOC-${1200 + index}`,
				status: 'Issued',
				projectTitle,
				projectId: project,
				phaseId: '',
			},
		];
	});
}

export function seedWorkflows(): WorkflowRecord[] {
	return [
		{
			id: 'wf-procurement',
			title: 'KR - Procurement Package',
			description: 'Raise a procurement package from the confirmed scope.',
			objectType: 'Activity',
			markdown: '# KR - Procurement Package\n\nPackage owner confirms the commercial matrix, then procurement issues the package.',
			inputs: [
				{ name: 'Project name', type: 'System text', usedBy: 0 },
				{ name: 'Project number', type: 'System text', usedBy: 0 },
				{ name: 'Disciplines involved', type: 'Pick several (3 options)', usedBy: 3 },
				{ name: 'Package owner', type: 'Pick role', usedBy: 1 },
			],
			conditions: [{ name: 'Bid commercial matrix needed?', type: '', usedBy: 1 }],
			steps: [
				{
					id: 'step-package',
					parentId: '',
					title: 'Procurement Package',
					type: 'Activity',
					owner: 'Package owner',
					repeatForEach: 'Disciplines involved',
					includeWhen: 'No condition',
					deps: 'None',
				},
				{
					id: 'step-scope',
					parentId: 'step-package',
					title: 'Confirm scope',
					type: 'Task',
					owner: 'Package owner',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'None',
				},
				{
					id: 'step-matrix',
					parentId: 'step-package',
					title: 'Commercial matrix',
					type: 'Task',
					owner: 'Commercial',
					repeatForEach: 'No repeat',
					includeWhen: 'Bid commercial matrix needed?',
					deps: 'Confirm scope',
				},
				{
					id: 'step-enquiry',
					parentId: 'step-package',
					title: 'Issue enquiry',
					type: 'Task',
					owner: 'Procurement',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'Confirm scope',
				},
				{
					id: 'step-review',
					parentId: 'step-package',
					title: 'Technical bid review',
					type: 'Task',
					owner: 'Discipline lead',
					repeatForEach: 'Disciplines involved',
					includeWhen: 'No condition',
					deps: 'Issue enquiry',
				},
				{
					id: 'step-award',
					parentId: 'step-package',
					title: 'Award package',
					type: 'Task',
					owner: 'Package owner',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'Technical bid review',
				},
			],
		},
		{
			id: 'wf-weekly',
			title: 'Weekly progress',
			description: 'Collect discipline progress and publish the weekly note.',
			objectType: 'Report',
			markdown: '# Weekly progress\n\nEach discipline lead files hours, then the planner publishes the note.',
			inputs: [{ name: 'Week ending', type: 'Date', usedBy: 1 }],
			conditions: [],
			steps: [
				{
					id: 'step-weekly',
					parentId: '',
					title: 'Weekly note',
					type: 'Report',
					owner: 'Planner',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'None',
				},
				{
					id: 'step-hours',
					parentId: 'step-weekly',
					title: 'File hours',
					type: 'Task',
					owner: 'Discipline lead',
					repeatForEach: 'Disciplines involved',
					includeWhen: 'No condition',
					deps: 'None',
				},
				{
					id: 'step-publish',
					parentId: 'step-weekly',
					title: 'Publish note',
					type: 'Task',
					owner: 'Planner',
					repeatForEach: 'No repeat',
					includeWhen: 'No condition',
					deps: 'File hours',
				},
			],
		},
	];
}

export function seedCompany(): CompanyRecord[] {
	const yards = ['MPOH', 'MSTJ', 'MLST', 'MLMO', 'MLKO', 'MLKA', 'MLHA', 'MBPO', 'MBMO', 'MBHE', 'MBDU'];
	return [
		{ type: 'storage', id: 'store-mp2h', code: 'MP2H', title: '1092-Prefab Hgsd', plantCode: 'NOHA' },
		{ type: 'storage', id: 'store-mp1h', code: 'MP1H', title: '1091-Prefab Hgsd', plantCode: 'NOHA' },
		...yards.map((code, index) => ({
			type: 'storage' as const,
			id: `store-${code.toLowerCase()}`,
			code,
			title: `109${index}-Yard ${code}`,
			plantCode: 'NOHA',
		})),
		{ type: 'plant', id: 'plant-noha', code: 'NOHA', title: 'NOHA' },
		{ type: 'plant', id: 'plant-heroya', code: 'HERO', title: 'Herøya' },
		{ type: 'plant', id: 'plant-rafnes', code: 'RAFN', title: 'Rafnes' },
		{ type: 'frame', id: FRAME_REFINING, agreementNumber: 'FA-441', title: 'Meridian refining', startDate: '2026-01-01', endDate: '2027-12-31' },
		{ type: 'frame', id: FRAME_PROCESS, agreementNumber: 'FA-118', title: 'Process services', startDate: '2025-06-01', endDate: '2027-06-01' },
		{ type: 'frame', id: FRAME_INSPECTION, agreementNumber: 'FA-304', title: 'Inspection services', startDate: '2026-03-01', endDate: '2026-12-31' },
		{ type: 'asset', id: 'asset-crude', title: 'Crude unit', code: 'CDU-1', area: 'NOHA', storageCode: 'MP2H' },
		{ type: 'asset', id: 'asset-vac', title: 'Vacuum unit', code: 'VDU-1', area: 'NOHA', storageCode: 'MP1H' },
		{ type: 'asset', id: 'asset-tank', title: 'Tank farm 12', code: 'TF-12', area: 'NOHA', storageCode: 'MPOH' },
		{ type: 'norm-library', id: 'norm-lib-mech', code: 'MECH', title: 'Mechanical norms' },
		{ type: 'norm-library', id: 'norm-lib-pipe', code: 'PIPE', title: 'Piping norms' },
		{ type: 'norm-library', id: 'norm-lib-elec', code: 'ELEC', title: 'Electrical norms' },
		{ type: 'norm', id: 'norm-blind', code: 'BLD-08', title: 'Install spectacle blind', libraryId: 'norm-lib-mech', hoursNew: 6, hoursExisting: 4 },
		{ type: 'norm', id: 'norm-exch', code: 'EX-14', title: 'Pull exchanger bundle', libraryId: 'norm-lib-mech', hoursNew: 18, hoursExisting: 14 },
		{ type: 'norm', id: 'norm-valve', code: 'VLV-02', title: 'Overhaul gate valve', libraryId: 'norm-lib-mech', hoursNew: 8, hoursExisting: 6 },
		{ type: 'norm', id: 'norm-spool', code: 'SP-21', title: 'Fabricate spool', libraryId: 'norm-lib-pipe', hoursNew: 12, hoursExisting: 0 },
		{ type: 'norm', id: 'norm-hydro', code: 'HT-04', title: 'Hydrotest pack', libraryId: 'norm-lib-pipe', hoursNew: 5, hoursExisting: 0 },
		{ type: 'norm', id: 'norm-loop', code: 'LP-11', title: 'Instrument loop check', libraryId: 'norm-lib-elec', hoursNew: 3, hoursExisting: 0 },
		{ type: 'work-pattern', id: 'pattern-turnaround', title: 'Turnaround shift', workdayHours: 10, weekWorkdays: 'Mon–Sat' },
		{ type: 'work-pattern', id: 'pattern-days', title: 'Day shift', workdayHours: 8, weekWorkdays: 'Mon–Fri' },
		{ type: 'work-pattern', id: 'pattern-nights', title: 'Night shift', workdayHours: 10, weekWorkdays: 'Sun–Thu' },
	];
}
