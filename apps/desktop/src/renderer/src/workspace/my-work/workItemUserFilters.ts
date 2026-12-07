import type { WorkItem } from '@epci/client';
import type { ColumnSetting, UserFilter } from '@platform/klibdata';
import type { ToolbarField } from '@platform/klibrecords/shared/toolbar/groupByOptions';
import { PRIORITY_ORDER, STATUS_ORDER } from './status';

export const WORK_GROUP_COLUMN_CATALOG: ColumnSetting[] = [
	{
		key: 'status',
		display_name: 'Status',
		type: 'status',
		real_type: 'enum',
		display: true,
		default_value: null,
	},
	{
		key: 'projectTitle',
		display_name: 'Project',
		type: 'projectTitle',
		real_type: 'enum',
		display: true,
		default_value: null,
	},
];

function distinctSorted(items: readonly WorkItem[], pick: (item: WorkItem) => string): string[] {
	const values = new Set(items.map(pick).filter(Boolean));
	return [...values].sort((a, b) => a.localeCompare(b));
}

function enumOptions(values: readonly string[]) {
	return values.map((value) => ({ label: value, value }));
}

function optionsInOrder(items: readonly WorkItem[], pick: (item: WorkItem) => string, order: readonly string[]) {
	const present = new Set(items.map(pick).filter(Boolean));
	return order.filter((value) => present.has(value));
}

export function buildWorkItemFilterFields(items: readonly WorkItem[]): ToolbarField[] {
	return [
		{
			key: 'status',
			title: 'Status',
			dtype: 'enum',
			options: enumOptions(optionsInOrder(items, (item) => item.status, STATUS_ORDER)),
		},
		{
			key: 'priority',
			title: 'Priority',
			dtype: 'enum',
			options: enumOptions(optionsInOrder(items, (item) => item.priority, PRIORITY_ORDER)),
		},
		{
			key: 'projectTitle',
			title: 'Project',
			dtype: 'enum',
			options: enumOptions(distinctSorted(items, (item) => item.projectTitle)),
		},
		{
			key: 'createdBy',
			title: 'Created by',
			dtype: 'enum',
			options: enumOptions(distinctSorted(items, (item) => item.createdBy)),
		},
		{
			key: 'assignee',
			title: 'Assignee',
			dtype: 'enum',
			options: enumOptions(distinctSorted(items, (item) => item.assignee)),
		},
		{
			key: 'startDate',
			title: 'Start date',
			dtype: 'date',
		},
		{
			key: 'endDate',
			title: 'End date',
			dtype: 'date',
		},
		{
			key: 'title',
			title: 'Title',
			dtype: 'text',
		},
	];
}

function readProp(item: WorkItem, key: string): string {
	switch (key) {
		case 'status':
			return item.status;
		case 'priority':
			return item.priority;
		case 'projectTitle':
			return item.projectTitle;
		case 'createdBy':
			return item.createdBy;
		case 'assignee':
			return item.assignee;
		case 'startDate':
			return item.startDate;
		case 'endDate':
			return item.endDate;
		case 'title':
			return item.title;
		default:
			return '';
	}
}

function matchesUserFilter(item: WorkItem, filter: UserFilter): boolean {
	const raw = readProp(item, filter.prop);
	const { value, action } = filter;

	if (action === 'in' && Array.isArray(value)) {
		return value.map(String).includes(raw);
	}
	if (action === 'not_in' && Array.isArray(value)) {
		return !value.map(String).includes(raw);
	}
	if (action === '!=') {
		return raw !== String(value);
	}
	if (action === 'drange' && Array.isArray(value)) {
		const start = String(value[0] ?? '');
		const end = String(value[1] ?? start);
		if (!raw) return false;
		return raw >= start && raw <= end;
	}
	if (action === '~') {
		const needle = String(value).toLowerCase();
		return raw.toLowerCase().includes(needle);
	}
	if (action === '=' || action === '===') {
		return raw === String(value);
	}
	return true;
}

export function applyUserFiltersToWorkItems(items: readonly WorkItem[], filters: readonly UserFilter[]): WorkItem[] {
	if (filters.length === 0) return [...items];
	return items.filter((item) => filters.every((filter) => matchesUserFilter(item, filter)));
}