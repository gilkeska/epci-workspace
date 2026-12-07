export function errorMessage(error: unknown, fallback: string): string {
	return error instanceof Error ? error.message : fallback;
}

/** Plain-language copy for banners (spec 14.H.15 — no raw codes). */
export function userFacingError(
	error: unknown,
	fallback: string,
): { title: string; detail: string; variant: 'danger' | 'info' } {
	const raw = errorMessage(error, fallback).trim();
	const lower = raw.toLowerCase();

	if (lower.includes('not_found') || /\bnot found\b/.test(lower) || lower.includes('missing document')) {
		return {
			variant: 'info',
			title: 'Document unavailable',
			detail: 'This document was deleted, or you don’t have access. Close the tab or pick another document.',
		};
	}
	if (lower.includes('failed precondition') || lower.includes('conflict') || lower.includes('stale revision')) {
		return {
			variant: 'info',
			title: 'Edits overlapped',
			detail: 'Someone else saved first. Use the banner on the document to compare or keep your version.',
		};
	}
	if (lower.includes('network') || lower.includes('fetch')) {
		return {
			variant: 'danger',
			title: 'Connection problem',
			detail: 'Could not reach the workspace. Retry when you are back online.',
		};
	}

	return {
		variant: 'danger',
		title: fallback.replace(/\.$/, '') || 'Could not complete that',
		detail: raw || fallback,
	};
}
