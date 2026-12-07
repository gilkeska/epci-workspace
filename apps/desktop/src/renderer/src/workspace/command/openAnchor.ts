import type { Anchor } from '@epci/client';

/**
 * Hand-off for "open at the right block": `openDocument` records the anchor
 * here so the document pane can pick it up when it mounts. Clearing is safe
 * to do more than once; missing anchors simply mean "open at the top".
 */
const KEY = 'epci:palette-open-anchor';

const memory = new Map<string, Anchor>();

export function rememberOpenAnchor(documentId: string, anchor: Anchor | undefined): void {
	if (anchor) memory.set(documentId, anchor);
	try {
		window.sessionStorage.setItem(KEY, JSON.stringify({ documentId, anchor: anchor ?? null }));
	} catch {
		// Session storage is a nicety; the in-memory hand-off still works.
	}
}

export function takeOpenAnchor(documentId: string): Anchor | undefined {
	const fromMemory = memory.get(documentId);
	if (fromMemory) {
		memory.delete(documentId);
		try {
			window.sessionStorage.removeItem(KEY);
		} catch {
			// Clearing is best-effort; the memory hand-off already happened.
		}
		return fromMemory;
	}
	try {
		const raw = window.sessionStorage.getItem(KEY);
		if (!raw) return undefined;
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed !== 'object' || parsed === null) return undefined;
		const { documentId: storedId, anchor } = parsed as { documentId?: unknown; anchor?: unknown };
		if (storedId !== documentId || typeof anchor !== 'object' || anchor === null) return undefined;
		const blockId = (anchor as { blockId?: unknown }).blockId;
		if (typeof blockId !== 'string') return undefined;
		window.sessionStorage.removeItem(KEY);
		return anchor as Anchor;
	} catch {
		return undefined;
	}
}
