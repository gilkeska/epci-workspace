import { Button, Icon } from '@keska/ui';
import { Fragment } from 'react';
import { sgList, type DocBlock, type DocStore, type TableBlock } from '../../engine';
import { PersonAssignMenu } from '../PersonAssignMenu';
import type { DocumentShell } from '../useDocumentShell';

type Props = {
	store: DocStore;
	block: TableBlock;
	shell: DocumentShell;
};

export function TableBlockView({ store, block, shell }: Props) {
	const { readOnly, run, typeEdit } = shell;
	const cellSuggestions = (rowId: string, colId: string) =>
		sgList(store).find(
			(s) => s.kind === 'cell' && s.op.id === block.id && s.op.rowId === rowId && s.op.colId === colId,
		);

	return (
		<div className="epci-table-wrap tableWrapper">
			<table>
				<thead>
					<tr>
						{block.columns.map((col) => (
							<th key={col.id}>{col.label}</th>
						))}
						<th aria-hidden style={{ width: 34 }} />
					</tr>
				</thead>
				<tbody>
					{block.rows.map((row) => {
						const sgRow = block.columns.some((c) => cellSuggestions(row.id, c.id));
						return (
							<Fragment key={row.id}>
								<tr data-r={row.id}>
									{block.columns.map((col) => {
										const value = row.cells[col.id] ?? null;
										if (col.type === 'person') {
											const personId = typeof value === 'string' ? value : null;
											return (
												<td key={col.id} className={personId ? '' : 'epci-cell-need'}>
													<PersonAssignMenu
														personId={personId}
														disabled={readOnly}
														onChange={(next) =>
															run(
																[
																	{
																		op: 'setCell',
																		id: block.id,
																		rowId: row.id,
																		colId: col.id,
																		value: next,
																	},
																],
																{ label: next ? 'Assign person' : 'Unassign person' },
															)
														}
													/>
												</td>
											);
										}
										if (col.type === 'enum') {
											return (
												<td key={col.id}>
													<span className="epci-enum-pill">{value ?? 'Set'}</span>
												</td>
											);
										}
										return (
											<td
												key={col.id}
												contentEditable={!readOnly}
												suppressContentEditableWarning
												onInput={(e) => {
													const el = e.currentTarget;
													const live = store.doc.blocks.find((b) => b.id === block.id);
													const liveRow =
														live && live.type === 'table'
															? live.rows.find((r) => r.id === row.id)
															: undefined;
													const current = liveRow?.cells[col.id] ?? '';
													typeEdit(
														{
															op: 'setCell',
															id: block.id,
															rowId: row.id,
															colId: col.id,
															expect: typeof current === 'string' ? current : '',
															value: el.textContent ?? '',
														},
														`cell:${block.id}:${row.id}:${col.id}`,
													);
												}}
											>
												{value ?? ''}
											</td>
										);
									})}
									<td>
										{!readOnly ? (
											<button
												type="button"
												className="epci-row-del"
												aria-label="Delete row"
												onClick={() =>
													run([{ op: 'removeRow', id: block.id, rowId: row.id }], { label: 'Delete row' })
												}
											>
												<Icon name="X" size={12} aria-hidden />
											</button>
										) : null}
									</td>
								</tr>
								{sgRow ? (
									<tr className="epci-sgrow">
										<td colSpan={block.columns.length + 1}>
											{block.columns.map((col) => {
												const s = cellSuggestions(row.id, col.id);
												if (!s || s.kind !== 'cell') return null;
												return (
													<div key={col.id} className="epci-cellsg">
														<span className="epci-sg epci-sg--ins" data-epci-suggestion-insert>
															{col.label}: {s.op.value}
														</span>
														<Button type="button" size="sm" onClick={() => shell.acceptSuggestion(s.id)}>
															Accept
														</Button>
														<Button type="button" size="sm" variant="ghost" onClick={() => shell.rejectSuggestion(s.id)}>
															Reject
														</Button>
													</div>
												);
											})}
										</td>
									</tr>
								) : null}
							</Fragment>
						);
					})}
				</tbody>
			</table>
			{!readOnly ? (
				<Button
					type="button"
					size="sm"
					variant="ghost"
					className="m-1.5"
					onClick={() => {
						const cells: Record<string, string | null> = {};
						block.columns.forEach((c) => {
							cells[c.id] = c.type === 'person' || c.type === 'task' ? null : '';
						});
						run(
							[
								{
									op: 'insertRow',
									id: block.id,
									after: block.rows.length ? block.rows[block.rows.length - 1].id : null,
									row: { id: `r-${Date.now()}`, cells },
								},
							],
							{ label: 'Add row' },
						);
					}}
				>
					<Icon name="Plus" size={12} aria-hidden /> Add row
				</Button>
			) : null}
		</div>
	);
}

export function isTableBlock(b: DocBlock): b is TableBlock {
	return b.type === 'table';
}