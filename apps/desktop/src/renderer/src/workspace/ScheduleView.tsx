import type { PlanNode } from '@epci/client';
import { Gantt, type GanttHandle, type GanttViewMode } from '@keska/canvas';
import {
	Button,
	cn,
	Icon,
	ScrollArea,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import {
	type CSSProperties,
	type MouseEvent,
	type PointerEvent as ReactPointerEvent,
	type UIEvent,
	useMemo,
	useRef,
	useState,
} from 'react';
import { OpenCell } from '../components/OpenCell';
import type { PointerContextMenuHandle } from '../components/PointerContextMenu';
import { PointerContextMenu } from '../components/PointerContextMenu';
import { inspectAnchorFromEvent, type InspectAnchor } from '../components/inspectAnchor';
import { RecordInspectPopover } from '../components/RecordInspectPopover';
import { PLAN_ICONS } from './objectIcons';
import { NeutralMark } from './recordMarks';
import { flatten } from './scheduleTree';

type ColumnMode = 'progress' | 'hours' | 'discipline';

const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 28;
const TREE_DEFAULT = 520;

const SCALES: { value: GanttViewMode; label: string }[] = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' },
	{ value: 'month', label: 'Month' },
];

const TABLE_STYLE = {
	'--table-row-height': 'var(--table-row-comfortable)',
	'--table-cell-padding': 'var(--table-cell-padding-comfortable)',
	'--table-font-size': 'var(--table-font-size-comfortable)',
} as CSSProperties;

export function ScheduleView({
	nodes,
	columns,
	milestoneOnly = false,
}: {
	nodes: PlanNode[];
	columns: ColumnMode;
	milestoneOnly?: boolean;
}) {
	const [viewMode, setViewMode] = useState<GanttViewMode>('month');
	const [open, setOpen] = useState<Set<string> | null>(null);
	const [treeWidth, setTreeWidth] = useState(TREE_DEFAULT);
	const expanded = open ?? parentIds(nodes);
	const visible = useMemo(() => flatten(nodes, expanded, milestoneOnly), [expanded, milestoneOnly, nodes]);
	const range = useMemo(() => chartRange(nodes), [nodes]);
	const tasks = useMemo(
		() =>
			visible.map(({ node, hasChildren }) => ({
				id: node.id,
				name: node.title,
				title: node.title,
				icon: PLAN_ICONS[node.kind],
				startDate: new Date(node.startDate),
				endDate: new Date(node.endDate || node.startDate),
				progress: node.kind === 'milestone' ? undefined : node.actualPercent,
				scheduleAccent: accentFor(node),
				isPointInTime: node.kind === 'milestone',
				isEditable: false,
				showTitle: true,
				parentId: node.parentId && visible.some((row) => row.node.id === node.parentId) ? node.parentId : null,
				rowExpanded: hasChildren ? expanded.has(node.id) : undefined,
				clickable: hasChildren,
			})),
		[expanded, visible],
	);

	const treeScroll = useRef<HTMLDivElement>(null);
	const chartScroll = useRef<((params: { scrollTop: number; scrollLeft: number }) => void) | null>(null);
	const chartLeft = useRef(0);
	const ganttRef = useRef<GanttHandle>(null);
	const syncing = useRef(false);
	const menuRef = useRef<PointerContextMenuHandle>(null);
	const [inspectNode, setInspectNode] = useState<PlanNode | null>(null);
	const [inspectAnchor, setInspectAnchor] = useState<InspectAnchor | null>(null);

	const openPlan = (node: PlanNode, anchor: InspectAnchor) => {
		setInspectNode(node);
		setInspectAnchor(anchor);
	};

	const openPlanMenu = (node: PlanNode, event: MouseEvent) => {
		menuRef.current?.open(event, [
			{ type: 'item', label: 'Open', onSelect: () => openPlan(node, inspectAnchorFromEvent(event)) },
			{ type: 'item', label: 'Copy title', onSelect: () => void navigator.clipboard?.writeText(node.title) },
		]);
	};

	const onTreeScroll = (event: UIEvent<HTMLDivElement>) => {
		if (syncing.current) return;
		syncing.current = true;
		chartScroll.current?.({ scrollTop: event.currentTarget.scrollTop, scrollLeft: chartLeft.current });
		syncing.current = false;
	};

	const onChartScroll = (scrollTop: number, scrollLeft: number) => {
		chartLeft.current = scrollLeft;
		const tree = treeScroll.current;
		if (!tree || syncing.current || Math.abs(tree.scrollTop - scrollTop) < 1) return;
		syncing.current = true;
		tree.scrollTop = scrollTop;
		syncing.current = false;
	};

	const toggle = (id: string) => {
		setOpen(() => {
			const next = new Set(expanded);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const resize = (event: ReactPointerEvent<HTMLDivElement>) => {
		const startX = event.clientX;
		const startWidth = treeWidth;
		const target = event.currentTarget;
		target.setPointerCapture(event.pointerId);
		const move = (next: PointerEvent) => {
			setTreeWidth(Math.min(760, Math.max(360, startWidth + next.clientX - startX)));
		};
		const up = () => {
			target.removeEventListener('pointermove', move);
			target.removeEventListener('pointerup', up);
		};
		target.addEventListener('pointermove', move);
		target.addEventListener('pointerup', up);
	};

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col">
			<div className="flex h-8 shrink-0 items-center justify-end gap-2">
				<Button type="button" variant="outline" size="small" onClick={() => ganttRef.current?.jumpToToday('smooth')}>
					Today
				</Button>
				<Select value={viewMode} onValueChange={(value) => value && setViewMode(value as GanttViewMode)}>
					<SelectTrigger variant="ghost" size="small" aria-label="Scale" className="w-auto">
						{SCALES.find((scale) => scale.value === viewMode)?.label}
					</SelectTrigger>
					<SelectContent align="end">
						{SCALES.map((scale) => (
							<SelectItem key={scale.value} value={scale.value}>
								{scale.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="flex min-h-0 flex-1">
				<div className="flex h-full min-h-0 shrink-0 flex-col" style={{ width: treeWidth }}>
					<ScrollArea
						className="h-full min-h-0 flex-1"
						orientation="vertical"
						scrollX={false}
						viewportRef={treeScroll}
						onScroll={onTreeScroll}
					>
						<table className="epci-schedule-table klib-table w-full border-collapse" style={TABLE_STYLE}>
							<TableHeader className="sticky top-0 z-[1] bg-[var(--table-sticky-fill)]">
								<TableRow>
									<TableHead className="w-[46%]">Display Title</TableHead>
									{columns === 'progress' && !milestoneOnly ? (
										<>
											<TableHead>Assigned To</TableHead>
											<TableHead>Planned %</TableHead>
											<TableHead>Actual %</TableHead>
										</>
									) : null}
									{columns === 'hours' ? (
										<>
											<TableHead>Planned Manhours</TableHead>
											<TableHead>Actual Manhours</TableHead>
											<TableHead>Earned Manhours</TableHead>
										</>
									) : null}
									{columns === 'discipline' ? (
										<>
											<TableHead>Discipline</TableHead>
											<TableHead>Start Date</TableHead>
										</>
									) : null}
									{milestoneOnly ? <TableHead>End Date</TableHead> : null}
								</TableRow>
							</TableHeader>
							<TableBody>
								{visible.map(({ node, depth, hasChildren }) => (
									<TableRow key={node.id} onContextMenu={(event) => openPlanMenu(node, event)}>
										<TableCell>
											<span className="inline-flex min-w-0 items-center gap-1" style={{ paddingLeft: depth * 16 }}>
												{hasChildren ? (
													<button
														type="button"
														className="inline-flex size-4 items-center justify-center text-text-muted"
														aria-label={expanded.has(node.id) ? `Collapse ${node.title}` : `Expand ${node.title}`}
														onClick={() => toggle(node.id)}
													>
														<Icon
															aria-hidden
															name="ChevronRight"
															size={14}
															strokeWidth={1.5}
															className={cn(expanded.has(node.id) && 'rotate-90')}
														/>
													</button>
												) : (
													<span className="inline-block size-4" />
												)}
												<Icon
													aria-hidden
													name={PLAN_ICONS[node.kind]}
													size={14}
													strokeWidth={1.5}
													className="text-text-muted"
												/>
												<OpenCell label={node.title} onOpen={(anchor) => openPlan(node, anchor)} />
											</span>
										</TableCell>
										{columns === 'progress' && !milestoneOnly ? (
											<>
												<TableCell>{node.assignee ? <NeutralMark label={node.assignee} /> : '—'}</TableCell>
												<TableCell>{`${Math.round(node.plannedPercent)}%`}</TableCell>
												<TableCell>{`${Math.round(node.actualPercent)}%`}</TableCell>
											</>
										) : null}
										{columns === 'hours' ? (
											<>
												<TableCell>{node.plannedHours}</TableCell>
												<TableCell>{node.actualHours}</TableCell>
												<TableCell>{node.earnedHours}</TableCell>
											</>
										) : null}
										{columns === 'discipline' ? (
											<>
												<TableCell>{node.discipline || '—'}</TableCell>
												<TableCell>{node.startDate}</TableCell>
											</>
										) : null}
										{milestoneOnly ? <TableCell>{node.endDate}</TableCell> : null}
									</TableRow>
								))}
							</TableBody>
						</table>
					</ScrollArea>
				</div>
				<div
					role="separator"
					aria-orientation="vertical"
					aria-label="Resize plan"
					className="relative z-10 w-px shrink-0 cursor-col-resize bg-[color:var(--border-subtle)] opacity-40 transition-opacity duration-150 hover:opacity-100 after:absolute after:inset-y-0 after:left-1/2 after:w-3 after:-translate-x-1/2"
					onPointerDown={resize}
				/>
				<div className="epci-schedule-gantt flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
					<Gantt
						ref={ganttRef}
						tasks={tasks}
						startDate={range.start}
						endDate={range.end}
						viewMode={viewMode}
						onViewModeChange={setViewMode}
						canEdit={false}
						hierarchyLines
						rowHeight={ROW_HEIGHT}
						headerHeight={HEADER_HEIGHT}
						taskBarHeight={28}
						barLabelFontSize={12}
						scrollApplyRef={chartScroll}
						onScroll={onChartScroll}
						onTaskClick={(payload) => {
							const id = taskId(payload);
							if (!id) return;
							const match = nodes.find((node) => node.id === id);
							if (match) openPlan(match, { clientX: window.innerWidth / 2, clientY: window.innerHeight / 3 });
						}}
					/>
				</div>
			</div>
			<PointerContextMenu ref={menuRef} />
			<RecordInspectPopover
				open={inspectNode !== null && inspectAnchor !== null}
				anchor={inspectAnchor}
				title={inspectNode?.title ?? ''}
				fields={inspectNode ? planInspectFields(inspectNode) : []}
				onOpenChange={(next) => {
					if (!next) {
						setInspectNode(null);
						setInspectAnchor(null);
					}
				}}
			/>
		</div>
	);
}

function planInspectFields(node: PlanNode) {
	return [
		{ label: 'Kind', value: node.kind },
		{ label: 'Assignee', value: node.assignee || '—' },
		{ label: 'Discipline', value: node.discipline || '—' },
		{ label: 'Start', value: node.startDate },
		{ label: 'End', value: node.endDate },
		{ label: 'Planned hours', value: String(node.plannedHours) },
		{ label: 'Actual hours', value: String(node.actualHours) },
		{ label: 'Planned %', value: `${Math.round(node.plannedPercent)}%` },
		{ label: 'Actual %', value: `${Math.round(node.actualPercent)}%` },
	];
}

function parentIds(nodes: PlanNode[]) {
	const parents = new Set(nodes.map((node) => node.parentId).filter((id) => id.length > 0));
	return new Set(nodes.filter((node) => parents.has(node.id)).map((node) => node.id));
}

function accentFor(node: PlanNode) {
	if (node.kind === 'milestone') return 'active';
	if (node.actualPercent >= 100) return 'done';
	if (node.plannedPercent > node.actualPercent + 15 && node.actualPercent > 0) return 'late';
	if (node.actualPercent > 0) return 'active';
	return 'pending';
}

function taskId(payload: unknown): string | null {
	if (
		payload &&
		typeof payload === 'object' &&
		'id' in payload &&
		(typeof payload.id === 'string' || typeof payload.id === 'number')
	) {
		return String(payload.id);
	}
	return null;
}

function chartRange(nodes: PlanNode[]) {
	const stamps = nodes
		.flatMap((node) => [Date.parse(node.startDate), Date.parse(node.endDate)])
		.filter(Number.isFinite);
	if (stamps.length === 0) {
		const start = new Date();
		start.setDate(1);
		const end = new Date(start.getFullYear(), start.getMonth() + 12, 0);
		return { start, end };
	}
	const start = new Date(Math.min(...stamps));
	const end = new Date(Math.max(...stamps));
	start.setDate(1);
	end.setMonth(end.getMonth() + 1, 0);
	return { start, end };
}
