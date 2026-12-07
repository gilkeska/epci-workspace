import type { Project, WorkItem } from '@epci/client';
import { KeskaPage, Pagination } from '@keska/ui';
import type { UserFilter } from '@platform/klibdata';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RecordPage } from '../components/RecordPage';
import { ViewPills } from '../components/ViewPills';
import { withViewTransition } from '../motion/withViewTransition';
import { ContentChrome } from './contentChrome';
import { CreateWorkItemDialog } from './my-work/CreateWorkItemDialog';
import { MyWorkRecordShell } from './my-work/MyWorkRecordShell';
import { MyWorkToolbar } from './my-work/MyWorkToolbar';
import { WorkBoard } from './my-work/WorkBoard';
import { WorkCalendar } from './my-work/WorkCalendar';
import { WorkItemInteractions } from './my-work/WorkItemInteractions';
import { WorkListTable } from './my-work/WorkListTable';
import type { WorkItemPatch } from './my-work/workItemPatch';
import { applyUserFiltersToWorkItems } from './my-work/workItemUserFilters';

type WorkView = 'list' | 'board' | 'deadline-calendar' | 'following';

const VIEWS: { label: string; value: WorkView; icon: string }[] = [
	{ value: 'list', label: 'List', icon: 'List' },
	{ value: 'board', label: 'Board', icon: 'Columns2' },
	{ value: 'deadline-calendar', label: 'Calendar', icon: 'Calendar' },
	{ value: 'following', label: 'Following', icon: 'Users' },
];

export function MyWorkScreen({
	items,
	projects,
	defaultProjectTitle,
	onUpdateWork,
	onCreateWork,
}: {
	items: WorkItem[];
	projects: Project[];
	defaultProjectTitle: string;
	onUpdateWork?: (id: string, patch: WorkItemPatch) => void;
	onCreateWork?: (input: { title: string; projectTitle: string; startDate: string; endDate: string }) => Promise<void>;
}) {
	const [view, setView] = useState<WorkView>('list');
	const [createOpen, setCreateOpen] = useState(false);
	const [createProjectTitle, setCreateProjectTitle] = useState<string | null>(null);
	const [filters, setFilters] = useState<UserFilter[]>([]);
	const [groupBy, setGroupBy] = useState('none');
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
				.map((item) =>
					!onUpdateWork && placement[item.id] ? { ...item, status: placement[item.id] ?? item.status } : item,
				),
		[items, onUpdateWork, placement],
	);
	const following = useMemo(
		() =>
			items
				.filter((item) => item.following)
				.map((item) =>
					!onUpdateWork && placement[item.id] ? { ...item, status: placement[item.id] ?? item.status } : item,
				),
		[items, onUpdateWork, placement],
	);
	const filtered = useMemo(() => applyUserFiltersToWorkItems(assigned, filters), [assigned, filters]);
	const resetPage = () => setPage(1);
	const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
	const safePage = Math.min(page, pageCount);
	const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
	const groups = useMemo(() => {
		if (groupBy === 'none') return [{ label: '', rows: pageRows }];
		const keyOf = (item: WorkItem) => {
			if (groupBy === 'status') return item.status;
			if (groupBy === 'projectTitle') return item.projectTitle;
			return '';
		};
		const labels = [...new Set(pageRows.map(keyOf))];
		return labels.map((label) => ({ label, rows: pageRows.filter((item) => keyOf(item) === label) }));
	}, [groupBy, pageRows]);

	const openCreate = onCreateWork
		? () => {
				setCreateProjectTitle(null);
				setCreateOpen(true);
			}
		: undefined;
	const openCreateInProject = onCreateWork
		? (projectTitle: string) => {
				setCreateProjectTitle(projectTitle);
				setCreateOpen(true);
			}
		: undefined;

	const updateWork = useCallback(
		(id: string, patch: WorkItemPatch) => {
			if (onUpdateWork) onUpdateWork(id, patch);
			else if (patch.status) {
				const status = patch.status;
				setPlacement((current) => ({ ...current, [id]: status }));
			}
		},
		[onUpdateWork],
	);

	return (
		<>
			{onCreateWork ? (
				<CreateWorkItemDialog
					open={createOpen}
					projects={projects}
					defaultProjectTitle={createProjectTitle ?? defaultProjectTitle}
					onOpenChange={(open) => {
						setCreateOpen(open);
						if (!open) setCreateProjectTitle(null);
					}}
					onCreate={onCreateWork}
				/>
			) : null}
			<WorkItemInteractions items={items} onUpdate={updateWork}>
				<ContentChrome
					trailing={
						<ViewPills value={view} onChange={(next) => withViewTransition(() => setView(next))} options={VIEWS} />
					}
				/>
				{view === 'list' ? (
					<KeskaPage measure="fluid">
						<MyWorkRecordShell
							toolbar={
								<MyWorkToolbar
									items={assigned}
									filters={filters}
									groupBy={groupBy}
									onCreate={openCreate}
									onGroupBy={setGroupBy}
									onFilters={(next) => {
										setFilters(next);
										resetPage();
									}}
								/>
							}
						>
							<div className="flex min-h-0 flex-1 flex-col">
								<WorkListTable fill variant="assigned" groups={groups} groupBy={groupBy} />
								<Pagination
									className="mt-auto justify-center border-t border-border-subtle py-3"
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
						</MyWorkRecordShell>
					</KeskaPage>
				) : null}
				{view === 'board' ? (
					<KeskaPage measure="fluid">
						<MyWorkRecordShell>
							<WorkBoard
								items={filtered}
								onCreateInProject={openCreateInProject}
								onMove={(id, status) => updateWork(id, { status })}
							/>
						</MyWorkRecordShell>
					</KeskaPage>
				) : null}
				{view === 'deadline-calendar' ? (
					<KeskaPage measure="fluid">
						<MyWorkRecordShell
							toolbar={
								<MyWorkToolbar
									items={assigned}
									filters={filters}
									groupBy={groupBy}
									onCreate={openCreate}
									onGroupBy={setGroupBy}
									onFilters={setFilters}
									hideGroup
								/>
							}
						>
							<WorkCalendar
								items={filtered}
								date={calendarDate}
								interval={calendarInterval}
								onDateChange={setCalendarDate}
								onIntervalChange={setCalendarInterval}
							/>
						</MyWorkRecordShell>
					</KeskaPage>
				) : null}
				{view === 'following' ? (
					<RecordPage>
						<WorkListTable fill variant="following" groups={[{ label: '', rows: following }]} groupBy="none" />
					</RecordPage>
				) : null}
			</WorkItemInteractions>
		</>
	);
}
