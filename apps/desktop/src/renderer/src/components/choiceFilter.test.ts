import { describe, expect, it } from 'vitest';
import { toggleChoice } from './choiceFilter';

describe('toggleChoice', () => {
	it('starts from every option when the set is empty', () => {
		expect(toggleChoice(['Internal', 'Project Visible'], new Set(), 'Internal', false)).toEqual(
			new Set(['Project Visible']),
		);
	});

	it('narrows a selection', () => {
		expect(
			toggleChoice(['Internal', 'Project Visible', 'Hold'], new Set(['Internal']), 'Project Visible', true),
		).toEqual(new Set(['Internal', 'Project Visible']));
	});

	it('clears the set when every option is selected', () => {
		expect(toggleChoice(['Internal', 'Project Visible'], new Set(['Internal']), 'Project Visible', true)).toEqual(
			new Set(),
		);
	});
});
