import type { WorkItem } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
			<MyWorkScreen
				items={[item]}
				projects={[{ id: 'p1', title: 'Refinery turnaround', frameAgreementId: 'frame' }]}
				defaultProjectTitle="Refinery turnaround"
			/>
		</ContentChromeProvider>
	);
}

describe('My Work board', () => {
	it('moves a card into another lane', async () => {
		render(<Host />);
		fireEvent.click(await screen.findByRole('tab', { name: 'Board' }));

		const card = await screen.findByRole('article', { name: 'Issue blind list' });
		const pendingColumn = document.querySelector('[data-group-key="Pending"]');
		const doneColumn = document.querySelector('[data-group-key="Done"]');
		expect(pendingColumn?.contains(card)).toBe(true);

		const dataTransfer = {
			data: {} as Record<string, string>,
			setData(type: string, value: string) {
				this.data[type] = value;
			},
			getData(type: string) {
				return this.data[type] ?? '';
			},
			effectAllowed: 'move' as const,
			dropEffect: 'move' as const,
		};
		fireEvent.dragStart(card, { dataTransfer });
		fireEvent.dragOver(doneColumn!, { dataTransfer });
		fireEvent.drop(doneColumn!, { dataTransfer });

		await waitFor(() => {
			const moved = screen.getByRole('article', { name: 'Issue blind list' });
			expect(doneColumn?.contains(moved)).toBe(true);
		});
		expect(pendingColumn?.contains(screen.getByRole('article', { name: 'Issue blind list' }))).toBe(false);
	});
});