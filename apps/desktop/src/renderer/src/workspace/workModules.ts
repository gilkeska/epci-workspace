import type { WorkModuleId } from '@epci/client';

export const WORK_MODULES: { id: WorkModuleId; label: string }[] = [
	{ id: 'overview', label: 'Overview' },
	{ id: 'plan', label: 'Plan' },
	{ id: 'library', label: 'Library' },
	{ id: 'diary', label: 'Diary' },
	{ id: 'procurement', label: 'Procurement' },
	{ id: 'estimation', label: 'Estimation' },
];

export function modulesForScope(kind: 'project' | 'phase'): { id: WorkModuleId; label: string }[] {
	if (kind === 'project') return WORK_MODULES;
	return WORK_MODULES.filter((module) => module.id !== 'diary');
}

export function moduleLabel(id: WorkModuleId): string {
	return WORK_MODULES.find((module) => module.id === id)?.label ?? id;
}
