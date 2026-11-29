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
	return { pathname: '/app', search: '' };
}
