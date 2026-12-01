import type { WorkItem } from '@epci/client';

/** Assigned work that is not finished. */
export function openAssignedCount(items: readonly WorkItem[]): number {
	return items.filter((item) => item.assigned && item.status !== 'Done').length;
}
