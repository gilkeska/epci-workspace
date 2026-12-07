import type { WorkItem } from '@epci/client';
import { AdvancedCalendar } from '@keska/ui';
import { inspectAnchorFromEvent } from '../../components/inspectAnchor';
import { useWorkItemInteractions } from './WorkItemInteractions';

function sameDay(iso: string, date: Date): boolean {
	const [year, month, day] = iso.split('-').map(Number);
	return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day;
}

export function WorkCalendar({
	items,
	date,
	interval,
	onDateChange,
	onIntervalChange,
}: {
	items: WorkItem[];
	date: Date;
	interval: 'weekly' | 'monthly';
	onDateChange: (date: Date) => void;
	onIntervalChange: (interval: 'weekly' | 'monthly') => void;
}) {
	const { openItem, openItemMenu } = useWorkItemInteractions();

	const renderDue = (day: { date: Date }) => {
		const due = items.filter((item) => sameDay(item.endDate, day.date));
		if (due.length === 0) return null;
		return (
			<div className="flex h-full flex-col gap-1 text-start">
				{due.map((item) => (
					<button
						key={item.id}
						type="button"
						className="truncate rounded px-0.5 text-left text-xs text-text-secondary hover:bg-muted hover:text-foreground"
						onClick={(event) => {
							event.stopPropagation();
							openItem(item.id, inspectAnchorFromEvent(event));
						}}
						onContextMenu={(event) => {
							event.stopPropagation();
							openItemMenu(item.id, event);
						}}
					>
						{item.title}
					</button>
				))}
			</div>
		);
	};
	return (
		<div className="epci-deadline-calendar min-h-0 min-w-0 flex-1">
			<AdvancedCalendar
				params={{ availableIntervals: ['weekly', 'monthly'] }}
				currentDate={date}
				currentInterval={interval}
				onCurrentDateChange={onDateChange}
				onCurrentIntervalChange={(next) => {
					if (next === 'weekly' || next === 'monthly') onIntervalChange(next);
				}}
				renderDayCell={renderDue}
				renderExpandedDayCell={renderDue}
			/>
		</div>
	);
}
