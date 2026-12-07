import type { LibraryKindName, LibraryRecord, WorkScope, WorkspaceClient } from '@epci/client';
import { Badge, Icon, Pagination, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@keska/ui';
import { type MouseEvent, useMemo, useRef, useState } from 'react';
import { FilterButton } from '../components/FilterButton';
import type { PointerContextMenuHandle } from '../components/PointerContextMenu';
import { PointerContextMenu } from '../components/PointerContextMenu';
import { OpenCell } from '../components/OpenCell';
import { inspectAnchorFromEvent, type InspectAnchor } from '../components/inspectAnchor';
import { RecordInspectPopover } from '../components/RecordInspectPopover';
import { RecordPage } from '../components/RecordPage';
import { StatusFilter } from '../components/StatusFilter';
import { ViewPills } from '../components/ViewPills';
import { LIBRARY_COLUMNS } from './libraryColumns';
import { LIBRARY_ICONS } from './objectIcons';
import { QueryState } from './QueryState';
import { isPersonColumn, NeutralMark, PriorityMark, statusTone } from './recordMarks';
import { useWorkspaceQuery } from './useWorkspaceQuery';

function recordStatus(row: LibraryRecord): string {
	return 'status' in row ? row.status : '';
}

function recordTitle(row: LibraryRecord, kind: LibraryKindName): string {
	const columns = LIBRARY_COLUMNS[kind];
	const titleColumn = columns.find((column) => column.label === 'Title' || column.label === 'Document');
	return titleColumn?.read(row) || row.id;
}

async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		// ignore
	}
}

const KINDS: { value: LibraryKindName; label: string; icon: string }[] = [
	{ value: 'phase', label: 'Phases', icon: LIBRARY_ICONS.phase },
	{ value: 'activity-group', label: 'Activity Groups', icon: LIBRARY_ICONS['activity-group'] },
	{ value: 'activity', label: 'Activities', icon: LIBRARY_ICONS.activity },
	{ value: 'task', label: 'Tasks', icon: LIBRARY_ICONS.task },
	{ value: 'workorder', label: 'Workorders', icon: LIBRARY_ICONS.workorder },
	{ value: 'deliverable', label: 'Deliverables', icon: LIBRARY_ICONS.deliverable },
	{ value: 'milestone', label: 'Milestones', icon: LIBRARY_ICONS.milestone },
	{ value: 'document', label: 'Documents', icon: LIBRARY_ICONS.document },
	{ value: 'purchase-order', label: 'Purchase Orders', icon: LIBRARY_ICONS['purchase-order'] },
	{ value: 'purchase-order-item', label: 'PO Items', icon: LIBRARY_ICONS['purchase-order-item'] },
];

export function LibraryScreen({ client, scope }: { client: WorkspaceClient; scope: WorkScope }) {
	const [kind, setKind] = useState<LibraryKindName>('phase');
	const [status, setStatus] = useState<Set<string>>(() => new Set());
	const [page, setPage] = useState(1);
	const [inspectRow, setInspectRow] = useState<LibraryRecord | null>(null);
	const [inspectAnchor, setInspectAnchor] = useState<InspectAnchor | null>(null);
	const menuRef = useRef<PointerContextMenuHandle>(null);
	const query = useWorkspaceQuery(`library:${scope.kind}:${scope.id}:${kind}`, () =>
		client.listLibraryRecords(scope, kind),
	);
	const records = query.data ?? [];
	const columns = LIBRARY_COLUMNS[kind];
	const statuses = useMemo(() => [...new Set(records.map(recordStatus).filter(Boolean))], [records]);
	const filtered = status.size === 0 ? records : records.filter((row) => status.has(recordStatus(row)));
	const pageRows = filtered.slice((page - 1) * 25, page * 25);

	const openRow = (row: LibraryRecord, anchor: InspectAnchor) => {
		setInspectRow(row);
		setInspectAnchor(anchor);
	};

	const openRowMenu = (row: LibraryRecord, event: MouseEvent) => {
		const title = recordTitle(row, kind);
		menuRef.current?.open(event, [
			{ type: 'item', label: 'Open', onSelect: () => openRow(row, inspectAnchorFromEvent(event)) },
			{ type: 'separator' },
			{ type: 'item', label: 'Copy title', onSelect: () => void copyText(title) },
		]);
	};

	const inspectFields = inspectRow
		? columns.map((column) => ({
				label: column.label,
				value: column.read(inspectRow) || '—',
			}))
		: [];

	return (
		<RecordPage
			toolbar={
				<>
					<FilterButton
						label="Status"
						options={statuses}
						selected={status}
						onChange={(next) => {
							setStatus(next);
							setPage(1);
						}}
					/>
					<div className="ml-auto">
						<ViewPills
							value={kind}
							onChange={(next) => {
								setKind(next);
								setPage(1);
								setStatus(new Set());
							}}
							options={KINDS}
						/>
					</div>
				</>
			}
		>
			<QueryState query={query} title="Could not load the library">
				<div className="flex min-h-0 flex-1 flex-col gap-4">
					<div className="flex min-h-0 flex-1 flex-col">
						<Table density="comfortable" fill>
							<TableHeader>
								<TableRow>
									{columns.map((column) => (
										<TableHead key={column.label}>
											{column.label === 'Status' ? (
												<StatusFilter
													options={statuses}
													selected={status}
													onChange={(next) => {
														setStatus(next);
														setPage(1);
													}}
												/>
											) : (
												column.label
											)}
										</TableHead>
									))}
								</TableRow>
							</TableHeader>
							<TableBody>
								{pageRows.map((row) => (
									<TableRow
										key={row.id}
										className="cursor-pointer"
										onClick={(event) => openRow(row, inspectAnchorFromEvent(event))}
										onContextMenu={(event) => openRowMenu(row, event)}
									>
										{columns.map((column) => {
											const value = column.read(row);
											const isTitle = column.label === 'Title' || column.label === 'Document';
											return (
												<TableCell key={column.label}>
													{isTitle ? (
														<span className="inline-flex min-w-0 items-center gap-2">
															<Icon
																aria-hidden
																name={LIBRARY_ICONS[kind]}
																size={14}
																strokeWidth={1.5}
																className="text-text-muted"
															/>
															<OpenCell label={value || row.id} onOpen={(anchor) => openRow(row, anchor)} />
														</span>
													) : column.label === 'Priority' ? (
														<PriorityMark priority={value} />
													) : column.label === 'Project' || isPersonColumn(column.label) ? (
														<NeutralMark label={value} />
													) : column.badge && value ? (
														<Badge tone={statusTone(value)}>{value}</Badge>
													) : (
														value || '—'
													)}
												</TableCell>
											);
										})}
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
					<Pagination
						className="justify-center"
						currentPage={page}
						totalPages={Math.max(1, Math.ceil(filtered.length / 25))}
						onPageChange={setPage}
						pageSize={25}
						pageSizeOptions={[25]}
						onPageSizeChange={() => undefined}
						pageSizeLabel="Rows"
					/>
				</div>
			</QueryState>
			<PointerContextMenu ref={menuRef} />
			<RecordInspectPopover
				open={inspectRow !== null && inspectAnchor !== null}
				anchor={inspectAnchor}
				title={inspectRow ? recordTitle(inspectRow, kind) : ''}
				fields={inspectFields}
				onOpenChange={(next) => {
					if (!next) {
						setInspectRow(null);
						setInspectAnchor(null);
					}
				}}
			/>
		</RecordPage>
	);
}