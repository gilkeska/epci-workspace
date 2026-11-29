import { readPostLoginPath } from '@keska/auth-core';

/** Same-origin relative return paths only; auth routes collapse to home. */
export function sanitizeReturnTo(path?: string | null): string {
	if (!path) return '/';
	if (!path.startsWith('/') || path.startsWith('//')) return '/';

	const pathname = (path.split(/[?#]/)[0] ?? path).replace(/\/+$/, '') || '/';
	if (pathname === '/login' || pathname === '/callback') return '/';

	return path;
}

export function hasOAuthRecoveryQuery(search = ''): boolean {
	const raw = search || (typeof window !== 'undefined' ? window.location.search : '');
	return new URLSearchParams(raw).has('auth');
}

/**
 * keska-auth redirects web OAuth to the SPA origin root (`/?auth=…`).
 * `auth=complete` is handled on the route that mounts recovery UI; other states belong on `/login`.
 */
export function forwardOAuthRecoveryToLoginIfNeeded(): boolean {
	if (typeof window === 'undefined' || window.location.pathname === '/login') {
		return false;
	}
	if (!hasOAuthRecoveryQuery()) {
		return false;
	}

	const params = new URLSearchParams(window.location.search);
	if (params.get('auth') === 'complete') {
		return false;
	}

	if (!params.has('returnTo')) {
		const persisted = readPostLoginPath();
		if (persisted) {
			const safe = sanitizeReturnTo(persisted);
			if (safe !== '/') {
				params.set('returnTo', safe);
			}
		} else {
			const pathOnly = sanitizeReturnTo(window.location.pathname);
			if (pathOnly !== '/') {
				params.set('returnTo', pathOnly);
			}
		}
	}

	const qs = params.toString();
	const target = qs ? `/login?${qs}` : '/login';
	window.location.replace(target);
	return true;
}
