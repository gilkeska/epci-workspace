import type { CompanyRecord, WorkspaceClient } from '@epci/client';
import { EmptyState, ResponsiveSplit, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@keska/ui';
import { useEffect, useState } from 'react';
import { FilterButton } from '../../components/FilterButton';
import { RecordPage } from '../../components/RecordPage';
import { QueryState } from '../QueryState';
import { useWorkspaceQuery } from '../useWorkspaceQuery';
import { CATALOGS, type CatalogPage } from './catalog';

export function CatalogTable({ client, kind }: { client: WorkspaceClient; kind: CatalogPage }) {
	const catalog = CATALOGS[kind];
	const rowsQuery = useWorkspaceQuery(`catalog:${kind}`, () => client.listCompanyCatalog(kind));
	const normsQuery = useWorkspaceQuery(
		'catalog:norm',
		() => client.listCompanyCatalog('norm'),
		kind === 'norm-library',
	);
	const rows = rowsQuery.data ?? [];
	const norms = normsQuery.data ?? [];
	const [libraryId, setLibraryId] = useState<string | null>(null);
	const [selected, setSelected] = useState<Set<string>>(() => new Set());
	const loadedRows = rowsQuery.data;

	useEffect(() => {
		setSelected(new Set());
		if (kind === 'norm-library') setLibraryId(loadedRows?.[0]?.id ?? null);
	}, [kind, loadedRows]);

	const options = [...new Set(rows.map((row) => catalog.facet(row)).filter(Boolean))];
	const visible = selected.size === 0 ? rows : rows.filter((row) => selected.has(catalog.facet(row)));
	const selectedNorms = norms.filter(
		(row): row is Extract<CompanyRecord, { type: 'norm' }> => row.type === 'norm' && row.libraryId === libraryId,
	);
	const table = (
		<Table density="comfortable" fill>
			<TableHeader>
				<TableRow>
					{catalog.columns.map((column) => (
						<TableHead key={column}>{column}</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{visible.map((row) => (
					<TableRow
						key={row.id}
						data-state={row.id === libraryId ? 'selected' : undefined}
						onClick={() => setLibraryId(row.id)}
					>
						{catalog.cells(row).map((value, index) => (
							<TableCell key={catalog.columns[index] ?? String(index)}>{value || '—'}</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);

	return (
		<RecordPage
			toolbar={<FilterButton label={catalog.facetLabel} options={options} selected={selected} onChange={setSelected} />}
		>
			<QueryState
				query={kind === 'norm-library' ? [rowsQuery, normsQuery] : rowsQuery}
				title="Could not load the catalog"
			>
				{kind === 'norm-library' ? (
					<ResponsiveSplit
						className="min-h-0 flex-1"
						primary={<div className="flex min-h-0 flex-1 flex-col">{table}</div>}
						secondary={
							libraryId ? (
								<div className="flex min-h-0 flex-1 flex-col">
									<Table density="comfortable" fill>
										<TableHeader>
											<TableRow>
												<TableHead>Code</TableHead>
												<TableHead>Activity</TableHead>
												<TableHead>Norm</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{selectedNorms.map((norm) => (
												<TableRow key={norm.id}>
													<TableCell>{norm.code}</TableCell>
													<TableCell>{norm.title}</TableCell>
													<TableCell>{`${norm.hoursNew} h new · ${norm.hoursExisting} h existing`}</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</div>
							) : (
								<EmptyState title="Nothing selected" />
							)
						}
						primaryPanelProps={{ defaultSize: 32, minSize: 24 }}
						narrowSecondaryReady={Boolean(libraryId)}
					/>
				) : (
					table
				)}
			</QueryState>
		</RecordPage>
	);
}
