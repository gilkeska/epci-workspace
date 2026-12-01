import type { WorkItem } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ContentChromeProvider, useContentChromeTargets } from './contentChrome';
import { MyWorkScreen } from './MyWorkScreen';

const item: WorkItem = {
	id: 'work-blinds',
	title: 'Issue blind list',
	projectTitle: 'Refinery turnaround',
	priority: 'Medium',
	status: 'Pending',
	startDate: '2026-11-05',
	endDate: '2026-11-30',
	createdBy: 'Richard Stahl',
	assignee: 'Richard Stahl',
	assigned: true,
	following: false,
};

function Host() {
	const chrome = useContentChromeTargets();
	return (
		<ContentChromeProvider leading={chrome.leading} trailing={chrome.trailing}>
			<header>
				<div ref={chrome.bindTrailing} />
			</header>
			<MyWorkScreen items={[item]} />
		</ContentChromeProvider>
	);
}

describe('My Work board', () => {
	it('moves a card into another lane', async () => {
		render(<Host />);
		fireEvent.click(await screen.findByRole('tab', { name: 'Board' }));

		const card = await screen.findByRole('button', { name: 'Issue blind list, Pending' });
		expect(screen.getByRole('region', { name: 'Pending' }).contains(card)).toBe(true);
		expect(screen.getAllByText('Drop work here').length).toBe(2);

		fireEvent.dragStart(card);
		fireEvent.drop(screen.getByRole('region', { name: 'Done' }));

		expect(
			screen
				.getByRole('region', { name: 'Done' })
				.contains(screen.getByRole('button', { name: 'Issue blind list, Done' })),
		).toBe(true);
		expect(screen.getByRole('region', { name: 'Pending' }).textContent).toContain('Drop work here');
	});
});
