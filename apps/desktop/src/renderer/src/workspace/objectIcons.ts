import type { LibraryKindName, PlanNode, WorkModuleId } from '@epci/client';

/** Lucide names that exist in the @keska/ui registry. Unknown names draw HelpCircle. */

export const PLAN_ICONS: Record<PlanNode['kind'], string> = {
	project: 'Briefcase',
	phase: 'Layers',
	'activity-group': 'Blocks',
	activity: 'Activity',
	task: 'ListTodo',
	milestone: 'Flag',
};

export const LIBRARY_ICONS: Record<LibraryKindName, string> = {
	phase: 'Layers',
	'activity-group': 'Blocks',
	activity: 'Activity',
	task: 'ListTodo',
	workorder: 'ClipboardList',
	deliverable: 'FileCheck',
	milestone: 'Flag',
	document: 'FileText',
	'purchase-order': 'Receipt',
	'purchase-order-item': 'Package',
};

export const MODULE_ICONS: Record<WorkModuleId, string> = {
	overview: 'LayoutDashboard',
	plan: 'ChartGantt',
	library: 'Library',
	diary: 'NotebookPen',
	procurement: 'Package',
	estimation: 'Calculator',
};

export const CATALOG_ICONS = {
	storage: 'Warehouse',
	plant: 'Factory',
	frame: 'Handshake',
	asset: 'Building2',
	'norm-library': 'Library',
	norm: 'Ruler',
	'work-pattern': 'Clock',
} as const;
