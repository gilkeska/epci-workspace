/**
 * Keska auth Connect API origin — same contract as platform `resolveKeskaAuthBaseUrl`.
 * Dev sets `VITE_KESKA_AUTH_URL` to auth2 while the SPA is served on `*.app.keska.dev`.
 */
export function resolveKeskaAuthBaseUrl(configured?: string | null, origin?: string): string {
	const raw = configured?.trim();
	if (raw?.startsWith('http://') || raw?.startsWith('https://')) {
		return raw.replace(/\/$/, '');
	}

	const fallbackOrigin = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
	return fallbackOrigin.replace(/\/$/, '');
}