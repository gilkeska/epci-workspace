import { vi } from 'vitest';

/** Side-effect import: keeps real `Gantt`; stubs workflow canvas only. */
vi.mock('@keska/canvas', async (importOriginal) => {
	const mod = await importOriginal<typeof import('@keska/canvas')>();
	return {
		...mod,
		KCanvas: () => null,
		chromeHeaderDynamicObjectNode: (node: { id: string }) => node,
	};
});