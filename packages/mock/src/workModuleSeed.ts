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
};

function view(
	scopeKind: WorkScopeName,
	scopeId: string,
	module: WorkModuleName,
	description: string,
	metrics: WorkModuleMetricRecord[],
	rows: WorkModuleRowRecord[],
): WorkModuleRecord {
	return { scopeKind, scopeId, module, description, metrics, rows };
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
			[{ id: 'attn-blinds', title: 'Isolation package', detail: 'Blinds not issued', status: 'Hold' }],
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
			[
				{
					id: 'diary-kickoff',
					title: 'Window confirmed with operations',
					detail: 'Kickoff · crude unit',
					status: '12 Mar · Project visible',
				},
				{
					id: 'diary-holds',
					title: 'Hold points stay with the inspector',
					detail: 'Weld packs',
					status: '18 Mar · Internal',
				},
			],
		),
		view(
			'project',
			refinery,
			'procurement',
			'Enquiry and order packages for the turnaround.',
			[],
			[
				{ id: 'po-blinds', title: 'Blind package', detail: 'Crude unit isolations', status: 'Enquiry' },
				{ id: 'po-gaskets', title: 'Reactor gaskets', detail: 'Shared offsites', status: 'Ordered' },
			],
		),
		view(
			'project',
			refinery,
			'estimation',
			'Issued and draft estimates for the turnaround, based on the norms library.',
			[],
			[
				{ id: 'est-class3', title: 'Class 3 crude unit', detail: '18,400 h · norms library', status: 'Issued' },
				{ id: 'est-tiein', title: 'Tie-in allowance', detail: '6% of direct hours', status: 'Draft' },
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
			[{ id: 'cat-diary', title: 'Regeneration window still open', detail: 'Operations', status: '2 Apr · Project visible' }],
		),
		view(
			'project',
			catalyst,
			'procurement',
			'Packages for the catalyst changeout.',
			[],
			[{ id: 'cat-po', title: 'Catalyst charge', detail: 'Reactor', status: 'Enquiry' }],
		),
		view(
			'project',
			catalyst,
			'estimation',
			'Estimates for the catalyst changeout.',
			[],
			[{ id: 'cat-est', title: 'Changeout class 4', detail: '2,200 h', status: 'Draft' }],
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
			[{ id: 'plan-attn', title: 'Blind list', detail: 'Waiting on operations', status: 'In review' }],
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
		),
		view(
			'phase',
			'phase-planning',
			'estimation',
			'Estimate slice for Planning.',
			[],
			[{ id: 'plan-est', title: 'Planning package', detail: '6,400 h · norms library', status: 'Issued' }],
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
		),
		view(
			'phase',
			'phase-execution',
			'estimation',
			'Estimate slice for Execution.',
			[],
			[{ id: 'exec-est', title: 'Execution hours', detail: '10,800 h', status: 'Draft' }],
		),
	];
}
