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

export function moduleSectionTitle(id: WorkModuleId): string {
	switch (id) {
		case 'overview':
			return 'Attention';
		case 'plan':
			return 'Activities';
		case 'library':
			return 'Library';
		case 'diary':
			return 'Posts';
		case 'procurement':
			return 'Packages';
		case 'estimation':
			return 'Estimates';
	}
}

export function moduleColumns(id: WorkModuleId): [string, string, string] {
	switch (id) {
		case 'overview':
			return ['Item', 'Detail', 'Status'];
		case 'plan':
			return ['Activity', 'Hours', 'Progress'];
		case 'library':
			return ['Record', 'Kind', 'Status'];
		case 'diary':
			return ['Post', 'About', 'When'];
		case 'procurement':
			return ['Package', 'Scope', 'Status'];
		case 'estimation':
			return ['Estimate', 'Basis', 'Status'];
	}
}
