const OAUTH_HOST_SUFFIXES = [
	'google.com',
	'youtube.com',
	'googleusercontent.com',
	'googleapis.com',
	'gstatic.com',
	'apple.com',
	'appleid.apple.com',
];

function isOauthHost(hostname: string): boolean {
	return OAUTH_HOST_SUFFIXES.some((suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`));
}

export function isAllowedAppNavigation(url: string, appOrigin: string): boolean {
	try {
		const target = new URL(url);
		if (target.protocol !== 'https:' && target.protocol !== 'http:') {
			return false;
		}
		if (target.origin === appOrigin) {
			return true;
		}
		const host = target.hostname;
		if (host === 'auth2.keska.dev' || host === 'auth.keska.dev' || host.endsWith('.keska.dev')) {
			return true;
		}
		if (isOauthHost(host)) {
			return true;
		}
		return false;
	} catch {
		return false;
	}
}
