import type { WorkModuleView } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiaryScreen } from './DiaryScreen';

const view: WorkModuleView = {
	module: 'diary',
	description: '',
	metrics: [],
	rows: [],
	objects: [
		{
			type: 'diary-post',
			id: 'early',
			title: 'Window confirmed with operations',
			body: 'Shared offsites follow the same window.',
			postedOn: '2026-03-12',
			visibility: 'Project Visible',
			author: 'Amira Chen',
			related: ['Shared offsites'],
			tags: [],
			commentCount: 0,
			fileName: '',
			fileSizeBytes: 0,
			projectId: 'project-refinery-ta',
			phaseId: '',
		},
		{
			type: 'diary-post',
			id: 'late',
			title: 'Scaffold access agreed for the piperack',
			body: 'Construction can load the north piperack from week 32.',
			postedOn: '2026-04-16',
			visibility: 'Internal',
			author: 'Jonah Hale',
			related: ['North piperack'],
			tags: [],
			commentCount: 0,
			fileName: 'piperack-access.pdf',
			fileSizeBytes: 184320,
			projectId: 'project-refinery-ta',
			phaseId: '',
		},
	],
};

describe('DiaryScreen', () => {
	it('groups posts by day, newest first, with the author and the file', () => {
		render(<DiaryScreen view={view} />);
		const headings = screen.getAllByText(/^(12 Mar|16 Apr)$/);
		expect(headings.map((node) => node.textContent)).toEqual(['16 Apr', '12 Mar']);
		expect(screen.getAllByText('Thursday, 2026').length).toBeGreaterThan(0);
		expect(screen.getByText('Jonah Hale')).toBeTruthy();
		expect(screen.getByText('piperack-access.pdf')).toBeTruthy();
		expect(screen.getAllByRole('button', { name: '0 comments' })).toHaveLength(2);
		expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Filter' })).toBeTruthy();
	});

	it('filters posts by visibility', () => {
		render(<DiaryScreen view={view} />);
		fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
		fireEvent.click(screen.getByRole('checkbox', { name: 'Filter Internal' }));
		expect(screen.queryByText('Scaffold access agreed for the piperack')).toBeNull();
		expect(screen.getByText('Window confirmed with operations')).toBeTruthy();
	});
});
