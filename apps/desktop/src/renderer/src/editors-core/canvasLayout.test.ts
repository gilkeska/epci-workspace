import { describe, expect, it } from 'vitest';
import { clampCanvasFraction, loadCanvasFraction, saveCanvasFraction, snapCanvasFraction } from './canvasLayout';

function memoryStorage(initial: Record<string, string> = {}) {
	const store = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => {
			store.set(key, value);
		},
	};
}

describe('clampCanvasFraction', () => {
	it('clamps to the 20–92 band and defaults NaN to half', () => {
		expect(clampCanvasFraction(0.1)).toBe(0.2);
		expect(clampCanvasFraction(0.99)).toBe(0.92);
		expect(clampCanvasFraction(Number.NaN)).toBe(0.5);
		expect(clampCanvasFraction(0.42)).toBe(0.42);
	});
});

describe('snapCanvasFraction', () => {
	it('snaps near 30/70 and 70/30', () => {
		expect(snapCanvasFraction(0.31)).toBe(0.3);
		expect(snapCanvasFraction(0.69)).toBe(0.7);
		expect(snapCanvasFraction(0.28)).toBe(0.3);
	});

	it('leaves mid-band fractions alone', () => {
		expect(snapCanvasFraction(0.5)).toBe(0.5);
		expect(snapCanvasFraction(0.45)).toBe(0.45);
	});
});

describe('canvas divider persistence', () => {
	it('round-trips the snapped fraction', () => {
		const storage = memoryStorage();
		expect(saveCanvasFraction(0.69, storage)).toBe(0.7);
		expect(loadCanvasFraction(storage)).toBe(0.7);
	});

	it('returns null when nothing was saved or the value is corrupt', () => {
		expect(loadCanvasFraction(memoryStorage())).toBeNull();
		expect(loadCanvasFraction(memoryStorage({ 'epci.canvas.dividerFraction': 'junk' }))).toBeNull();
	});

	it('survives a throwing store', () => {
		const throwing = {
			getItem: () => {
				throw new Error('nope');
			},
			setItem: () => {
				throw new Error('nope');
			},
		};
		expect(saveCanvasFraction(0.5, throwing)).toBe(0.5);
	});
});
