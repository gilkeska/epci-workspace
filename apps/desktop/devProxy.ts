/** Dev upstream proxies. Renderer auth uses `VITE_KESKA_AUTH_URL` (auth2); these prefixes serve workspace and packaged loopback. */
import type { ProxyOptions } from 'vite';
import {
	AUTH_PREFIX,
	authUpstream,
	rewriteWorkspacePath,
	stripWorkspacePrefix,
	WORKSPACE_PREFIX,
	workspaceUpstream,
} from './src/shared/upstream';

export function devProxy(): Record<string, ProxyOptions> {
	const strip = stripWorkspacePrefix();
	return {
		[AUTH_PREFIX]: {
			target: authUpstream(),
			changeOrigin: true,
		},
		[WORKSPACE_PREFIX]: {
			target: workspaceUpstream(),
			changeOrigin: true,
			rewrite: (path) => rewriteWorkspacePath(path, strip),
		},
	};
}
