import type { MouseEvent } from 'react';

/** Zero-size anchor at the pointer — same positioning model as the record context menu. */
export type InspectAnchor = Pick<MouseEvent, 'clientX' | 'clientY'>;

export function inspectAnchorFromEvent(event: Pick<MouseEvent, 'clientX' | 'clientY'>): InspectAnchor {
	return { clientX: event.clientX, clientY: event.clientY };
}

export function anchorAt(x: number, y: number) {
	return {
		getBoundingClientRect() {
			return DOMRect.fromRect({ x, y, width: 0, height: 0 });
		},
	};
}

export function resolveInspectAnchor(anchor: InspectAnchor) {
	return anchorAt(anchor.clientX, anchor.clientY);
}