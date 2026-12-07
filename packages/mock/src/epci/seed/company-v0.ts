import type { DisciplineDef, RoleDef, StatusDef, UnitDef, UnmappedTerm, User } from '../types';

export const USERS: User[] = [
	{ id: 'u-ola', name: 'Ola Berg', roleId: 'role-em' },
	{ id: 'u-kari', name: 'Kari Moen', roleId: 'role-process' },
	{ id: 'u-jonas', name: 'Jonas Lie', roleId: 'role-piping' },
	{ id: 'u-mina', name: 'Mina Sæther', roleId: 'role-instrument' },
	{ id: 'u-per', name: 'Per Haug', roleId: 'role-electrical' },
	{ id: 'u-siri', name: 'Siri Dahl', roleId: 'role-docs' },
	{ id: 'u-tor', name: 'Tor Vik', roleId: 'role-pre' },
];

export const ROLES: RoleDef[] = [
	{ id: 'role-em', name: 'Engineering manager', rights: ['approve_company_data', 'edit_project'] },
	{ id: 'role-process', name: 'Process lead', rights: ['edit_section'] },
	{ id: 'role-piping', name: 'Piping lead', rights: ['edit_section'] },
	{ id: 'role-instrument', name: 'Instrument lead', rights: ['edit_section'] },
	{ id: 'role-electrical', name: 'Electrical lead', rights: ['edit_section'] },
	{ id: 'role-docs', name: 'Document controller', rights: ['issue_document'] },
	{ id: 'role-pre', name: 'Package responsible engineer', rights: ['edit_package', 'request_input'] },
];

/** v0 statuses are incomplete on purpose so company onboarding has work to do. */
export const STATUSES_V0: StatusDef[] = [
	{ id: 'st-draft', code: 'D', label: 'Draft', kind: 'draft', order: 2 },
	{ id: 'st-issued', code: 'ISS', label: 'Issued', kind: 'issued', order: 6 },
];

/** v0 shares KZ between construction method and completion. */
export const DISCIPLINES_V0: DisciplineDef[] = [
	{ id: 'disc-process', code: 'KP', name: 'Process' },
	{ id: 'disc-piping', code: 'KL', name: 'Piping' },
	{ id: 'disc-instrument', code: 'KJ', name: 'Instrumentation' },
	{ id: 'disc-electrical', code: 'KE', name: 'Electrical' },
	{ id: 'disc-construction', code: 'KZ', name: 'Construction method' },
	{ id: 'disc-completion', code: 'KZ', name: 'Completion' },
];

export const UNITS_V0: UnitDef[] = [
	{ id: 'unit-drawing', label: 'Pr. drawing', unitKind: 'per_deliverable', deliverableKind: 'drawing' },
	{ id: 'unit-day', label: 'Pr. day', unitKind: 'per_day' },
];

export const UNMAPPED_V0: UnmappedTerm[] = [
	{
		id: 'um-1',
		term: 'Pr. Calculation report',
		family: 'unit',
		suggestion: { kind: 'per_deliverable', confidence: 0.8 },
	},
	{
		id: 'um-2',
		term: 'Pr. Calculation Report',
		family: 'unit',
		suggestion: { kind: 'per_deliverable', confidence: 0.8 },
	},
	{ id: 'um-3', term: 'Pr. Node', family: 'unit', suggestion: { kind: 'per_item', confidence: 0.4 } },
	{ id: 'um-4', term: 'KZ', family: 'discipline', suggestion: { kind: 'construction', confidence: 0.5 } },
];
