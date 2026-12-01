import type { Phase, Thread } from '@epci/client';

export type WorkspaceNavTree = {
	projectSessions: Thread[];
	phaseSessions: Map<string, Thread[]>;
};

function sortByNewest(threads: Thread[]): Thread[] {
	return [...threads].sort((left, right) => {
		if (right.updatedAtUnixMs !== left.updatedAtUnixMs) return right.updatedAtUnixMs - left.updatedAtUnixMs;
		return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
	});
}

export function buildWorkspaceNavTree(threads: Thread[], projectId: string, phases: Phase[]): WorkspaceNavTree {
	const projectSessions: Thread[] = [];
	const phaseSessions = new Map<string, Thread[]>();
	const phaseIds = new Set(phases.map((phase) => phase.id));

	for (const thread of threads) {
		if (thread.archivedAtUnixMs > 0) continue;
		if (thread.parentKind === 'project' && thread.parentId === projectId) {
			projectSessions.push(thread);
		}
		if (thread.parentKind === 'phase' && thread.parentId && phaseIds.has(thread.parentId)) {
			const list = phaseSessions.get(thread.parentId) ?? [];
			list.push(thread);
			phaseSessions.set(thread.parentId, list);
		}
	}

	return {
		projectSessions: sortByNewest(projectSessions),
		phaseSessions: new Map(
			[...phaseSessions.entries()].map(([phaseId, sessions]) => [phaseId, sortByNewest(sessions)] as const),
		),
	};
}

export function phaseGroupNavId(phaseId: string): string {
	return `phase-group:${phaseId}`;
}

export function navIdTouchesProjectTree(
	activeNavId: string,
	projectId: string,
	phases: Phase[],
	threads: Thread[],
): boolean {
	if (activeNavId === `project:${projectId}`) return true;
	if (!activeNavId.startsWith('session:')) return false;
	const threadId = activeNavId.slice('session:'.length);
	const thread = threads.find((item) => item.id === threadId);
	if (!thread) return false;
	if (thread.parentKind === 'project' && thread.parentId === projectId) return true;
	if (thread.parentKind === 'phase') {
		return phases.some((phase) => phase.id === thread.parentId && phase.projectId === projectId);
	}
	return false;
}

export function phaseGroupIdForActiveSession(activeNavId: string, threads: Thread[]): string | null {
	if (!activeNavId.startsWith('session:')) return null;
	const threadId = activeNavId.slice('session:'.length);
	const thread = threads.find((item) => item.id === threadId);
	if (!thread || thread.parentKind !== 'phase' || !thread.parentId) return null;
	return phaseGroupNavId(thread.parentId);
}
