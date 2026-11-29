import { describe, expect, it } from 'vitest';
import { rewriteWorkspacePath } from './upstream';

describe('rewriteWorkspacePath', () => {
	it('strips the workspace prefix used by the app origin', () => {
		expect(rewriteWorkspacePath('/api/v1/workspace', true)).toBe('/');
		expect(rewriteWorkspacePath('/api/v1/workspace/keska.epci.workspace.v1.ThreadService/ListThreads', true)).toBe(
			'/keska.epci.workspace.v1.ThreadService/ListThreads',
		);
	});

	it('keeps the prefix when the upstream already serves it', () => {
		expect(rewriteWorkspacePath('/api/v1/workspace/keska.epci.workspace.v1.ThreadService/ListThreads', false)).toBe(
			'/api/v1/workspace/keska.epci.workspace.v1.ThreadService/ListThreads',
		);
	});
});
