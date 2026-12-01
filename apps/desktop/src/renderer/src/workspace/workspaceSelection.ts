export type WorkspaceSelection =
	| { kind: 'global'; id: string }
	| { kind: 'project'; id: string }
	| { kind: 'phase'; id: string }
	| { kind: 'session'; threadId: string };

export function isSessionSelection(selection: WorkspaceSelection): selection is { kind: 'session'; threadId: string } {
	return selection.kind === 'session';
}

export function selectionKey(selection: WorkspaceSelection): string {
	if (selection.kind === 'session') return `session:${selection.threadId}`;
	return `${selection.kind}:${selection.id}`;
}
