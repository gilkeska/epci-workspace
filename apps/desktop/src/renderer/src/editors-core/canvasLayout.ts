/**
 * Canvas divider layout (spec 6.1): the session/chat canvas split remembers
 * its position across reloads and snaps near the 30/70 and 70/30 balance
 * points so dragging near them settles into a predictable share. The drag
 * gutter itself lives in the workspace shell; this module owns the maths
 * and persistence so the renderer can pass the remembered fraction back in
 * as the shell's opening width.
 */

export const CANVAS_DIVIDER_STORAGE_KEY = 'epci.canvas.dividerFraction';

/** Companion share of the canvas row, 0..1. */
export type CanvasFraction = number;

export const CANVAS_MIN_FRACTION = 0.2;
/** Companion may take most of the row; the chat keeps a slim column. */
export const CANVAS_MAX_FRACTION = 0.92;

/** Snap targets: 30/70 and 70/30 balance points. */
export const CANVAS_SNAP_FRACTIONS: CanvasFraction[] = [0.3, 0.7];

export const CANVAS_SNAP_THRESHOLD = 0.03;

export function clampCanvasFraction(fraction: CanvasFraction): CanvasFraction {
	if (!Number.isFinite(fraction)) return 0.5;
	return Math.min(CANVAS_MAX_FRACTION, Math.max(CANVAS_MIN_FRACTION, fraction));
}

/**
 * Snap a fraction to the nearest 30/70 or 70/30 point when it falls inside
 * the threshold band, otherwise return the clamped fraction unchanged.
 */
export function snapCanvasFraction(
	fraction: CanvasFraction,
	threshold: number = CANVAS_SNAP_THRESHOLD,
): CanvasFraction {
	const clamped = clampCanvasFraction(fraction);
	for (const target of CANVAS_SNAP_FRACTIONS) {
		if (Math.abs(clamped - target) <= threshold) return target;
	}
	return clamped;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
	try {
		return typeof window !== 'undefined' ? window.localStorage : null;
	} catch {
		return null;
	}
}

/** Read the remembered divider fraction, or null when nothing was saved. */
export function loadCanvasFraction(storage?: StorageLike | null): CanvasFraction | null {
	const store = storage === undefined ? defaultStorage() : storage;
	if (!store) return null;
	let raw: string | null;
	try {
		raw = store.getItem(CANVAS_DIVIDER_STORAGE_KEY);
	} catch {
		return null;
	}
	if (!raw) return null;
	const fraction = Number(raw);
	return Number.isFinite(fraction) ? clampCanvasFraction(fraction) : null;
}

/**
 * Remember the divider fraction. The stored value is snapped, so a drag
 * that ended near a 30/70 or 70/30 point reopens exactly on that point.
 */
export function saveCanvasFraction(fraction: CanvasFraction, storage?: StorageLike | null): CanvasFraction {
	const store = storage === undefined ? defaultStorage() : storage;
	const snapped = snapCanvasFraction(fraction);
	if (store) {
		try {
			store.setItem(CANVAS_DIVIDER_STORAGE_KEY, String(snapped));
		} catch {
			// Private mode / quota: the position simply is not remembered.
		}
	}
	return snapped;
}
