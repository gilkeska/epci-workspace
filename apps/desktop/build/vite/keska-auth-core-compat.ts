import type { Plugin } from 'vite';

/**
 * Transforms applied while this app pins `@keska/ui` 6.5 with `@keska/auth-core` 7.5.x.
 * Remove when auth-core ships matching Callout variants and swallows aborted ViewTransitions.
 */

export function rewriteAuthCoreCallouts(code: string): string {
	return code.replaceAll('variant: "destructive"', 'variant: "danger"');
}

/** Matches compiled `authScreenShell.js` from `@keska/auth-core` (not only TS source). */
export function swallowAbortedAuthScreenTransitions(code: string): string {
	const pattern =
		/start\.call\(document, \(\) => \{\s*flushSync\(commit\);\s*\}\);\s*return;/;
	if (!pattern.test(code)) return code;
	return code.replace(
		pattern,
		'const __vt = start.call(document, () => { flushSync(commit); }); void __vt?.finished?.catch(() => {}); return;',
	);
}

function applyKeskaAuthCoreCompat(code: string, id: string): string | null {
	if (!id.includes('@keska/auth-core')) return null;
	let next = code;
	if (code.includes('destructive')) {
		next = rewriteAuthCoreCallouts(next);
	}
	if (id.includes('authScreenShell')) {
		next = swallowAbortedAuthScreenTransitions(next);
	}
	return next === code ? null : next;
}

export function keskaAuthCoreCompat(): Plugin {
	return {
		name: 'keska-auth-core-compat',
		enforce: 'pre',
		transform(code, id) {
			return applyKeskaAuthCoreCompat(code, id);
		},
	};
}