import type { Project } from '@epci/client';
import { fireEvent, render, screen } from '@testing-library/react';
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
		expect(await screen.findByText('Keep typing to narrow')).toBeTruthy();
		expect(screen.getByText('Keep typing to narrow').parentElement?.className).toContain('max-h-64');
		expect(screen.getAllByRole('menuitem').length).toBe(50);

		fireEvent.change(screen.getByRole('textbox', { name: 'Filter projects' }), { target: { value: 'refinery' } });
		expect(await screen.findByRole('menuitem', { name: 'Refinery turnaround' })).toBeTruthy();
		expect(screen.getAllByRole('menuitem').length).toBe(1);
		expect(screen.queryByText('Keep typing to narrow')).toBeNull();

		fireEvent.click(screen.getByRole('menuitem', { name: 'Refinery turnaround' }));
		expect(onProjectChange).toHaveBeenCalledWith('project-3');
	});
});
