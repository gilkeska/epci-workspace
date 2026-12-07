import type { WorkItem } from '@epci/client';
import {
	Button,
	DateRangePicker,
	Icon,
	Input,
	keskaSectionLabelClass,
	ScrollArea,
	Sidecar,
	UserAvatar,
} from '@keska/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { ChoiceBadgeMenu } from '../../components/ChoiceBadgeMenu';
import { formatSchedulePeek, scheduleDayCount, formatWhen } from '../format';
import { priorityTone, statusTone } from '../recordMarks';
import { PRIORITY_ORDER, STATUS_ORDER } from './status';
import { canEditWorkItem, type WorkItemPatch } from './workItemPatch';
import { workItemRef } from './workItemDisplay';

function DrawerSection({
	title,
	aside,
	children,
	className,
}: {
	title: string;
	aside?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section className={`flex flex-col gap-3 border-t border-border-subtle pt-4 ${className ?? ''}`}>
			<div className="flex items-center justify-between gap-2">
				<h3 className={keskaSectionLabelClass}>{title}</h3>
				{aside}
			</div>
			{children}
		</section>
	);
}

function FieldBlock({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<span className="text-sm text-text-muted">{label}</span>
			<div className="min-w-0">{children}</div>
		</div>
	);
}

export function WorkItemDetailSidecar({
	item,
	open,
	onOpenChange,
	onUpdate,
}: {
	item: WorkItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onUpdate: (id: string, patch: WorkItemPatch) => void;
}) {
	const [titleDraft, setTitleDraft] = useState('');
	const editable = item ? canEditWorkItem(item) : false;

	useEffect(() => {
		if (!item) return;
		setTitleDraft(item.title);
	}, [item?.id, item?.title]);

	if (!item) return null;

	const scheduleValue =
		item.startDate && item.endDate ? ([item.startDate, item.endDate] as [string, string]) : null;
	const days = scheduleDayCount(item.startDate, item.endDate);

	const commitTitle = () => {
		const trimmed = titleDraft.trim();
		if (!trimmed || trimmed === item.title) return;
		onUpdate(item.id, { title: trimmed });
	};

	return (
		<Sidecar
			open={open}
			width="min(32rem, 48vw)"
			bodyClassName="p-0"
			hideCloseButton
			onClose={() => onOpenChange(false)}
			onCloseRequested={() => onOpenChange(false)}
		>
			<ScrollArea className="h-full min-h-0" orientation="vertical" scrollX={false}>
				<div className="flex flex-col gap-4 p-4">
					<div className="flex items-start justify-between gap-2">
						<div className="flex min-w-0 items-center gap-1.5 text-micro text-text-muted">
							<Icon aria-hidden name="Activity" size={12} className="shrink-0" />
							<span className="truncate">
								{item.projectTitle} / {workItemRef(item.id)}
							</span>
						</div>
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

					{editable ? (
						<Input
							aria-label="Title"
							className="text-lg font-medium"
							size="small"
							value={titleDraft}
							onBlur={commitTitle}
							onChange={(event) => setTitleDraft(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === 'Enter') {
									event.preventDefault();
									commitTitle();
								}
							}}
						/>
					) : (
						<h2 className="text-lg font-medium leading-snug text-foreground">{item.title}</h2>
					)}

					<div className="grid grid-cols-2 gap-x-4 gap-y-4">
						<FieldBlock label="Status">
							<ChoiceBadgeMenu
								disabled={!editable}
								emptyLabel="Status"
								label="Status"
								options={STATUS_ORDER.map((status) => ({
									value: status,
									label: status,
									tone: statusTone(status),
								}))}
								tone={statusTone(item.status)}
								value={item.status}
								onChange={(status) => onUpdate(item.id, { status })}
							/>
						</FieldBlock>
						<FieldBlock label="Priority">
							<ChoiceBadgeMenu
								disabled={!editable}
								emptyLabel="Priority"
								label="Priority"
								options={PRIORITY_ORDER.map((priority) => ({
									value: priority,
									label: priority,
									tone: priorityTone(priority),
								}))}
								tone={priorityTone(item.priority)}
								value={item.priority}
								onChange={(priority) => onUpdate(item.id, { priority })}
							/>
						</FieldBlock>
						<FieldBlock label="Assignee">
							{item.assignee ? (
								<span className="inline-flex items-center gap-2 text-sm">
									<UserAvatar
										size="sm"
										className="bg-primary/15 text-primary"
										user={{ object_id: item.assignee, display_name: item.assignee }}
									/>
									{item.assignee}
								</span>
							) : (
								<span className="text-sm text-foreground">—</span>
							)}
						</FieldBlock>
						<FieldBlock label="Schedule">
							{editable ? (
								<DateRangePicker
									placeholder="Schedule"
									size="small"
									triggerVariant="underline"
									value={scheduleValue}
									onChange={(next) => {
										if (!next) return;
										onUpdate(item.id, { startDate: next[0], endDate: next[1] });
									}}
								/>
							) : (
								<span className="text-sm tabular-nums text-foreground">
									{scheduleValue ? formatSchedulePeek(scheduleValue[0], scheduleValue[1]) : '—'}
									{days != null ? ` · ${days} d` : ''}
								</span>
							)}
						</FieldBlock>
					</div>

					<DrawerSection title="Planning" aside={<span className="text-micro text-text-muted">Live dates</span>}>
						<table className="w-full text-sm">
							<thead>
								<tr className="text-left text-text-muted">
									<th className="pb-2 font-normal" />
									<th className="pb-2 font-normal">Start</th>
									<th className="pb-2 font-normal">End</th>
								</tr>
							</thead>
							<tbody className="text-foreground">
								<tr>
									<td className="py-1 pr-3 text-text-muted">Live</td>
									<td className="py-1 tabular-nums">{item.startDate ? formatWhen(item.startDate) : '—'}</td>
									<td className="py-1 tabular-nums">{item.endDate ? formatWhen(item.endDate) : '—'}</td>
								</tr>
							</tbody>
						</table>
					</DrawerSection>

					<DrawerSection title="Details">
						<div className="flex flex-col gap-2 text-sm">
							<div className="flex items-baseline justify-between gap-3">
								<span className="text-text-muted">Created by</span>
								<span className="text-foreground">{item.createdBy || '—'}</span>
							</div>
							<div className="flex items-baseline justify-between gap-3">
								<span className="text-text-muted">Project</span>
								<span className="truncate text-foreground">{item.projectTitle || '—'}</span>
							</div>
						</div>
					</DrawerSection>
				</div>
			</ScrollArea>
		</Sidecar>
	);
}