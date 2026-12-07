import { Badge, BrandIconTile, cn, type BadgeTone } from '@keska/ui';

const PEOPLE = new Set(['Assigned To', 'Assignee', 'Created By', 'Purchaser']);

/** Lucide signal bars: one for low, two for medium, three for high. */
const SIGNAL_BARS = ['M2 20h.01', 'M7 20v-4', 'M12 20v-8', 'M17 20V8'] as const;

export function PriorityMark({ priority }: { priority: string }) {
	const bars = priority === 'High' ? 4 : priority === 'Low' ? 2 : 3;
	const color =
		priority === 'High' ? 'var(--badge-warning-fg)' : priority === 'Low' ? 'var(--text-muted)' : 'var(--badge-info-fg)';
	return (
		<svg
			aria-label={priority || 'Priority'}
			role="img"
			width={16}
			height={16}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={1.75}
			strokeLinecap="round"
			strokeLinejoin="round"
			className="shrink-0"
		>
			{SIGNAL_BARS.slice(0, bars).map((d) => (
				<path key={d} d={d} />
			))}
		</svg>
	);
}

export function PriorityIconTile({ priority }: { priority: string }) {
	return (
		<BrandIconTile
			size="card"
			className={cn(
				'size-7 rounded-md',
				priority === 'High' &&
					'border-[color-mix(in_srgb,var(--badge-warning-fg)_22%,var(--border-subtle))] bg-[var(--badge-warning-bg)]',
				priority === 'Low' && 'border-border-subtle bg-muted/50',
				priority !== 'High' &&
					priority !== 'Low' &&
					'border-[color-mix(in_srgb,var(--badge-info-fg)_18%,var(--border-subtle))] bg-[var(--badge-info-bg)]',
			)}
		>
			<PriorityMark priority={priority} />
		</BrandIconTile>
	);
}

export function NeutralMark({ label }: { label: string }) {
	if (!label) return <>—</>;
	return <Badge tone="neutral" label={label} />;
}

export function isPersonColumn(label: string): boolean {
	return PEOPLE.has(label);
}

const SUCCESS = new Set(['Done', 'Issued', 'Current', 'Ordered', 'Awarded']);
const INFO = new Set(['In progress', 'In review', 'Open']);
const WARNING = new Set(['Pending', 'Draft', 'Enquiry', 'Hold']);

export function statusTone(status: string): BadgeTone {
	if (SUCCESS.has(status)) return 'success';
	if (INFO.has(status)) return 'info';
	if (WARNING.has(status)) return 'warning';
	return 'neutral';
}

export function priorityTone(priority: string): BadgeTone {
	if (priority === 'High') return 'warning';
	if (priority === 'Low') return 'neutral';
	return 'info';
}
