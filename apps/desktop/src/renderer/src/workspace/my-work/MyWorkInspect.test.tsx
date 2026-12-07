import type { WorkItem } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ContentChromeProvider, useContentChromeTargets } from '../contentChrome';
import { MyWorkScreen } from '../MyWorkScreen';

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

describe('My Work inspect', () => {
	it('opens the task sheet from the list title', async () => {
		render(<Host />);
		fireEvent.click(screen.getByRole('button', { name: 'Issue blind list' }));
		expect(await screen.findByRole('dialog')).toBeTruthy();
		expect(screen.getAllByText('Issue blind list').length).toBeGreaterThan(0);
	});
});