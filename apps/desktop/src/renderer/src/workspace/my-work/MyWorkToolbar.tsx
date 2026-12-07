import type { WorkItem } from '@epci/client';
import type { UserFilter } from '@platform/klibdata';
import { RecordToolbar } from '@platform/klibrecords/shared/toolbar/RecordToolbar';
import { useMemo } from 'react';
import { buildWorkItemFilterFields, WORK_GROUP_COLUMN_CATALOG } from './workItemUserFilters';

export function MyWorkToolbar({
	items,
	filters,
	onFilters,
	groupBy,
	onGroupBy,
	onCreate,
	hideGroup = false,
	className,
}: {
	items: readonly WorkItem[];
	filters: UserFilter[];
	onFilters: (next: UserFilter[]) => void;
	groupBy: string;
	onGroupBy: (next: string) => void;
	onCreate?: () => void;
	hideGroup?: boolean;
	className?: string;
}) {
	const fields = useMemo(() => buildWorkItemFilterFields(items), [items]);

	return (
		<div className={className ?? 'w-full min-w-0'}>
			<RecordToolbar
				fields={fields}
				filterFields={fields}
				filters={filters}
				onFilters={onFilters}
				groupBy={groupBy}
				onGroupBy={onGroupBy}
				columnCatalog={WORK_GROUP_COLUMN_CATALOG}
				create={Boolean(onCreate)}
				onCreate={onCreate}
				settings={false}
				group={!hideGroup}
			/>
		</div>
	);
}