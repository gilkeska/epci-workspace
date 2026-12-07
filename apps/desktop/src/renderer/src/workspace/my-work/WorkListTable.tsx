import type { WorkItem } from '@epci/client';
import {
	Badge,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	keskaSectionLabelClass,
} from '@keska/ui';
import { OpenCell } from '../../components/OpenCell';
import { inspectAnchorFromEvent, type InspectAnchor } from '../../components/inspectAnchor';
import { formatDay, formatWhen, formatWindow } from '../format';
import { PriorityMark, statusTone } from '../recordMarks';
import { useWorkItemInteractions } from './WorkItemInteractions';

type WorkListVariant = 'assigned' | 'following';

export function WorkListTable({
	variant,
	groups,
	groupBy,
	fill = false,
}: {
	variant: WorkListVariant;
	groups: { label: string; rows: WorkItem[] }[];
	/** When `projectTitle`, project sub-headers replace the Project column. */
	groupBy: string;
	fill?: boolean;
}) {
	const showProjectColumn = groupBy !== 'projectTitle';
	const columnCount = showProjectColumn ? 5 : 4;

	return (
		<Table density="comfortable" fill={fill} stickyFirstColumn>
			<TableHeader>
				<TableRow>
					<TableHead>Work</TableHead>
					{showProjectColumn ? <TableHead className="min-w-[11rem]">Project</TableHead> : null}
					<TableHead>Status</TableHead>
					<TableHead>{variant === 'following' ? 'Due' : 'Schedule'}</TableHead>
					<TableHead>{variant === 'following' ? 'Assignee' : 'Created by'}</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{groups.map((group) => (
					<GroupBlock
						key={group.label || 'all'}
						group={group}
						variant={variant}
						groupBy={groupBy}
						showProjectColumn={showProjectColumn}
						columnCount={columnCount}
					/>
				))}
			</TableBody>
		</Table>
	);
}

function GroupBlock({
	group,
	variant,
	groupBy,
	showProjectColumn,
	columnCount,
}: {
	group: { label: string; rows: WorkItem[] };
	variant: WorkListVariant;
	groupBy: string;
	showProjectColumn: boolean;
	columnCount: number;
}) {
	const { openItem, openItemMenu } = useWorkItemInteractions();

	return (
		<>
			{group.label ? (
				<TableRow>
					<TableCell colSpan={columnCount}>
						<div className="flex min-w-0 items-baseline gap-2 py-1">
							<span className={keskaSectionLabelClass}>{group.label}</span>
							<span className="text-xs tabular-nums text-muted-foreground">{group.rows.length}</span>
						</div>
					</TableCell>
				</TableRow>
			) : null}
			{group.rows.map((item) => (
				<TableRow
					key={item.id}
					className="cursor-pointer"
					onClick={(event) => openItem(item.id, inspectAnchorFromEvent(event))}
					onContextMenu={(event) => openItemMenu(item.id, event)}
				>
					<TableCell className="min-w-[14rem] max-w-[36rem]">
						<WorkPrimaryCell item={item} onOpen={(anchor) => openItem(item.id, anchor)} />
					</TableCell>
					{showProjectColumn ? (
						<TableCell className="min-w-[11rem] max-w-[18rem] text-text-secondary">
							<span className="block truncate" title={item.projectTitle}>
								{item.projectTitle || '—'}
							</span>
						</TableCell>
					) : null}
					<TableCell>
						<Badge tone={statusTone(item.status)} label={item.status} />
					</TableCell>
					<TableCell>
						<ScheduleCell item={item} variant={variant} />
					</TableCell>
					<TableCell className="text-text-secondary">
						{variant === 'following' ? item.assignee || '—' : item.createdBy || '—'}
					</TableCell>
				</TableRow>
			))}
		</>
	);
}

function WorkPrimaryCell({
	item,
	onOpen,
}: {
	item: WorkItem;
	onOpen: (anchor: InspectAnchor) => void;
}) {
	return (
		<div className="flex min-w-0 items-start gap-2">
			<span className="mt-0.5">
				<PriorityMark priority={item.priority} />
			</span>
			<OpenCell label={item.title} onOpen={onOpen} />
		</div>
	);
}

function ScheduleCell({ item, variant }: { item: WorkItem; variant: WorkListVariant }) {
	if (variant === 'following') {
		const due = item.endDate ? formatWhen(item.endDate) : '—';
		return <span className="tabular-nums text-text-primary">{due}</span>;
	}

	if (!item.startDate && !item.endDate) {
		return <span className="text-text-muted">—</span>;
	}

	const start = item.startDate;
	const end = item.endDate;
	const title = formatWindow(start, end);

	if (!end || start === end) {
		return (
			<span className="tabular-nums text-text-secondary" title={title}>
				{formatWhen(start || end)}
			</span>
		);
	}

	if (start.slice(0, 4) === end.slice(0, 4)) {
		return (
			<span className="tabular-nums text-text-secondary" title={title}>
				{`${formatWhen(start)} – ${formatWhen(end)}`}
			</span>
		);
	}

	return (
		<span className="tabular-nums text-text-secondary" title={title}>
			{formatWindow(start, end)}
		</span>
	);
}