function decodeBase64Url(value: string): string | undefined {
	try {
		const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
		const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
		const binary = atob(padded);
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return new TextDecoder().decode(bytes);
	} catch {
		return undefined;
	}
}

const LABEL_CLAIMS = ['email', 'name', 'preferred_username'] as const;

export function readSessionLabel(token: string | null): string {
	if (!token) {
		return 'Signed in';
	}
	const payload = token.split('.')[1];
	if (!payload) {
		return 'Signed in';
	}
	const jsonText = decodeBase64Url(payload);
	if (!jsonText) {
		return 'Signed in';
	}
	try {
		const json = JSON.parse(jsonText) as Record<string, unknown>;
		for (const key of LABEL_CLAIMS) {
			const value = json[key];
			if (typeof value === 'string' && value.trim()) {
				return value.trim();
			}
		}
	} catch {
		return 'Signed in';
	}
	return 'Signed in';
}
