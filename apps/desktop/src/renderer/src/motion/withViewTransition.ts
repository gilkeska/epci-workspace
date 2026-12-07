import { flushSync } from 'react-dom';

/** Crossfade the named surface. Falls through when the browser, or the person, skips motion. */
export function withViewTransition(commit: () => void): void {
	if (typeof document === 'undefined') {
		commit();
		return;
	}
	const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	const start = document.startViewTransition?.bind(document);
	if (reduced || typeof start !== 'function') {
		commit();
		return;
	}
	start(() => {
		flushSync(commit);
	});
}
