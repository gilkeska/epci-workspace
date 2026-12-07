/**
 * Work-data seeds (spec section 9): open tasks across the seven users,
 * deliverables across kinds/statuses, and the tag register.
 *
 * Guide, don't gate: these are ordinary rows, never gates. Statuses and
 * kinds beyond the named sets stay writable as free text on update.
 */

import type { CompanyPolicy, EpciDeliverable, EpciTag, EpciTask } from '../types';

export const SEED_PROJECT_ID = 'proj-alfa';

/** Eight open tasks, one per user plus a second for the current user. */
export const SEED_TASKS: EpciTask[] = [
	{
		id: 'task-seed-1',
		projectId: SEED_PROJECT_ID,
		title: 'Approve isolation plan for module M2',
		discipline: 'Process',
		assignee: 'u-ola',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-1' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-2',
		projectId: SEED_PROJECT_ID,
		title: 'Decide double block and bleed at F-12',
		discipline: 'Process',
		assignee: 'u-kari',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-2' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-3',
		projectId: SEED_PROJECT_ID,
		title: 'Set blinds per the isolation list',
		discipline: 'Piping',
		assignee: 'u-jonas',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-3' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-4',
		projectId: SEED_PROJECT_ID,
		title: 'Complete loop checks on affected instruments',
		discipline: 'Instrumentation',
		assignee: 'u-mina',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-4' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-5',
		projectId: SEED_PROJECT_ID,
		title: 'Apply lockout at MCC-2 feeder F-7',
		discipline: 'Electrical',
		assignee: 'u-per',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-5' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-6',
		projectId: SEED_PROJECT_ID,
		title: 'File MC dossier for module M2',
		discipline: 'Completion',
		assignee: 'u-siri',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-6' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-7',
		projectId: SEED_PROJECT_ID,
		title: 'Chase supplier input for pump P-301',
		discipline: 'Piping',
		assignee: 'u-tor',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-7' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
	{
		id: 'task-seed-8',
		projectId: SEED_PROJECT_ID,
		title: 'Confirm shutdown window with operations',
		discipline: 'Process',
		assignee: 'u-ola',
		assigned: true,
		source: { type: 'manual', id: 'seed-task-8' },
		status: 'open',
		createdAt: '2026-05-01T08:00:00.000Z',
		createdBy: 'u-ola',
	},
];

/** Fourteen deliverables spanning every kind and the main statuses. */
export const SEED_DELIVERABLES: EpciDeliverable[] = [
	{
		id: 'deliverable-seed-1',
		projectId: SEED_PROJECT_ID,
		title: 'Shutdown procedure, module M2',
		kind: 'procedure',
		status: 'draft',
	},
	{
		id: 'deliverable-seed-2',
		projectId: SEED_PROJECT_ID,
		title: 'Isolation drawing M2-ISO-001',
		kind: 'drawing',
		status: 'in_review',
	},
	{
		id: 'deliverable-seed-3',
		projectId: SEED_PROJECT_ID,
		title: 'Datasheet 20-I-301',
		kind: 'datasheet',
		status: 'placeholder',
	},
	{
		id: 'deliverable-seed-4',
		projectId: SEED_PROJECT_ID,
		title: 'Fire-water hydraulic calculation',
		kind: 'calculation',
		status: 'approved',
	},
	{
		id: 'deliverable-seed-5',
		projectId: SEED_PROJECT_ID,
		title: 'Seawater lift pump P-301 datasheet',
		kind: 'datasheet',
		status: 'in_check',
	},
	{
		id: 'deliverable-seed-6',
		projectId: SEED_PROJECT_ID,
		title: 'P&ID M2 topside, rev C',
		kind: 'drawing',
		status: 'issued',
	},
	{
		id: 'deliverable-seed-7',
		projectId: SEED_PROJECT_ID,
		title: '3D model, module M2 piping',
		kind: 'model',
		status: 'draft',
	},
	{ id: 'deliverable-seed-8', projectId: SEED_PROJECT_ID, title: 'Blind list', kind: 'list', status: 'in_review' },
	{
		id: 'deliverable-seed-9',
		projectId: SEED_PROJECT_ID,
		title: 'HAZOP report, node 3',
		kind: 'report',
		status: 'approved',
	},
	{
		id: 'deliverable-seed-10',
		projectId: SEED_PROJECT_ID,
		title: 'Mechanical completion dossier',
		kind: 'report',
		status: 'placeholder',
	},
	{
		id: 'deliverable-seed-11',
		projectId: SEED_PROJECT_ID,
		title: 'Cable schedule, MCC-2',
		kind: 'list',
		status: 'superseded',
	},
	{
		id: 'deliverable-seed-12',
		projectId: SEED_PROJECT_ID,
		title: 'As-built isolation drawing',
		kind: 'drawing',
		status: 'as_built',
	},
	{
		id: 'deliverable-seed-13',
		projectId: SEED_PROJECT_ID,
		title: 'Loop diagrams, instrument air',
		kind: 'drawing',
		status: 'draft',
	},
	{
		id: 'deliverable-seed-14',
		projectId: SEED_PROJECT_ID,
		title: 'Site survey report, TP-11 tie-in',
		kind: 'report',
		status: 'issued',
	},
];

/** Twenty-five tags: valves, instruments, cables and equipment, with relations. */
function tag(id: string, code: string, kind: string, description: string, relations: string[]): EpciTag {
	return { id, projectId: SEED_PROJECT_ID, code, kind, description, relations };
}

export const SEED_TAGS: EpciTag[] = [
	tag('tag-1', '20-V-101', 'valve', 'Blind at flange F-12', ['tag-3', 'tag-6']),
	tag('tag-2', '20-V-104', 'valve', 'Blind at flange F-19', ['tag-3']),
	tag('tag-3', '20-V-110', 'valve', 'Double block and bleed header', ['tag-1', 'tag-2', 'tag-4']),
	tag('tag-4', '20-P-102A', 'valve', 'Root valve, instrument air', ['tag-3', 'tag-12']),
	tag('tag-5', '20-P-102B', 'valve', 'Vent valve, bleed B-3', ['tag-3', 'tag-4']),
	tag('tag-6', '20-V-120', 'valve', 'Drain valve, pump suction', ['tag-16']),
	tag('tag-7', '20-V-121', 'valve', 'Vent valve, pump discharge', ['tag-16']),
	tag('tag-8', '20-V-130', 'valve', 'Spectacle blind, seawater inlet', ['tag-18']),
	tag('tag-9', '20-V-131', 'valve', 'Spectacle blind, seawater outlet', ['tag-18']),
	tag('tag-10', '20-I-301', 'instrument', 'Pressure transmitter, pump discharge', ['tag-7', 'tag-13']),
	tag('tag-11', '20-I-302', 'instrument', 'Temperature transmitter, bearing', ['tag-17']),
	tag('tag-12', '20-I-310', 'instrument', 'Level transmitter, suction tank', ['tag-4']),
	tag('tag-13', '20-I-320', 'instrument', 'Flow transmitter, seawater lift', ['tag-10', 'tag-18']),
	tag('tag-14', '20-I-330', 'instrument', 'Vibration monitor, pump coupling', ['tag-17']),
	tag('tag-15', '20-E-201', 'instrument', 'Motor current relay, MCC-2 F-7', ['tag-22']),
	tag('tag-16', '20-P-301', 'equipment', 'Seawater lift pump P-301', ['tag-6', 'tag-7', 'tag-10', 'tag-11', 'tag-22']),
	tag('tag-17', '20-P-302', 'equipment', 'Seawater lift pump P-302 (spare)', ['tag-11', 'tag-14']),
	tag('tag-18', '20-EQ-401', 'equipment', 'Suction tank T-401', ['tag-8', 'tag-9', 'tag-13']),
	tag('tag-19', '20-EQ-402', 'equipment', 'Strainer F-402, seawater inlet', ['tag-8']),
	tag('tag-20', '20-EQ-410', 'equipment', 'Fire pump FP-410', ['tag-24']),
	tag('tag-21', '20-C-501', 'cable', 'Cable C-501, MCC-2 to P-301', ['tag-16', 'tag-22']),
	tag('tag-22', '20-C-502', 'cable', 'Cable C-502, MCC-2 feeder F-7', ['tag-15', 'tag-16']),
	tag('tag-23', '20-C-510', 'cable', 'Cable C-510, instrument junction JB-510', ['tag-12', 'tag-13']),
	tag('tag-24', '20-C-520', 'cable', 'Cable C-520, fire pump supply', ['tag-20']),
	tag('tag-25', '20-EQ-420', 'equipment', 'Instrument air compressor AC-420', ['tag-4', 'tag-23']),
];

export const DEFAULT_POLICY: CompanyPolicy = {
	id: 'company-policy',
	reviewDefaultDepth: 'skim',
	safetyTypesFullReview: true,
	monitors: [
		{ id: 'mon-late-hold-point', name: 'Late hold point', enabled: true, autonomy: 'propose' },
		{ id: 'mon-orphan-tag', name: 'Orphan tag', enabled: true, autonomy: 'propose' },
		{ id: 'mon-unmapped-term', name: 'Unmapped term', enabled: true, autonomy: 'observe' },
	],
};

/** Canned filled section texts for compile_requisition (spec 7.3 canned skill). */
export const REQUISITION_SECTION_TEXTS: { sectionId: string; title: string; text: string }[] = [
	{
		sectionId: 'instrumentation',
		title: 'Instrumentation',
		text: 'Pump P-301 is controlled from the local panel during commissioning and from the control system in normal operation. Discharge pressure PT-301 and bearing temperature TT-302 trip the pump on high-high values. Suction level LT-310 holds the start permissive. All instrument cables land on junction box JB-510 with loop checks witnessed before first fill.',
	},
	{
		sectionId: 'electrical',
		title: 'Electrical',
		text: 'The 400 kW motor for P-301 is fed from feeder F-7 at MCC-2 through cable C-502. Normal start is across-the-line with soft-start provision for the spare pump P-302. Motor protection is by current relay 20-E-201 set to the nameplate full-load current. Lockout points are shown on the MCC-2 single-line diagram revision C.',
	},
	{
		sectionId: 'safety',
		title: 'Safety',
		text: 'The new pump location sits in a Zone 2 area per DOC-0007 section 5.1. Fire and gas detectors F-410 and G-411 cover the pump bay and report to the fire and gas panel. The relief path discharges to the closed drain header, and the emergency stop for P-301 is mounted at the local panel and in the control room. Area classification drawing M2-AREA-01 is issued for construction.',
	},
];
