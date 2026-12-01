import type { ModuleObject } from '@epci/proto';

export type WorkModuleName = 'overview' | 'plan' | 'library' | 'diary' | 'procurement' | 'estimation';

export type WorkScopeName = 'project' | 'phase';

export type WorkModuleMetricRecord = {
	label: string;
	value: string;
	hint: string;
};

export type WorkModuleRowRecord = {
	id: string;
	title: string;
	detail: string;
	status: string;
};

export type WorkModuleRecord = {
	scopeKind: WorkScopeName;
	scopeId: string;
	module: WorkModuleName;
	description: string;
	metrics: WorkModuleMetricRecord[];
	rows: WorkModuleRowRecord[];
	objects: ModuleObject[];
};

function view(
	scopeKind: WorkScopeName,
	scopeId: string,
	module: WorkModuleName,
	description: string,
	metrics: WorkModuleMetricRecord[],
	rows: WorkModuleRowRecord[],
	objects: ModuleObject[] = [],
): WorkModuleRecord {
	return { scopeKind, scopeId, module, description, metrics, rows, objects };
}

/**
 * Static module pages for a project or phase.
 * The rows follow the platform screens, reduced to a readable table:
 * Planner (activities, hours, progress), Library (records by kind),
 * Project Diary (posts), procurement packages, and Estimation.
 */
export function seedWorkModules(): WorkModuleRecord[] {
	const refinery = 'project-refinery-ta';
	const catalyst = 'project-catalyst';
	return [
		view(
			'project',
			refinery,
			'overview',
			'Turnaround window for the crude unit and shared offsites. Scope covers blinds, welds, and inspection hold points.',
			[
				{ label: 'Phases', value: '3', hint: 'Discovery through execution' },
				{ label: 'Planned hours', value: '18,400', hint: 'Direct hours' },
				{ label: 'Progress', value: '32%', hint: 'Weighted from activities' },
				{ label: 'Open packages', value: '4', hint: 'Procurement' },
			],
			[],
			[
				{
					type: 'attention',
					id: 'attn-blinds',
					title: 'Isolation package',
					note: 'Blinds are not issued. Two exchangers are still missing from the list.',
					status: 'Hold',
					projectId: refinery,
					phaseId: '',
				},
				{
					type: 'attention',
					id: 'attn-welds',
					title: 'Weld hold points',
					note: 'Packs cannot close until the inspector signs the hold-point sheet.',
					status: 'In review',
					projectId: refinery,
					phaseId: '',
				},
				{
					type: 'attention',
					id: 'attn-scaffold',
					title: 'Piperack access',
					note: 'South side waits for insulation removal before scaffold can load.',
					status: 'Pending',
					projectId: refinery,
					phaseId: '',
				},
			],
		),
		view(
			'project',
			refinery,
			'plan',
			'Phases and activities for this turnaround. Hours and progress roll up from the activities.',
			[],
			[
				{ id: 'plan-discovery', title: 'Discovery', detail: '1,200 h planned', status: '100%' },
				{ id: 'plan-planning', title: 'Planning', detail: '6,400 h planned', status: '46%' },
				{ id: 'plan-execution', title: 'Execution', detail: '10,800 h planned', status: '0%' },
			],
		),
		view(
			'project',
			refinery,
			'library',
			'Documents, deliverables, and work records kept on this project.',
			[],
			[
				{ id: 'lib-isolation', title: 'Isolation plan', detail: 'Document', status: 'Current' },
				{ id: 'lib-weld', title: 'Weld pack index', detail: 'Document', status: 'Current' },
				{ id: 'lib-blinds', title: 'Blind list', detail: 'Deliverable', status: 'In review' },
			],
		),
		view(
			'project',
			refinery,
			'diary',
			'Notes posted on the project. A post can point at a phase, a document, or a hold.',
			[],
			[],
			[
				{
					type: 'diary-post',
					id: 'diary-kickoff',
					title: 'Window confirmed with operations',
					body: 'Crude unit outage stays 3 Aug through 20 Nov. Shared offsites follow the same window.',
					postedOn: '2026-03-12',
					visibility: 'Project Visible',
					author: 'Amira Chen',
					related: ['Shared offsites'],
					tags: [],
					commentCount: 0,
					fileName: '',
					fileSizeBytes: 0,
					projectId: refinery,
					phaseId: '',
				},
				{
					type: 'diary-post',
					id: 'diary-holds',
					title: 'Hold points stay with the inspector',
					body: 'Weld packs cannot close without the inspector sign-off on the hold-point sheet. The hold points cover the root pass, the fill, and the cap. Each one stays open until the inspector initials the sheet on the weld pack. A pack with an open hold cannot move to the next stage, and the diary is the record that the hold was raised.',
					postedOn: '2026-03-18',
					visibility: 'Internal',
					author: 'Richard Stahl',
					related: ['Weld pack hold points'],
					tags: ['hold'],
					commentCount: 2,
					fileName: '',
					fileSizeBytes: 0,
					projectId: refinery,
					phaseId: '',
				},
				{
					type: 'diary-post',
					id: 'diary-blinds',
					title: 'Blind list still missing two exchangers',
					body: 'E-1204 and E-1207 are not on the issued list. Mechanical will add them before the enquiry.',
					postedOn: '2026-04-02',
					visibility: 'Project Management and Contract Oversight',
					author: 'Amira Chen',
					related: ['Blind list', 'E-1204'],
					tags: ['enquiry'],
					commentCount: 0,
					fileName: '',
					fileSizeBytes: 0,
					projectId: refinery,
					phaseId: '',
				},
				{
					type: 'diary-post',
					id: 'diary-scaffold',
					title: 'Scaffold access agreed for the piperack',
					body: 'Construction can load the north piperack from week 32. South side waits for insulation removal.',
					postedOn: '2026-04-16',
					visibility: 'Project Visible',
					author: 'Jonah Hale',
					related: ['North piperack'],
					tags: [],
					commentCount: 0,
					fileName: 'piperack-access.pdf',
					fileSizeBytes: 184320,
					projectId: refinery,
					phaseId: '',
				},
			],
		),
		view(
			'project',
			refinery,
			'procurement',
			'Enquiry and order packages for the turnaround.',
			[],
			[],
			[
				{ type: 'material', id: 'mat-blind', title: '8 inch spectacle blind', quantity: 12, unit: 'EA', needDate: '17 Jul 2026', projectId: refinery, phaseId: '' },
				{ type: 'material', id: 'mat-gasket', title: 'Spiral wound gasket 8 inch', quantity: 48, unit: 'EA', needDate: '17 Jul 2026', projectId: refinery, phaseId: '' },
				{ type: 'material', id: 'mat-stud', title: 'B7 stud bolt set', quantity: 120, unit: 'EA', needDate: '24 Jul 2026', projectId: refinery, phaseId: '' },
				{ type: 'material', id: 'mat-tray', title: 'Valve tray section', quantity: 6, unit: 'EA', needDate: '14 Aug 2026', projectId: refinery, phaseId: '' },
				{ type: 'requisition', id: 'po-blinds', title: 'Blind package', discipline: 'Mechanical', stage: 'Enquiry', projectId: refinery, phaseId: '' },
				{ type: 'requisition', id: 'po-gaskets', title: 'Reactor gaskets', discipline: 'Mechanical', stage: 'Ordered', projectId: refinery, phaseId: '' },
				{ type: 'requisition', id: 'po-scaffold', title: 'Scaffold call-off', discipline: 'Construction', stage: 'Issued', projectId: refinery, phaseId: '' },
				{ type: 'requisition', id: 'po-ndt', title: 'NDT services', discipline: 'Inspection', stage: 'Awarded', projectId: refinery, phaseId: '' },
			],
		),
		view(
			'project',
			refinery,
			'estimation',
			'Issued and draft estimates for the turnaround, based on the norms library.',
			[],
			[],
			[
				{ type: 'estimate-line', id: 'est-blinds', title: 'Install spectacle blinds', discipline: 'Mechanical', hours: 420, status: 'Issued', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-exch', title: 'Pull exchanger bundles', discipline: 'Mechanical', hours: 980, status: 'Issued', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-weld', title: 'Weld pack hold points', discipline: 'Welding', hours: 640, status: 'Issued', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-scaffold', title: 'Piperack scaffold', discipline: 'Construction', hours: 310, status: 'Draft', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-ndt', title: 'NDT review', discipline: 'Inspection', hours: 160, status: 'Draft', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-elec', title: 'Loop checks', discipline: 'Electrical', hours: 220, status: 'Draft', projectId: refinery, phaseId: '' },
				{ type: 'estimate-line', id: 'est-class3', title: 'Class 3 allowance', discipline: 'Process', hours: 740, status: 'Issued', projectId: refinery, phaseId: '' },
			],
		),
		view(
			'project',
			catalyst,
			'overview',
			'Catalyst regeneration tie-in and reactor loop mechanical work.',
			[
				{ label: 'Phases', value: '0', hint: 'Not opened yet' },
				{ label: 'Planned hours', value: '2,200', hint: 'Direct hours' },
				{ label: 'Progress', value: '8%', hint: 'Weighted from activities' },
			],
			[],
		),
		view(
			'project',
			catalyst,
			'plan',
			'Activities for the catalyst changeout.',
			[],
			[{ id: 'cat-plan', title: 'Reactor loop', detail: '2,200 h planned', status: '8%' }],
		),
		view(
			'project',
			catalyst,
			'library',
			'Records kept on the catalyst changeout.',
			[],
			[{ id: 'cat-lib', title: 'Tie-in sketch', detail: 'Document', status: 'Draft' }],
		),
		view(
			'project',
			catalyst,
			'diary',
			'Notes posted on the catalyst changeout.',
			[],
			[],
			[
				{
					type: 'diary-post',
					id: 'cat-diary',
					title: 'Regeneration window still open',
					body: 'Operations has not closed the regeneration window. The reactor loop stays available through April.',
					postedOn: '2026-04-02',
					visibility: 'Project Visible',
					author: 'Amira Chen',
					related: ['Reactor loop'],
					tags: [],
					commentCount: 0,
					fileName: '',
					fileSizeBytes: 0,
					projectId: catalyst,
					phaseId: '',
				},
			],
		),
		view(
			'project',
			catalyst,
			'procurement',
			'Packages for the catalyst changeout.',
			[],
			[],
			[
				{
					type: 'requisition',
					id: 'cat-po',
					title: 'Catalyst charge',
					discipline: 'Process',
					stage: 'Enquiry',
					projectId: catalyst,
					phaseId: '',
				},
			],
		),
		view(
			'project',
			catalyst,
			'estimation',
			'Estimates for the catalyst changeout.',
			[],
			[],
			[
				{
					type: 'estimate-line',
					id: 'cat-est',
					title: 'Changeout class 4',
					discipline: 'Process',
					hours: 2200,
					status: 'Draft',
					projectId: catalyst,
					phaseId: '',
				},
			],
		),
		view(
			'phase',
			'phase-discovery',
			'overview',
			'Scope confirmation, risk workshops, and resource loading.',
			[
				{ label: 'Activities', value: '2', hint: 'In this phase' },
				{ label: 'Planned hours', value: '1,200', hint: 'Direct hours' },
				{ label: 'Progress', value: '100%', hint: 'Complete' },
			],
			[],
		),
		view(
			'phase',
			'phase-discovery',
			'plan',
			'Activities inside Discovery.',
			[],
			[
				{ id: 'disc-scope', title: 'Scope workshop', detail: '400 h planned', status: '100%' },
				{ id: 'disc-risk', title: 'Risk register', detail: '800 h planned', status: '100%' },
			],
		),
		view(
			'phase',
			'phase-discovery',
			'library',
			'Records for Discovery.',
			[],
			[{ id: 'disc-lib', title: 'Scope baseline', detail: 'Deliverable', status: 'Current' }],
		),
		view(
			'phase',
			'phase-discovery',
			'procurement',
			'Packages raised in Discovery.',
			[],
			[],
		),
		view(
			'phase',
			'phase-discovery',
			'estimation',
			'Estimate slice for Discovery.',
			[],
			[{ id: 'disc-est', title: 'Discovery hours', detail: '1,200 h', status: 'Issued' }],
			[
				{
					type: 'estimate-line',
					id: 'disc-est',
					title: 'Discovery hours',
					discipline: 'Process',
					hours: 1200,
					status: 'Issued',
					projectId: refinery,
					phaseId: 'phase-discovery',
				},
			],
		),
		view(
			'phase',
			'phase-planning',
			'overview',
			'Detailed schedules, isolation packages, and weld pack prep.',
			[
				{ label: 'Activities', value: '2', hint: 'In this phase' },
				{ label: 'Planned hours', value: '6,400', hint: 'Direct hours' },
				{ label: 'Progress', value: '46%', hint: 'Weighted from activities' },
			],
			[],
			[
				{
					type: 'attention',
					id: 'plan-attn',
					title: 'Blind list',
					note: 'Waiting on operations to confirm the two missing exchangers.',
					status: 'In review',
					projectId: refinery,
					phaseId: 'phase-planning',
				},
			],
		),
		view(
			'phase',
			'phase-planning',
			'plan',
			'Activities inside Planning. Cancelled work is omitted.',
			[],
			[
				{ id: 'plan-iso', title: 'Isolation checklist', detail: '2,400 h planned', status: '60%' },
				{ id: 'plan-weld', title: 'Weld packs', detail: '4,000 h planned', status: '38%' },
			],
		),
		view(
			'phase',
			'phase-planning',
			'library',
			'Records for Planning.',
			[],
			[
				{ id: 'plan-lib-iso', title: 'Isolation plan', detail: 'Document', status: 'Current' },
				{ id: 'plan-lib-weld', title: 'Weld pack index', detail: 'Document', status: 'Current' },
			],
		),
		view(
			'phase',
			'phase-planning',
			'procurement',
			'Packages for Planning.',
			[],
			[{ id: 'plan-po', title: 'Blind package', detail: 'Crude unit isolations', status: 'Enquiry' }],
			[
				{
					type: 'requisition',
					id: 'plan-po',
					title: 'Blind package',
					discipline: 'Mechanical',
					stage: 'Enquiry',
					projectId: refinery,
					phaseId: 'phase-planning',
				},
			],
		),
		view(
			'phase',
			'phase-planning',
			'estimation',
			'Estimate slice for Planning.',
			[],
			[{ id: 'plan-est', title: 'Planning package', detail: '6,400 h · norms library', status: 'Issued' }],
			[
				{
					type: 'estimate-line',
					id: 'plan-est',
					title: 'Planning package',
					discipline: 'Mechanical',
					hours: 6400,
					status: 'Issued',
					projectId: refinery,
					phaseId: 'phase-planning',
				},
			],
		),
		view(
			'phase',
			'phase-execution',
			'overview',
			'Field execution, quality holds, and turnover.',
			[
				{ label: 'Activities', value: '1', hint: 'In this phase' },
				{ label: 'Planned hours', value: '10,800', hint: 'Direct hours' },
				{ label: 'Progress', value: '0%', hint: 'Not started' },
			],
			[],
		),
		view(
			'phase',
			'phase-execution',
			'plan',
			'Activities inside Execution.',
			[],
			[{ id: 'exec-field', title: 'Field execution', detail: '10,800 h planned', status: '0%' }],
		),
		view(
			'phase',
			'phase-execution',
			'library',
			'Records for Execution.',
			[],
			[{ id: 'exec-lib', title: 'Turnover dossier', detail: 'Deliverable', status: 'Not started' }],
		),
		view(
			'phase',
			'phase-execution',
			'procurement',
			'Packages for Execution.',
			[],
			[{ id: 'exec-po', title: 'Reactor gaskets', detail: 'Shared offsites', status: 'Ordered' }],
			[
				{
					type: 'requisition',
					id: 'exec-po',
					title: 'Reactor gaskets',
					discipline: 'Mechanical',
					stage: 'Ordered',
					projectId: refinery,
					phaseId: 'phase-execution',
				},
			],
		),
		view(
			'phase',
			'phase-execution',
			'estimation',
			'Estimate slice for Execution.',
			[],
			[{ id: 'exec-est', title: 'Execution hours', detail: '10,800 h', status: 'Draft' }],
			[
				{
					type: 'estimate-line',
					id: 'exec-est',
					title: 'Execution hours',
					discipline: 'Construction',
					hours: 10800,
					status: 'Draft',
					projectId: refinery,
					phaseId: 'phase-execution',
				},
			],
		),
	];
}
