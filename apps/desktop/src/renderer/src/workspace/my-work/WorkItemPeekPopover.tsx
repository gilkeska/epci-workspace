import type { WorkItem } from '@epci/client';
import type { ReactNode } from 'react';
import { Badge, Button, Icon, Popover, PopoverContent, UserAvatar } from '@keska/ui';
import type { InspectAnchor } from '../../components/inspectAnchor';
import { resolveInspectAnchor } from '../../components/inspectAnchor';
import { formatSchedulePeek, scheduleDayCount } from '../format';
import { priorityTone, statusTone } from '../recordMarks';
import { workItemRef } from './workItemDisplay';

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-2">
			<span className="pt-0.5 text-sm text-text-muted">{label}</span>
			<div className="min-w-0 text-sm text-foreground">{children}</div>
		</div>
	);
}

export function WorkItemPeekPopover({
	item,
	anchor,
	open,
	onOpenChange,
	onOpenDrawer,
}: {
	item: WorkItem | null;
	anchor: InspectAnchor | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onOpenDrawer: () => void;
}) {
	if (!item || !anchor) return null;

	const days = scheduleDayCount(item.startDate, item.endDate);
	const scheduleLabel = formatSchedulePeek(item.startDate, item.endDate);

	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverContent
				anchor={resolveInspectAnchor(anchor)}
				align="start"
				className="w-[min(22.5rem,calc(100vw-2rem))] p-0 shadow-lg"
				mobilePresentation="popover"
				side="right"
				sideOffset={8}
			>
				<div className="flex flex-col gap-3 p-4">
					<div className="flex items-start justify-between gap-2">
						<div className="flex min-w-0 items-center gap-1.5 text-micro text-text-muted">
							<Icon aria-hidden name="Activity" size={12} className="shrink-0 text-text-muted" />
							<span className="truncate">
								Work · {workItemRef(item.id)}
							</span>
						</div>
						<div className="flex shrink-0 items-center gap-0.5">
							<Button
								type="button"
								variant="ghost"
								size="square-sm"
								aria-label="Open full details"
								onClick={() => {
									onOpenChange(false);
									onOpenDrawer();
								}}
							>
								<Icon aria-hidden name="SquareArrowOutUpRight" size={14} />
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="square-sm"
								aria-label="Close"
								onClick={() => onOpenChange(false)}
							>
								<Icon aria-hidden name="X" size={14} />
							</Button>
						</div>
					</div>

					<h2 className="text-base font-medium leading-snug text-foreground">{item.title}</h2>

					<div className="flex flex-wrap items-center gap-2">
						<Badge appearance="dot" tone={statusTone(item.status)} label={item.status} />
						<Badge variant="outline" tone={priorityTone(item.priority)} label={item.priority} />
					</div>

					<div className="flex flex-col gap-2.5">
						<MetaRow label="Assignee">
							{item.assignee ? (
								<span className="inline-flex min-w-0 items-center gap-2">
									<UserAvatar
										size="sm"
										className="shrink-0 bg-primary/15 text-primary"
										user={{ object_id: item.assignee, display_name: item.assignee }}
									/>
									<span className="truncate">{item.assignee}</span>
								</span>
							) : (
								'—'
							)}
						</MetaRow>
						<MetaRow label="Schedule">
							{scheduleLabel ? (
								<span className="inline-flex min-w-0 flex-wrap items-center gap-1.5 tabular-nums">
									<Icon aria-hidden name="Calendar" size={14} className="shrink-0 text-text-muted" />
									<span>{scheduleLabel}</span>
									{days != null ? <span className="text-text-muted">· {days} d</span> : null}
								</span>
							) : (
								'—'
							)}
						</MetaRow>
						<MetaRow label="Project">
							<span className="inline-flex min-w-0 items-center gap-0.5 text-primary">
								<span className="truncate">{item.projectTitle || '—'}</span>
								<Icon aria-hidden name="ChevronRight" size={14} className="shrink-0" />
							</span>
						</MetaRow>
					</div>
				</div>

				<div className="flex items-center justify-between gap-3 border-t border-border-subtle px-4 py-2.5">
					<p className="min-w-0 truncate text-micro text-text-muted">
						{item.createdBy ? `Created by ${item.createdBy}` : null}
					</p>
					<Button
						type="button"
						variant="ghost"
						size="inline"
						className="shrink-0 gap-1 px-0 text-primary hover:text-primary"
						onClick={() => {
							onOpenChange(false);
							onOpenDrawer();
						}}
					>
						Open item
						<Icon aria-hidden name="ArrowRight" size={14} />
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}