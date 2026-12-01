import type { LibraryKindName, LibraryRecord } from '@epci/client';

export type LibraryColumn = {
	label: string;
	badge?: boolean;
	read: (row: LibraryRecord) => string;
};

function hours(value: number): string {
	return value.toLocaleString('en-US');
}

export const LIBRARY_COLUMNS: Record<LibraryKindName, LibraryColumn[]> = {
	phase: [
		{ label: 'Project', read: (row) => (row.type === 'phase' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'phase' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'phase' ? row.status : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'phase' ? row.assignee : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'phase' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'phase' ? row.endDate : '') },
		{ label: 'Planned hours', read: (row) => (row.type === 'phase' ? hours(row.plannedHours) : '') },
		{ label: 'Progress', read: (row) => (row.type === 'phase' ? `${row.progress}%` : '') },
	],
	'activity-group': [
		{ label: 'Project', read: (row) => (row.type === 'activity-group' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'activity-group' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'activity-group' ? row.status : '') },
		{ label: 'Priority', read: (row) => (row.type === 'activity-group' ? row.priority : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'activity-group' ? row.assignee : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'activity-group' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'activity-group' ? row.endDate : '') },
	],
	activity: [
		{ label: 'Project', read: (row) => (row.type === 'activity' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'activity' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'activity' ? row.status : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'activity' ? row.assignee : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'activity' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'activity' ? row.endDate : '') },
		{ label: 'Planned hours', read: (row) => (row.type === 'activity' ? hours(row.plannedHours) : '') },
		{ label: 'Progress', read: (row) => (row.type === 'activity' ? `${row.progress}%` : '') },
	],
	task: [
		{ label: 'Project', read: (row) => (row.type === 'task' ? row.projectTitle : '') },
		{ label: 'Priority', read: (row) => (row.type === 'task' ? row.priority : '') },
		{ label: 'Title', read: (row) => (row.type === 'task' ? row.title : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'task' ? row.assignee : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'task' ? row.status : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'task' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'task' ? row.endDate : '') },
	],
	workorder: [
		{ label: 'Project', read: (row) => (row.type === 'workorder' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'workorder' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'workorder' ? row.status : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'workorder' ? row.assignee : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'workorder' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'workorder' ? row.endDate : '') },
		{ label: 'Planned hours', read: (row) => (row.type === 'workorder' ? hours(row.plannedHours) : '') },
		{ label: 'Progress', read: (row) => (row.type === 'workorder' ? `${row.progress}%` : '') },
	],
	deliverable: [
		{ label: 'Project', read: (row) => (row.type === 'deliverable' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'deliverable' ? row.title : '') },
		{ label: 'Type', read: (row) => (row.type === 'deliverable' ? row.deliveryType : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'deliverable' ? row.status : '') },
		{ label: 'Assigned To', read: (row) => (row.type === 'deliverable' ? row.assignee : '') },
		{ label: 'Start Date', read: (row) => (row.type === 'deliverable' ? row.startDate : '') },
		{ label: 'End Date', read: (row) => (row.type === 'deliverable' ? row.endDate : '') },
	],
	milestone: [
		{ label: 'Project', read: (row) => (row.type === 'milestone' ? row.projectTitle : '') },
		{ label: 'Title', read: (row) => (row.type === 'milestone' ? row.title : '') },
		{ label: 'End Date', read: (row) => (row.type === 'milestone' ? row.endDate : '') },
		{ label: 'Type', read: (row) => (row.type === 'milestone' ? row.milestoneType : '') },
	],
	document: [
		{ label: 'Document', read: (row) => (row.type === 'document' ? row.docId : '') },
		{ label: 'Title', read: (row) => (row.type === 'document' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'document' ? row.status : '') },
		{ label: 'Project', read: (row) => (row.type === 'document' ? row.projectTitle : '') },
	],
	'purchase-order': [
		{ label: 'PO number', read: (row) => (row.type === 'purchase-order' ? row.poNumber : '') },
		{ label: 'Title', read: (row) => (row.type === 'purchase-order' ? row.title : '') },
		{ label: 'Purchaser', read: (row) => (row.type === 'purchase-order' ? row.purchaser : '') },
		{ label: 'PO date', read: (row) => (row.type === 'purchase-order' ? row.poDate : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'purchase-order' ? row.status : '') },
	],
	'purchase-order-item': [
		{ label: 'Title', read: (row) => (row.type === 'purchase-order-item' ? row.title : '') },
		{ label: 'Status', badge: true, read: (row) => (row.type === 'purchase-order-item' ? row.status : '') },
		{
			label: 'Quantity',
			read: (row) => (row.type === 'purchase-order-item' ? `${row.quantity} ${row.unit}` : ''),
		},
		{ label: 'Delivery date', read: (row) => (row.type === 'purchase-order-item' ? row.deliveryDate : '') },
	],
};
