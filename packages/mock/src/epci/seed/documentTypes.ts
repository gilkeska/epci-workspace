import type { DocumentTypeDef } from '../types';

function template(type: string, id: string, title: string, sections: string): string {
	return [
		'---',
		`type: ${type}`,
		`id: ${id}`,
		`title: ${title}`,
		'revision: A',
		'status: draft',
		'---',
		'',
		sections,
	].join('\n');
}

export const DOCUMENT_TYPES: DocumentTypeDef[] = [
	{
		id: 'shutdown-isolation-procedure',
		name: 'Shutdown and isolation procedure',
		editor: 'document',
		markdownTemplate: template(
			'shutdown-isolation-procedure',
			'DOC-0000',
			'Shutdown and isolation procedure',
			'## Purpose {#purpose required}',
		),
		requiredSections: ['purpose'],
		lint: [
			{ id: 'required-filled', severity: 'error', check: 'required_section_filled' },
			{ id: 'fact-source', severity: 'error', check: 'fact_has_source' },
			{ id: 'no-decisions', severity: 'error', check: 'no_open_decisions' },
			{ id: 'no-questions', severity: 'error', check: 'no_open_questions' },
			{ id: 'refs-ok', severity: 'error', check: 'refs_resolve' },
		],
		reviewPolicy: { reviewers: [], depth: 'full', attestationRequired: true },
	},
	{
		id: 'basis-of-estimate',
		name: 'Basis of estimate',
		editor: 'document',
		markdownTemplate: template('basis-of-estimate', 'DOC-0000', 'Basis of estimate', '## Basis {#basis required}'),
		requiredSections: ['basis'],
		lint: [
			{ id: 'required-filled', severity: 'error', check: 'required_section_filled' },
			{ id: 'fact-source', severity: 'error', check: 'fact_has_source' },
		],
		reviewPolicy: { reviewers: [], depth: 'skim', attestationRequired: true },
	},
	{
		id: 'design-basis',
		name: 'Design basis',
		editor: 'document',
		markdownTemplate: template('design-basis', 'DOC-0000', 'Design basis', '## Introduction {#intro required}'),
		requiredSections: ['intro'],
		lint: [
			{ id: 'required-filled', severity: 'error', check: 'required_section_filled' },
			{ id: 'fact-source', severity: 'error', check: 'fact_has_source' },
		],
		reviewPolicy: { reviewers: [], depth: 'full', attestationRequired: true },
	},
	{
		id: 'hce-checklist',
		name: 'HCE checklist',
		editor: 'checklist',
		markdownTemplate: template(
			'hce-checklist',
			'DOC-0000',
			'HCE checklist',
			'## Preparation {#prep}\n- [ ] {#c1 role=process} First item',
		),
		requiredSections: [],
		lint: [{ id: 'hold-roles', severity: 'error', check: 'all_hold_items_have_role' }],
		reviewPolicy: { reviewers: [], depth: 'full', attestationRequired: true },
	},
	{
		id: 'hazop-worksheet',
		name: 'HAZOP worksheet',
		editor: 'worksheet',
		markdownTemplate: [
			'---',
			'type: hazop-worksheet',
			'id: DOC-0000',
			'title: HAZOP worksheet',
			'revision: A',
			'status: draft',
			'columns:',
			'  - { id: deviation, label: Deviation, type: text }',
			'  - { id: owner, label: Owner, type: role }',
			'---',
			'',
			'| id | deviation | owner |',
			'|---|---|---|',
		].join('\n'),
		requiredSections: [],
		lint: [{ id: 'row-owners', severity: 'error', check: 'every_row_has_owner' }],
		reviewPolicy: { reviewers: [], depth: 'full', attestationRequired: true },
	},
	{
		id: 'multidisciplinary-requisition',
		name: 'Multidisciplinary requisition package',
		editor: 'package',
		markdownTemplate: template(
			'multidisciplinary-requisition',
			'DOC-0000',
			'Requisition package',
			'## Process {#process owner=u-kari}',
		),
		requiredSections: [],
		lint: [{ id: 'no-questions', severity: 'error', check: 'no_open_questions' }],
		reviewPolicy: { reviewers: [], depth: 'skim', attestationRequired: true },
	},
];
