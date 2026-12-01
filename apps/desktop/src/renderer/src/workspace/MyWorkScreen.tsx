import type { WorkItem } from '@epci/client';
import {
	Badge,
	KeskaPage,
	Pagination,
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
} from '@keska/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FilterButton } from '../components/FilterButton';
import { RecordPage } from '../components/RecordPage';
import { StatusFilter } from '../components/StatusFilter';
import { ViewPills } from '../components/ViewPills';
import { ContentChrome } from './contentChrome';
import { formatDay } from './format';
import { STATUS_ORDER } from './my-work/status';
import { WorkBoard } from './my-work/WorkBoard';
import { WorkCalendar } from './my-work/WorkCalendar';
import { NeutralMark, PriorityMark, statusTone } from './recordMarks';

type WorkView = 'list' | 'board' | 'deadline-calendar' | 'following';

const VIEWS: { label: string; value: WorkView; icon: string }[] = [
	{ value: 'list', label: 'List', icon: 'List' },
	{ value: 'board', label: 'Board', icon: 'Columns2' },
	{ value: 'deadline-calendar', label: 'Calendar', icon: 'Calendar' },
	{ value: 'following', label: 'Following', icon: 'Users' },
];

export function MyWorkScreen({ items, onMove }: { items: WorkItem[]; onMove?: (id: string, status: string) => void }) {
	const [view, setView] = useState<WorkView>('list');
	const [statusFilter, setStatusFilter] = useState<Set<string>>(() => new Set());
	const [groupBy, setGroupBy] = useState<'none' | 'status' | 'project'>('none');
	const [pageSize, setPageSize] = useState(25);
	const [page, setPage] = useState(1);
	const [calendarDate, setCalendarDate] = useState(() => new Date());
	const [calendarInterval, setCalendarInterval] = useState<'weekly' | 'monthly'>('monthly');
	const [placement, setPlacement] = useState<Record<string, string>>({});
	const calendarSeeded = useRef(false);

	useEffect(() => {
		if (calendarSeeded.current) return;
		const stamps = items.map((item) => Date.parse(item.endDate)).filter(Number.isFinite);
		if (stamps.length === 0) return;
		calendarSeeded.current = true;
		setCalendarDate(new Date(Math.min(...stamps)));
	}, [items]);

	const assigned = useMemo(
		() =>
			items
				.filter((item) => item.assigned)
				.map((item) => (!onMove && placement[item.id] ? { ...item, status: placement[item.id] ?? item.status } : item)),
		[items, onMove, placement],
	);
	const following = useMemo(
		() =>
			items
				.filter((item) => item.following)
				.map((item) => (!onMove && placement[item.id] ? { ...item, status: placement[item.id] ?? item.status } : item)),
		[items, onMove, placement],
	);
	const statuses = useMemo(() => {
		const present = new Set(assigned.map((item) => item.status));
		return STATUS_ORDER.filter((status) => present.has(status));
	}, [assigned]);

	const filtered = useMemo(
		() => (statusFilter.size === 0 ? assigned : assigned.filter((item) => statusFilter.has(item.status))),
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
			<ContentChrome trailing={<ViewPills value={view} onChange={setView} options={VIEWS} />} />
			{view === 'list' ? (
				<RecordPage
					toolbar={
						<WorkToolbar
							groupBy={groupBy}
							onGroupBy={setGroupBy}
							statusFilter={{
								options: statuses,
								selected: statusFilter,
								onChange: (next) => {
									setStatusFilter(next);
									setPage(1);
								},
							}}
						/>
					}
				>
					<div className="flex min-h-0 flex-1 flex-col gap-4">
						<WorkTable
							fill
							groups={groups}
							columns={['Priority', 'Project', 'Title', 'Status', 'Start Date', 'End Date', 'Created By']}
							statusFilter={{
								options: statuses,
								selected: statusFilter,
								onChange: (next) => {
									setStatusFilter(next);
									setPage(1);
								},
							}}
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
				</RecordPage>
			) : null}
			{view === 'board' ? (
				<KeskaPage measure="fluid">
					<WorkBoard
						items={assigned}
						onMove={(id, status) => {
							if (onMove) onMove(id, status);
							else setPlacement((current) => ({ ...current, [id]: status }));
						}}
					/>
				</KeskaPage>
			) : null}
			{view === 'deadline-calendar' ? (
				<KeskaPage measure="fluid">
					<WorkCalendar
						items={assigned}
						date={calendarDate}
						interval={calendarInterval}
						onDateChange={setCalendarDate}
						onIntervalChange={setCalendarInterval}
					/>
				</KeskaPage>
			) : null}
			{view === 'following' ? (
				<RecordPage>
					<WorkTable
						fill
						groups={[{ label: '', rows: following }]}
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
				</RecordPage>
			) : null}
		</>
	);
}

function WorkToolbar({
	groupBy,
	onGroupBy,
	statusFilter,
}: {
	groupBy: 'none' | 'status' | 'project';
	onGroupBy: (group: 'none' | 'status' | 'project') => void;
	statusFilter: { options: string[]; selected: ReadonlySet<string>; onChange: (next: Set<string>) => void };
}) {
	const groupLabel = groupBy === 'none' ? 'None' : groupBy === 'status' ? 'Status' : 'Project';
	return (
		<div className="flex w-full flex-none! items-center gap-3">
			<FilterButton
				label="Status"
				options={statusFilter.options}
				selected={statusFilter.selected}
				onChange={statusFilter.onChange}
			/>
			<div className="ml-auto">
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
		</div>
	);
}

function WorkTable({
	groups,
	columns,
	render,
	fill = false,
	statusFilter,
}: {
	groups: { label: string; rows: WorkItem[] }[];
	columns: string[];
	render: (item: WorkItem) => string[];
	fill?: boolean;
	statusFilter?: { options: string[]; selected: ReadonlySet<string>; onChange: (next: Set<string>) => void };
}) {
	return (
		<Table density="comfortable" fill={fill}>
			<TableHeader>
				<TableRow>
					{columns.map((column) => (
						<TableHead key={column}>
							{column === 'Status' && statusFilter ? (
								<StatusFilter
									options={statusFilter.options}
									selected={statusFilter.selected}
									onChange={statusFilter.onChange}
								/>
							) : (
								column
							)}
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{groups.map((group) => (
					<GroupRows key={group.label || 'all'} group={group} columns={columns} render={render} />
				))}
			</TableBody>
		</Table>
	);
}

function GroupRows({
	group,
	columns,
	render,
}: {
	group: { label: string; rows: WorkItem[] };
	columns: string[];
	render: (item: WorkItem) => string[];
}) {
	return (
		<>
			{group.label ? (
				<TableRow>
					<TableCell colSpan={columns.length}>{group.label}</TableCell>
				</TableRow>
			) : null}
			{group.rows.map((item) => {
				const cells = render(item);
				return (
					<TableRow key={item.id}>
						{columns.map((column, index) => (
							<TableCell key={column}>{workCell(column, cells[index] ?? '')}</TableCell>
						))}
					</TableRow>
				);
			})}
		</>
	);
}

function workCell(column: string, value: string) {
	if (column === 'Priority') return <PriorityMark priority={value} />;
	if (column === 'Status') return <Badge tone={statusTone(value)} label={value} />;
	if (column === 'Project' || column === 'Created By' || column === 'Assignee') return <NeutralMark label={value} />;
	return value;
}
