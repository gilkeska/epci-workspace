import type { Project } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProjectSectionChrome } from './rail/ProjectSectionChrome';

const projects: Project[] = Array.from({ length: 60 }, (_, index) => ({
	id: `project-${index}`,
	title: index === 3 ? 'Refinery turnaround' : `Package ${index}`,
	frameAgreementId: 'frame-1',
}));

describe('ProjectSectionChrome', () => {
	it('filters the list and keeps it to fifty rows', async () => {
		const onProjectChange = vi.fn();
		render(<ProjectSectionChrome projects={projects} projectId="project-0" onProjectChange={onProjectChange} />);
		fireEvent.click(screen.getByRole('button', { name: 'Switch project' }));
		expect((await screen.findAllByRole('option')).length).toBe(50);

		fireEvent.change(screen.getByRole('textbox', { name: 'Search options' }), { target: { value: 'refinery' } });
		await waitFor(() => {
			expect(screen.getAllByRole('option').length).toBe(1);
		});
		expect(screen.getByRole('option', { name: 'Refinery turnaround' })).toBeTruthy();

		fireEvent.click(screen.getByRole('option', { name: 'Refinery turnaround' }));
		expect(onProjectChange).toHaveBeenCalledWith('project-3');
	});
});