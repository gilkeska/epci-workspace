import type { WorkItem } from '@epci/client';
import { ScrollArea, ScrollAreaWide } from '@keska/ui';
import { useRef, useState } from 'react';
import { formatDay } from '../format';
import { NeutralMark, PriorityMark } from '../recordMarks';
import { STATUS_ORDER } from './status';

const LANE_DOT: Record<string, string> = {
	Pending: 'var(--badge-warning-fg)',
	'In progress': 'var(--badge-info-fg)',
	Done: 'var(--badge-success-fg)',
};

export function WorkBoard({ items, onMove }: { items: WorkItem[]; onMove: (id: string, status: string) => void }) {
	const dragging = useRef<string | null>(null);
	const [over, setOver] = useState<string | null>(null);
	const [held, setHeld] = useState<string | null>(null);

	const move = (id: string, status: string) => {
		const item = items.find((row) => row.id === id);
		if (!item || item.status === status) return;
		onMove(id, status);
	};

	return (
		<ScrollArea
			className="h-full min-h-0 w-full min-w-0 flex-1"
			contentClassName="h-full"
			orientation="both"
			scrollY={false}
			viewportClassName="h-full"
		>
			<div className="grid h-full auto-cols-[minmax(260px,1fr)] grid-flow-col grid-rows-1 gap-3">
				{STATUS_ORDER.map((status) => {
					const cards = items.filter((item) => item.status === status);
					const active = over === status;
					return (
						<section
							key={status}
							aria-label={status}
							className={`flex h-full min-h-0 min-w-[260px] flex-col rounded-xl p-2 transition-colors ${active ? 'bg-primary/10' : ''}`}
							onDragOver={(event) => {
								event.preventDefault();
								if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
								setOver(status);
							}}
							onDragLeave={(event) => {
								const next = event.relatedTarget;
								if (!next || !event.currentTarget.contains(next as Node))
									setOver((current) => (current === status ? null : current));
							}}
							onDrop={(event) => {
								event.preventDefault();
								setOver(null);
								const id = dragging.current;
								dragging.current = null;
								setHeld(null);
								if (id) move(id, status);
							}}
						>
							<header className="flex shrink-0 items-center gap-2 px-2 py-1.5">
								<span
									className="size-2 shrink-0 rounded-full"
									style={{ background: LANE_DOT[status] ?? 'var(--text-muted)' }}
									aria-hidden
								/>
								<h2 className="m-0 text-sm font-normal text-text-primary">{status}</h2>
								<span className="rounded-sm bg-background/80 px-1.5 py-0.5 text-xs tabular-nums text-text-muted">
									{cards.length}
								</span>
							</header>
							<ScrollAreaWide
								className="min-h-0 flex-1"
								chrome="hidden"
								contentClassName="flex flex-col gap-2 px-1 pb-1"
								noBottomPadding
								orientation="vertical"
							>
								{cards.map((item) => (
									<button
										key={item.id}
										type="button"
										aria-label={`${item.title}, ${item.status}`}
										draggable
										className={`w-full cursor-grab rounded-lg border border-border/70 bg-card px-3 py-2.5 text-start shadow-sm outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-primary/40 ${held === item.id ? 'opacity-50' : ''}`}
										onDragStart={(event) => {
											dragging.current = item.id;
											setHeld(item.id);
											if (event.dataTransfer) {
												event.dataTransfer.effectAllowed = 'move';
												event.dataTransfer.setData('text/plain', item.id);
											}
										}}
										onDragEnd={() => {
											dragging.current = null;
											setHeld(null);
											setOver(null);
										}}
										onKeyDown={(event) => {
											if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
											const index = STATUS_ORDER.indexOf(item.status);
											const next = STATUS_ORDER[index + (event.key === 'ArrowRight' ? 1 : -1)];
											if (!next) return;
											event.preventDefault();
											move(item.id, next);
										}}
									>
										<div className="flex items-start gap-2">
											<h3 className="m-0 min-w-0 flex-1 text-sm text-text-primary">{item.title}</h3>
											<PriorityMark priority={item.priority} />
										</div>
										<div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
											<NeutralMark label={item.projectTitle} />
											<NeutralMark label={item.assignee} />
											<span className="text-xs tabular-nums text-text-muted">{formatDay(item.endDate)}</span>
										</div>
									</button>
								))}
								{cards.length === 0 ? (
									<p className="m-0 flex flex-1 items-center justify-center rounded-lg border border-dashed border-border-subtle px-3 py-6 text-center text-xs text-text-muted">
										Drop work here
									</p>
								) : null}
							</ScrollAreaWide>
						</section>
					);
				})}
			</div>
		</ScrollArea>
	);
}
