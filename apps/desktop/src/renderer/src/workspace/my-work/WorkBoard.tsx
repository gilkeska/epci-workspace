import type { WorkItem } from '@epci/client';
import { Board, BoardCard, BoardColumn, Button, Icon, ItemCard } from '@keska/ui';
import { type MouseEvent, useRef } from 'react';
import type { InspectAnchor } from '../../components/inspectAnchor';
import { formatWhen } from '../format';
import { useWorkItemInteractions } from './WorkItemInteractions';
import { STATUS_ORDER } from './status';

const COLUMN_IDS = [...STATUS_ORDER];

export function WorkBoard({
	items,
	onMove,
	onCreateInProject,
}: {
	items: WorkItem[];
	onMove: (id: string, status: string) => void;
	onCreateInProject?: (projectTitle: string) => void;
}) {
	const { openItem, openItemMenu } = useWorkItemInteractions();

	return (
		<Board
			columnIds={COLUMN_IDS}
			onMove={(cardId, _fromColumnId, toColumnId) => {
				onMove(cardId, toColumnId);
			}}
		>
			{STATUS_ORDER.map((status) => {
				const cards = items.filter((item) => item.status === status);
				return (
					<BoardColumn key={status} count={cards.length} id={status} title={status}>
						{cards.map((item) => (
							<BoardCardItem
								key={item.id}
								item={item}
								status={status}
								onOpen={openItem}
								onMenu={openItemMenu}
								onCreateInProject={onCreateInProject}
							/>
						))}
					</BoardColumn>
				);
			})}
		</Board>
	);
}

function BoardCardItem({
	item,
	status,
	onOpen,
	onMenu,
	onCreateInProject,
}: {
	item: WorkItem;
	status: string;
	onOpen: (id: string, anchor: InspectAnchor) => void;
	onMenu: (id: string, event: MouseEvent) => void;
	onCreateInProject?: (projectTitle: string) => void;
}) {
	const clickPoint = useRef<InspectAnchor>({ clientX: 0, clientY: 0 });

	return (
		<BoardCard columnId={status} id={item.id} label={item.title}>
			<div
				className="w-full min-w-0"
				onPointerDown={(event) => {
					clickPoint.current = { clientX: event.clientX, clientY: event.clientY };
				}}
				onContextMenu={(event) => onMenu(item.id, event)}
			>
				<ItemCard
					as="div"
					className="w-full min-w-0"
					density="compact"
					showNavArrow
					title={item.title}
					titleMeta={
						item.endDate ? (
							<p className="mt-1 truncate text-micro leading-snug text-text-muted">
								Due {formatWhen(item.endDate)}
							</p>
						) : undefined
					}
					actions={
						<div className="flex min-w-0 flex-1 items-center gap-1">
							<span className="min-w-0 truncate text-micro leading-snug text-text-secondary">
								{item.projectTitle}
							</span>
							{onCreateInProject && item.projectTitle ? (
								<Button
									type="button"
									variant="ghost"
									size="inline"
									className="size-5 shrink-0 p-0 text-text-muted hover:text-foreground"
									aria-label={`Add task in ${item.projectTitle}`}
									onPointerDown={(event) => event.stopPropagation()}
									onClick={(event) => {
										event.stopPropagation();
										onCreateInProject(item.projectTitle);
									}}
								>
									<Icon aria-hidden name="Plus" size={12} strokeWidth={2} />
								</Button>
							) : null}
						</div>
					}
					actionsClassName="w-full justify-start"
					onSelect={() => onOpen(item.id, clickPoint.current)}
				/>
			</div>
		</BoardCard>
	);
}