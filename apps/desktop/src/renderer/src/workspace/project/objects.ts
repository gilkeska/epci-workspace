import type { WorkModuleView } from '@epci/client';

export function ofType<T extends WorkModuleView['objects'][number]['type']>(
	objects: WorkModuleView['objects'],
	type: T,
): Extract<WorkModuleView['objects'][number], { type: T }>[] {
	return objects.filter(
		(object): object is Extract<WorkModuleView['objects'][number], { type: T }> => object.type === type,
	);
}
