/** Loopback and Vite proxy prefix; renderer talks to keska-auth via `VITE_KESKA_AUTH_URL` unless same-origin is configured. */
export const AUTH_PREFIX = '/api/v1/auth';
export const WORKSPACE_PREFIX = '/api/v1/workspace';

export function authUpstream(): string {
	return process.env.AUTH_UPSTREAM ?? 'https://auth2.keska.dev';
}

export function workspaceUpstream(): string {
	return process.env.WORKSPACE_UPSTREAM ?? 'http://127.0.0.1:8787';
}

export function stripWorkspacePrefix(): boolean {
	return (process.env.WORKSPACE_STRIP_PREFIX ?? '1') !== '0';
}

export function embedWorkspace(): boolean {
	return (process.env.EPCI_EMBED_WORKSPACE ?? '1') !== '0';
}

export function rewriteWorkspacePath(path: string, strip: boolean): string {
	if (!strip) return path;
	if (path === WORKSPACE_PREFIX) return '/';
	if (path.startsWith(`${WORKSPACE_PREFIX}/`)) return path.slice(WORKSPACE_PREFIX.length) || '/';
	return path;
}
