import type { WorkItem } from '@epci/client';

export type WorkItemPatch = Partial<Pick<WorkItem, 'title' | 'status' | 'priority' | 'startDate' | 'endDate'>>;

/** Assigned items on My Work are editable; following-only rows are read-only in the popover. */
export function canEditWorkItem(item: WorkItem): boolean {
	return item.assigned;
}