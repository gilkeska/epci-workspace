import {
	Button,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
	Icon,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AddBlockMenu } from './AddBlockMenu';
import { AddLine } from './AddLine';
import { PURPOSE_DRAFT, newBlock } from './blockInsert';
import { BlockView } from './blocks/BlockView';
import { CommentThreadCard } from './comments/CommentThreadCard';
import { DEMO_PEOPLE, STATUS_LABELS, personName } from './demoData';
import {
	hasContent,
	lastId,
	proposeOps,
	redo,
	sectionEnd,
	sections,
	sgList,
	sgOpen,
	undo,
	type DocBlock,
} from '../engine';
import { inlineToHtml } from './prose/proseCodec';
import { documentStoreFor } from './seed';
import { SuggestionPill } from './suggestions/SuggestionPill';
import { useDocumentShell } from './useDocumentShell';

export type DocumentCanvasProps = {
	documentId: string;
	title: string;
};

function GhostBlocks({
	store,
	afterId,
	onSuggestionClick,
}: {
	store: ReturnType<typeof documentStoreFor>;
	afterId: string;
	onSuggestionClick: (id: string, anchor: HTMLElement) => void;
}) {
	const doc = store.doc;
	return (
		<>
			{sgList(store)
				.filter((s) => s.kind === 'block' && s.op.after === afterId)
				.map((s) => {
					if (s.kind !== 'block') return null;
					const b = s.op.block;
					const txt = 'markdown' in b && b.markdown !== undefined ? b.markdown : `New ${b.type}`;
					return (
						<div key={s.id} className="epci-blk epci-ghost-block" data-ghost={s.id}>
							<div
								className="epci-prose epci-prose--pending"
								role="button"
								tabIndex={0}
								onClick={(e) => onSuggestionClick(s.id, e.currentTarget)}
								onKeyDown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') onSuggestionClick(s.id, e.currentTarget);
								}}
							>
								<span className="epci-sg epci-sg--ins" data-epci-suggestion-insert dangerouslySetInnerHTML={{ __html: inlineToHtml(txt, doc) }} />
							</div>
						</div>
					);
				})}
		</>
	);
}

export function DocumentCanvas({ documentId, title }: DocumentCanvasProps) {
	const store = useMemo(() => documentStoreFor(documentId, title), [documentId, title]);

	const shell = useDocumentShell(store);
	// renderTick drives re-render after structural / suggestion changes
	void shell.renderTick;

	const doc = store.doc;
	const openSuggestions = sgOpen(store);
	const [activeComment, setActiveComment] = useState<{ id: string; rect: DOMRect } | null>(null);
	const [pill, setPill] = useState<{ id: string; rect: DOMRect } | null>(null);
	const [source, setSource] = useState<{ rect: DOMRect; title: string; detail: string } | null>(null);
	const [selectionBar, setSelectionBar] = useState<{ rect: DOMRect; quote: string; blockId: string } | null>(
		null,
	);

	const STATUSES = [
		['draft', 'Draft'],
		['review', 'In review'],
		['approved', 'Approved'],
	] as const;

	const onSuggestionClick = useCallback((id: string, el?: HTMLElement) => {
		const rect = el?.getBoundingClientRect() ?? document.body.getBoundingClientRect();
		setPill({ id, rect });
	}, []);

	const reviewNextSuggestion = useCallback(() => {
		const mark = document.querySelector<HTMLElement>(
			'[data-epci-suggestion-insert], [data-epci-suggestion-delete], .epci-ghost-block',
		);
		if (!mark) return;
		mark.scrollIntoView({ block: 'center' });
		const id = mark.closest('[data-sg]')?.getAttribute('data-sg') ?? mark.getAttribute('data-ghost');
		if (id && mark) onSuggestionClick(id, mark);
	}, [onSuggestionClick]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey)) return;
			const key = event.key.toLowerCase();
			if (key !== 'z') return;
			const root = document.querySelector('[data-testid="document-canvas"]');
			if (!root?.contains(document.activeElement)) return;
			event.preventDefault();
			if (event.shiftKey) redo(store);
			else undo(store);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [store]);

	const activeThread = activeComment
		? store.comments.find((c) => c.id === activeComment.id) ?? null
		: null;

	return (
			<div
				className="epci-doc-canvas flex h-full min-h-0 flex-col"
				data-testid="document-canvas"
				onClick={(event) => {
					const chip = (event.target as HTMLElement).closest('.epci-fact, .epci-ref-chip');
					if (!(chip instanceof HTMLElement)) return;
					event.preventDefault();
					const detail = chip.dataset.source || (chip.classList.contains('epci-ref-chip') ? 'Live reference. Freezes when this is issued.' : 'No source recorded');
					setSource({
						rect: chip.getBoundingClientRect(),
						title: chip.textContent ?? 'Source',
						detail,
					});
				}}
			>
			<header className="epci-canvas-header flex items-center gap-2 border-b border-border px-4">
				<DropdownMenu>
					<DropdownMenuTrigger
						nativeButton
						render={
							<button type="button" className="epci-status-chip" aria-label="Document status">
								<span className={`epci-status-dot epci-status-dot--${doc.statusId.replace(/-/g, '_')}`} />
								{STATUS_LABELS[doc.statusId] ?? doc.statusId}
							</button>
						}
					/>
					<DropdownMenuContent align="start">
						<DropdownMenuGroup>
							<DropdownMenuLabel>Status</DropdownMenuLabel>
							{STATUSES.map(([id, label]) => (
								<DropdownMenuItem
									key={id}
									onClick={() => {
										if (id === doc.statusId || shell.readOnly) return;
										shell.run([{ op: 'setMeta', key: 'statusId', value: id }], { label: `Status: ${label}` });
									}}
								>
									{label}
								</DropdownMenuItem>
							))}
						</DropdownMenuGroup>
					</DropdownMenuContent>
				</DropdownMenu>
				<span className="text-muted-foreground text-xs" data-testid="doc-saved">
					<Icon name="Check" size={12} aria-hidden /> Saved
				</span>
				<span className="flex-1" />
				<span className="epci-presence text-muted-foreground text-xs">
					{DEMO_PEOPLE.ola.initials} {DEMO_PEOPLE.kari.initials}
				</span>
			</header>

			<div className="epci-doc-scroll min-h-0 flex-1 overflow-auto p-6">
				<div
					className="epci-doc-page mx-auto max-w-3xl"
					onMouseUp={() => {
						const sel = window.getSelection();
						const quote = sel?.toString().trim() ?? '';
						if (!sel || sel.isCollapsed || !quote || sel.rangeCount === 0) {
							setSelectionBar(null);
							return;
						}
						const node = sel.anchorNode;
						const el = node instanceof Element ? node : node?.parentElement;
						const host = el?.closest('[data-bk]');
						const blockId = host?.getAttribute('data-bk');
						if (!blockId) {
							setSelectionBar(null);
							return;
						}
						const rect = sel.getRangeAt(0).getBoundingClientRect();
						setSelectionBar({ rect, quote: quote.slice(0, 140), blockId });
					}}
				>
					{openSuggestions.length > 0 ? (
						<div className="epci-suggestion-bar" data-testid="suggestion-bar">
							<span className="epci-suggestion-bar__mark" title="Suggested by the agent">
								<Icon name="Sparkles" size={12} aria-hidden />
							</span>
							<strong>
								{openSuggestions.length} suggestion{openSuggestions.length > 1 ? 's' : ''}
							</strong>
							<span className="epci-suggestion-bar__split">
								<Button type="button" size="xs" onClick={() => shell.acceptAllSuggestions()}>
									Accept all
								</Button>
								<DropdownMenu>
									<DropdownMenuTrigger
										nativeButton
										render={
											<Button type="button" size="xs" aria-label="More suggestion actions" title="More choices">
												<Icon name="ChevronDown" size={14} aria-hidden />
											</Button>
										}
									/>
									<DropdownMenuContent align="end">
										<DropdownMenuItem onClick={reviewNextSuggestion}>Review one by one</DropdownMenuItem>
										<DropdownMenuItem onClick={() => shell.rejectAllSuggestions()}>Reject all</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</span>
						</div>
					) : null}

					<div className="epci-doc-hero">
						<div
							className="epci-doc-title__text"
							contentEditable={!shell.readOnly}
							suppressContentEditableWarning
							aria-label="Document title"
							data-testid="doc-title"
							onInput={(e) =>
								shell.typeEdit(
									{ op: 'setMeta', key: 'title', value: e.currentTarget.textContent ?? '' },
									'title',
								)
							}
						>
							{doc.title}
						</div>
						<div className="epci-doc-sub text-muted-foreground flex flex-wrap gap-1">
							<span>Owner {personName(doc.ownerId)}</span>
							<span>·</span>
							<span>Rev {doc.revision}</span>
							<span>·</span>
							<span>Rev #{doc.rev}</span>
						</div>
					</div>

					{sections(doc).map((sec) => {
						const heading = sec.h;
						if (!heading || heading.type !== 'heading') {
							return sec.blocks.map((b: DocBlock) => (
								<BlockView
									key={b.id}
									store={store}
									block={b}
									shell={shell}
									comments={store.comments}
									onOpenComment={(id, anchor) =>
										setActiveComment({ id, rect: anchor.getBoundingClientRect() })
									}
									onSuggestionClick={onSuggestionClick}
								/>
							));
						}
						const sectionBlocks = sec.blocks;
						const requiredEmpty =
							heading.section?.required &&
							!sectionBlocks.some(hasContent) &&
							!sgList(store).some((s) => s.kind === 'block' && s.op.after === heading.id);
						return (
							<section key={heading.id} className="epci-section" data-sid={heading.id}>
								<h2
									className="epci-section-heading"
									id={heading.id}
									contentEditable={!shell.readOnly}
									suppressContentEditableWarning
									data-testid={heading.id === 'sec-scope' ? 'section-scope' : undefined}
									onInput={(e) =>
										shell.typeEdit(
											{
												op: 'setText',
												id: heading.id,
												field: 'text',
												expect: (() => {
													const live = store.doc.blocks.find((b) => b.id === heading.id);
													return live && live.type === 'heading' ? live.text : heading.text;
												})(),
												markdown: e.currentTarget.textContent ?? '',
											},
											`hd:${heading.id}`,
										)
									}
								>
									{heading.text}
								</h2>
								{requiredEmpty ? (
									<div className="epci-required-empty">
										<p>Why does this procedure exist? One or two sentences on what it protects and who it applies to.</p>
										<span className="epci-required-empty__actions">
											<Button
												type="button"
												size="xs"
												onClick={() => {
													const block = newBlock('text');
													if (block.type === 'text') block.markdown = PURPOSE_DRAFT;
													proposeOps(
														store,
														[{ op: 'insertBlock', after: sectionEnd(store.doc, heading.id), block }],
														'Draft the Purpose',
														'agent',
													);
													store.onChange?.(store, false);
												}}
											>
												Draft with agent
											</Button>
											<Button
												type="button"
												size="xs"
												variant="outline"
												onClick={() =>
													shell.run(
														[
															{
																op: 'insertBlock',
																after: sectionEnd(store.doc, heading.id),
																block: newBlock('text'),
															},
														],
														{ label: 'Add paragraph' },
													)
												}
											>
												Write it myself
											</Button>
										</span>
									</div>
								) : null}
								<GhostBlocks store={store} afterId={heading.id} onSuggestionClick={onSuggestionClick} />
								{sectionBlocks.map((b) => (
									<div key={b.id} className="epci-blk-row">
										{shell.readOnly ? null : <AddBlockMenu afterId={b.id} shell={shell} />}
										<BlockView
											store={store}
											block={b}
											shell={shell}
											comments={store.comments}
											onOpenComment={(id, anchor) =>
												setActiveComment({ id, rect: anchor.getBoundingClientRect() })
											}
											onSuggestionClick={onSuggestionClick}
										/>
										{shell.readOnly ? null : (
											<button
												type="button"
												className="epci-blk-del"
												aria-label={`Delete ${b.type}`}
												onClick={() =>
													shell.run([{ op: 'removeBlock', id: b.id }], { label: 'Delete block' })
												}
											>
												<Icon name="X" size={12} aria-hidden />
											</button>
										)}
										<GhostBlocks store={store} afterId={b.id} onSuggestionClick={onSuggestionClick} />
									</div>
								))}
								{shell.readOnly ? null : <AddLine afterId={sectionEnd(store.doc, heading.id)} shell={shell} />}
							</section>
						);
					})}
					{shell.readOnly ? null : (
						<Button
							type="button"
							size="xs"
							variant="ghost"
							className="mt-3"
							onClick={() =>
								shell.run(
									[
										{
											op: 'insertBlock',
											after: lastId(store.doc),
											block: { id: `sec-${Date.now()}`, type: 'heading', level: 2, text: 'New section' },
										},
									],
									{ label: 'Add section' },
								)
							}
						>
							<Icon name="Plus" size={12} aria-hidden /> Add section
						</Button>
					)}
				</div>
			</div>

			{pill
				? createPortal(
						<SuggestionPill
							onAccept={() => {
								shell.acceptSuggestion(pill.id);
								setPill(null);
							}}
							onReject={() => {
								shell.rejectSuggestion(pill.id);
								setPill(null);
							}}
							anchor={pill.rect}
						/>,
						document.body,
					)
				: null}
			{selectionBar
				? createPortal(
						<div
							className="epci-overlay epci-selbar"
							style={{ left: selectionBar.rect.left, top: Math.max(8, selectionBar.rect.top - 40) }}
						>
							<button
								type="button"
								onClick={() => {
									const id = `c-${Date.now()}`;
									store.comments.push({
										id,
										blockId: selectionBar.blockId,
										quote: selectionBar.quote,
										res: false,
										msgs: [],
									});
									store.onChange?.(store, false);
									const anchor = document.querySelector<HTMLElement>(`[data-epci-comment="${id}"]`);
									setActiveComment({
										id,
										rect: anchor?.getBoundingClientRect() ?? selectionBar.rect,
									});
									setSelectionBar(null);
									window.getSelection()?.removeAllRanges();
								}}
							>
								Comment
							</button>
						</div>,
						document.body,
					)
				: null}
			{source
				? createPortal(
						<div
							className="epci-overlay epci-source-pop"
							role="dialog"
							aria-label="Source"
							style={{ left: source.rect.left, top: source.rect.bottom + 6 }}
						>
							<strong>{source.title}</strong>
							<p>{source.detail}</p>
							<button type="button" onClick={() => setSource(null)}>
								Close
							</button>
						</div>,
						document.body,
					)
				: null}

			{activeThread && activeComment
				? createPortal(
						<CommentThreadCard
							thread={activeThread}
							anchorRect={activeComment.rect}
							onClose={() => setActiveComment(null)}
							onReply={(t) => {
								activeThread.msgs.push({ by: 'ola', t, at: 'now' });
								setActiveComment(null);
								store.onChange?.(store, false);
							}}
							onToggleResolved={() => {
								activeThread.res = !activeThread.res;
								setActiveComment(null);
								store.onChange?.(store, false);
							}}
						/>,
						document.body,
					)
				: null}
		</div>
	);
}