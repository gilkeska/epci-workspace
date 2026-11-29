import type { WorkItem } from '@epci/client';
import {
	AdvancedCalendar,
	Badge,
	Button,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Icon,
	KeskaPage,
	Pagination,
	SegmentedControl,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	type BadgeTone,
} from '@keska/ui';
import { useMemo, useState } from 'react';
import { ContentChrome } from './contentChrome';

type WorkView = 'list' | 'board' | 'deadline-calendar' | 'following';

const VIEWS: { label: string; value: WorkView }[] = [
	{ value: 'list', label: 'List' },
	{ value: 'board', label: 'Board' },
	{ value: 'deadline-calendar', label: 'Deadline Calendar' },
	{ value: 'following', label: 'Following' },
];

const STATUS_ORDER = ['Pending', 'In progress', 'Done'];

function formatDay(iso: string): string {
	const [year, month, day] = iso.split('-');
	if (!year || !month || !day) return iso;
	return `${day}/${month}/${year}`;
}

function statusTone(status: string): BadgeTone {
	if (status === 'Done') return 'success';
	if (status === 'In progress') return 'info';
	if (status === 'Pending') return 'warning';
	return 'neutral';
}

function sameDay(iso: string, date: Date): boolean {
	const [year, month, day] = iso.split('-').map(Number);
	return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day;
}

export function MyWorkScreen({ items }: { items: WorkItem[] }) {
	const [view, setView] = useState<WorkView>('list');
	const [statusFilter, setStatusFilter] = useState<string | null>(null);
	const [groupBy, setGroupBy] = useState<'none' | 'status' | 'project'>('none');
	const [pageSize, setPageSize] = useState(25);
	const [page, setPage] = useState(1);
	const [calendarDate, setCalendarDate] = useState(() => new Date(2026, 10, 1));

	const assigned = useMemo(() => items.filter((item) => item.assigned), [items]);
	const following = useMemo(() => items.filter((item) => item.following), [items]);
	const statuses = useMemo(() => {
		const present = new Set(assigned.map((item) => item.status));
		return STATUS_ORDER.filter((status) => present.has(status));
	}, [assigned]);

	const filtered = useMemo(
		() => (statusFilter ? assigned.filter((item) => item.status === statusFilter) : assigned),
		[assigned, statusFilter],
	);
	const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
	const safePage = Math.min(page, pageCount);
	const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
	const groups = useMemo(() => {
		if (groupBy === 'none') return [{ label: '', rows: pageRows }];
		const keyOf = (item: WorkItem) => (groupBy === 'status' ? item.status : item.projectTitle);
		const labels = [...new Set(pageRows.map(keyOf))];
		return labels.map((label) => ({ label, rows: pageRows.filter((item) => keyOf(item) === label) }));
	}, [groupBy, pageRows]);

	return (
		<>
			<ContentChrome
				trailing={
					<SegmentedControl
						ariaLabel="View"
						size="small"
						appearance="wash"
						variant="ghost"
						value={view}
						onChange={setView}
						options={VIEWS}
					/>
				}
			/>
			<KeskaPage measure="fluid">
			{view === 'list' ? (
				<div className="flex min-h-0 flex-1 flex-col gap-4">
					<WorkToolbar
						statusFilter={statusFilter}
						statuses={statuses}
						groupBy={groupBy}
						onStatusFilter={(next) => {
							setStatusFilter(next);
							setPage(1);
						}}
						onGroupBy={setGroupBy}
					/>
					<div className="min-h-0 flex-1 overflow-auto">
						<WorkTable
							groups={groups}
							statusColumn={3}
							columns={['Priority', 'Project', 'Title', 'Status', 'Start Date', 'End Date', 'Created By']}
							render={(item) => [
								item.priority,
								item.projectTitle,
								item.title,
								item.status,
								formatDay(item.startDate),
								formatDay(item.endDate),
								item.createdBy,
							]}
						/>
					</div>
					<Pagination
						className="justify-center py-3"
						currentPage={safePage}
						totalPages={pageCount}
						onPageChange={setPage}
						pageSize={pageSize}
						pageSizeOptions={[25, 50, 100]}
						onPageSizeChange={(size) => {
							setPageSize(size);
							setPage(1);
						}}
						pageSizeLabel="Rows"
					/>
				</div>
			) : null}
			{view === 'board' ? (
				<div className="flex min-h-0 flex-1 items-start gap-4 overflow-auto py-2">
					{statuses.map((status) => (
						<section key={status} className="flex w-64 shrink-0 flex-col gap-2">
							<h2 className="text-sm font-medium text-text-primary">{status}</h2>
							{assigned
								.filter((item) => item.status === status)
								.map((item) => (
									<article key={item.id} className="rounded-md border border-border-subtle bg-background p-3">
										<p className="m-0 text-sm font-medium text-text-primary">{item.title}</p>
										<p className="m-0 mt-1 text-xs text-text-secondary">{item.projectTitle}</p>
										<p className="m-0 mt-2 text-xs text-text-muted">{formatDay(item.endDate)}</p>
									</article>
								))}
						</section>
					))}
				</div>
			) : null}
			{view === 'deadline-calendar' ? (
				<div className="min-h-0 flex-1 overflow-auto">
					<AdvancedCalendar
						params={{ availableIntervals: ['weekly', 'monthly'] }}
						currentDate={calendarDate}
						currentInterval="monthly"
						onCurrentDateChange={setCalendarDate}
						renderDayCell={(day) => {
							const due = assigned.filter((item) => sameDay(item.endDate, day.date));
							return (
								<div className="flex h-full flex-col gap-1 p-1 text-start">
									<span className={'isCurrentMonth' in day && !day.isCurrentMonth ? 'text-text-muted' : 'text-text-primary'}>
										{day.dayOfMonth}
									</span>
									{due.map((item) => (
										<span key={item.id} className="truncate text-xs text-text-secondary">
											{item.title}
										</span>
									))}
								</div>
							);
						}}
					/>
				</div>
			) : null}
			{view === 'following' ? (
				<div className="min-h-0 flex-1 overflow-auto">
					<WorkTable
						groups={[{ label: '', rows: following }]}
						statusColumn={2}
						columns={['Priority', 'Title', 'Status', 'Start Date', 'End Date', 'Assignee', 'Project']}
						render={(item) => [
							item.priority,
							item.title,
							item.status,
							formatDay(item.startDate),
							formatDay(item.endDate),
							item.assignee,
							item.projectTitle,
						]}
					/>
				</div>
			) : null}
			</KeskaPage>
		</>
	);
}

function WorkToolbar({
	statusFilter,
	statuses,
	groupBy,
	onStatusFilter,
	onGroupBy,
}: {
	statusFilter: string | null;
	statuses: string[];
	groupBy: 'none' | 'status' | 'project';
	onStatusFilter: (status: string | null) => void;
	onGroupBy: (group: 'none' | 'status' | 'project') => void;
}) {
	const groupLabel = groupBy === 'none' ? 'None' : groupBy === 'status' ? 'Status' : 'Project';
	return (
		<div className="flex items-center justify-between gap-3">
			<div className="flex min-w-0 items-center gap-2">
				<DropdownMenu>
					<DropdownMenuTrigger
						nativeButton
						render={
							<Button type="button" variant="outline" size="small">
								<Icon name="Funnel" size={14} strokeWidth={1.5} />
								Filter
							</Button>
						}
					/>
					<DropdownMenuContent align="start">
						<DropdownMenuItem onClick={() => onStatusFilter(null)}>All statuses</DropdownMenuItem>
						{statuses.map((status) => (
							<DropdownMenuItem key={status} onClick={() => onStatusFilter(status)}>
								{status}
							</DropdownMenuItem>
						))}
					</DropdownMenuContent>
				</DropdownMenu>
				{statusFilter ? <Badge tone="neutral" variant="filter" label={statusFilter} /> : null}
			</div>
			<Select value={groupBy} onValueChange={(value) => value && onGroupBy(value as 'none' | 'status' | 'project')}>
				<SelectTrigger variant="ghost" size="small" aria-label="Group" className="w-auto">
					{`Group: ${groupLabel}`}
				</SelectTrigger>
				<SelectContent align="end">
					<SelectItem value="none">None</SelectItem>
					<SelectItem value="status">Status</SelectItem>
					<SelectItem value="project">Project</SelectItem>
				</SelectContent>
			</Select>
		</div>
	);
}

function WorkTable({
	groups,
	columns,
	statusColumn,
	render,
}: {
	groups: { label: string; rows: WorkItem[] }[];
	columns: string[];
	statusColumn: number;
	render: (item: WorkItem) => string[];
}) {
	return (
		<Table density="comfortable">
			<TableHeader>
				<TableRow>
					{columns.map((column) => (
						<TableHead key={column}>{column}</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{groups.map((group) => (
					<GroupRows
					key={group.label || 'all'}
					group={group}
					columnCount={columns.length}
					statusColumn={statusColumn}
					render={render}
				/>
				))}
			</TableBody>
		</Table>
	);
}

function GroupRows({
	group,
	columnCount,
	statusColumn,
	render,
}: {
	group: { label: string; rows: WorkItem[] };
	columnCount: number;
	statusColumn: number;
	render: (item: WorkItem) => string[];
}) {
	return (
		<>
			{group.label ? (
				<TableRow>
					<TableCell colSpan={columnCount}>{group.label}</TableCell>
				</TableRow>
			) : null}
			{group.rows.map((item) => {
				const cells = render(item);
				return (
					<TableRow key={item.id}>
						{cells.map((cell, index) => (
							<TableCell key={`${item.id}-${index}`}>
								{index === statusColumn ? <Badge tone={statusTone(item.status)} label={cell} /> : cell}
							</TableCell>
						))}
					</TableRow>
				);
			})}
		</>
	);
}
