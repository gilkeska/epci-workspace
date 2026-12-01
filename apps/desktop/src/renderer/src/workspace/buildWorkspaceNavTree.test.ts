import type { Phase, Thread } from '@epci/client';
import { describe, expect, it } from 'vitest';
import {
	buildWorkspaceNavTree,
	navIdTouchesProjectTree,
	phaseGroupIdForActiveSession,
	phaseGroupNavId,
} from './buildWorkspaceNavTree';

const phases: Phase[] = [
	{ id: 'phase-a', projectId: 'p1', title: 'Planning', sortOrder: 1 },
	{ id: 'phase-b', projectId: 'p1', title: 'Execution', sortOrder: 2 },
];

const threads: Thread[] = [
	{
		id: 's1',
		title: 'Project chat',
		updatedAtUnixMs: 2,
		documentIds: [],
		parentKind: 'project',
		parentId: 'p1',
		archivedAtUnixMs: 0,
	},
	{
		id: 's2',
		title: 'Phase chat',
		updatedAtUnixMs: 1,
		documentIds: [],
		parentKind: 'phase',
		parentId: 'phase-a',
		archivedAtUnixMs: 0,
	},
	{
		id: 's-archived',
		title: 'Hidden',
		updatedAtUnixMs: 3,
		documentIds: [],
		parentKind: 'project',
		parentId: 'p1',
		archivedAtUnixMs: 10,
	},
];

describe('buildWorkspaceNavTree', () => {
	it('groups active sessions under the current project and phases', () => {
		const tree = buildWorkspaceNavTree(threads, 'p1', phases);
		expect(tree.projectSessions.map((thread) => thread.id)).toEqual(['s1']);
		expect(tree.phaseSessions.get('phase-a')?.map((thread) => thread.id)).toEqual(['s2']);
		expect(tree.phaseSessions.get('phase-b')).toBeUndefined();
	});

	it('detects project tree membership and phase group for active session', () => {
		expect(navIdTouchesProjectTree('project:p1', 'p1', phases, threads)).toBe(true);
		expect(navIdTouchesProjectTree('session:s2', 'p1', phases, threads)).toBe(true);
		expect(navIdTouchesProjectTree('global:global-my-work', 'p1', phases, threads)).toBe(false);
		expect(phaseGroupIdForActiveSession('session:s2', threads)).toBe(phaseGroupNavId('phase-a'));
	});
});
