import { hasOAuthRecoveryQuery } from './oauthRecovery';

/** Where `/` should send the user before the router paints. */
export function landingRoute(search: string): { pathname: '/login' | '/app'; search: string } {
	const normalized = search.startsWith('?') || search.length === 0 ? search : `?${search}`;
	if (hasOAuthRecoveryQuery(normalized) || new URLSearchParams(normalized.slice(1)).has('invite')) {
		return { pathname: '/login', search: normalized };
	}
	const params = new URLSearchParams(normalized.startsWith('?') ? normalized.slice(1) : normalized);
	if (params.has('error')) {
		return { pathname: '/login', search: normalized };
	}
	// Sign-in is the first screen. LoginRoute resumes a saved session from there,
	// so a slow auth check cannot sit on the boot mark.
	return { pathname: '/login', search: '' };
}
