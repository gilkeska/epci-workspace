import { describe, expect, it } from 'vitest';
import { navIdToSelection, selectionToNavId } from './workspaceNavIds';

describe('workspaceNavIds', () => {
	it('round-trips navigation ids', () => {
		const cases = [
			{ kind: 'global', id: 'global-my-work' },
			{ kind: 'project', id: 'project-refinery-ta' },
			{ kind: 'phase', id: 'phase-planning' },
			{ kind: 'session', threadId: 'thread-turnaround' },
		] as const;

		for (const selection of cases) {
			const navId = selectionToNavId(selection);
			expect(navIdToSelection(navId)).toEqual(selection);
		}
	});
});
