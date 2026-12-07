import { describe, expect, it } from 'vitest';
import type { DocumentTypeDef } from '../types';
import { lintDocument } from './lintDocument';
import type { ParsedDoc } from './parseDocumentMarkdown';

const TYPE: DocumentTypeDef = {
	id: 'probe',
	name: 'Probe',
	editor: 'document',
	markdownTemplate: '',
	requiredSections: ['purpose'],
	lint: [
		{ id: 'required-filled', severity: 'error', check: 'required_section_filled' },
		{ id: 'fact-source', severity: 'error', check: 'fact_has_source' },
		{ id: 'no-decisions', severity: 'error', check: 'no_open_decisions' },
		{ id: 'no-questions', severity: 'warning', check: 'no_open_questions' },
		{ id: 'refs-ok', severity: 'error', check: 'refs_resolve' },
		{ id: 'hold-roles', severity: 'error', check: 'all_hold_items_have_role' },
		{ id: 'row-owners', severity: 'error', check: 'every_row_has_owner' },
	],
	reviewPolicy: { reviewers: [], depth: 'skim', attestationRequired: false },
};

function docWith(sections: ParsedDoc['sections']): ParsedDoc {
	return {
		frontMatter: { type: 'probe', id: 'DOC-1', title: 'Probe', revision: 'A', status: 'draft' },
		kind: 'document',
		sections,
	};
}

describe('lintDocument', () => {
	it('flags an empty required section', () => {
		const results = lintDocument(
			docWith([{ id: 'purpose', title: 'Purpose', flags: { required: true }, blocks: [] }]),
			TYPE,
			[],
		);
		expect(results).toMatchObject([{ ruleId: 'required-filled', severity: 'error', sectionId: 'purpose' }]);
	});

	it('flags facts without sources, open decisions and questions, and unknown tags', () => {
		const parsed = docWith([
			{
				id: 'purpose',
				title: 'Purpose',
				flags: {},
				blocks: [{ kind: 'text', lines: ['Filled.'] }],
			},
			{
				id: 'data',
				title: 'Data',
				flags: {},
				blocks: [
					{ kind: 'fact', key: 'pressure', value: '25 bar' },
					{ kind: 'decision', id: 'd1', state: 'open', text: 'Which spade?' },
					{ kind: 'open-question', id: 'q1', text: 'How long?' },
					{ kind: 'ref', targetType: 'tag', target: '20-X-999' },
				],
			},
		]);
		const results = lintDocument(parsed, TYPE, ['20-V-101']);
		expect(results.map((item) => item.ruleId).sort()).toEqual([
			'fact-source',
			'no-decisions',
			'no-questions',
			'refs-ok',
		]);
		expect(results.find((item) => item.ruleId === 'no-questions')?.severity).toBe('warning');
	});

	it('flags hold items without a role', () => {
		const parsed = docWith([
			{
				id: 'prep',
				title: 'Preparation',
				flags: {},
				blocks: [{ kind: 'item', id: 'c1', state: 'open', hold: true, text: 'Permit' }],
			},
		]);
		expect(lintDocument(parsed, TYPE, []).map((item) => item.ruleId)).toEqual(['required-filled', 'hold-roles']);
	});

	it('flags worksheet rows without an owner', () => {
		const parsed: ParsedDoc = {
			frontMatter: {
				type: 'probe',
				id: 'DOC-2',
				title: 'Probe',
				revision: 'A',
				status: 'draft',
				columns: [{ id: 'owner', label: 'Owner', type: 'role' }],
			},
			kind: 'worksheet',
			sections: [],
			worksheet: {
				header: ['id', 'owner'],
				rows: [
					{ id: 'r1', cells: { id: 'r1', owner: 'process' } },
					{ id: 'r2', cells: { id: 'r2', owner: '' } },
				],
			},
		};
		const results = lintDocument(parsed, TYPE, []);
		// The fixture has no sections at all, so the missing required 'purpose'
		// section correctly fails required-filled alongside the row-owners error.
		expect(results).toMatchObject([
			{ ruleId: 'required-filled', sectionId: 'purpose' },
			{ ruleId: 'row-owners', rowId: 'r2' },
		]);
	});
});
