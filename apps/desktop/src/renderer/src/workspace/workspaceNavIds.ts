import type { WorkspaceSelection } from './workspaceSelection';

export function selectionToNavId(selection: WorkspaceSelection): string {
	if (selection.kind === 'session') return `session:${selection.threadId}`;
	return `${selection.kind}:${selection.id}`;
}

export function navIdToSelection(navId: string): WorkspaceSelection | null {
	if (navId.startsWith('session:')) {
		return { kind: 'session', threadId: navId.slice('session:'.length) };
	}
	if (navId.startsWith('global:')) {
		return { kind: 'global', id: navId.slice('global:'.length) };
	}
	if (navId.startsWith('project:')) {
		return { kind: 'project', id: navId.slice('project:'.length) };
	}
	if (navId.startsWith('phase:')) {
		return { kind: 'phase', id: navId.slice('phase:'.length) };
	}
	return null;
}
