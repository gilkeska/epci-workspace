import { Icon } from '@keska/ui';
import type { ReactNode } from 'react';
import { ObjectTile } from '../components/ObjectTile';

/** Three equal cards across, the same rhythm as the summary metrics. */
export function OverviewGrid({ children }: { children: ReactNode }) {
	return <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">{children}</div>;
}

export function OverviewShortcut({
	icon,
	title,
	detail,
	onClick,
}: {
	icon: string;
	title: string;
	detail: string;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex min-w-0 items-center gap-3 rounded-lg border border-border/70 bg-card/40 px-4 py-4 text-left transition-colors hover:bg-surface-hover"
		>
			<ObjectTile name={icon} />
			<span className="min-w-0 flex-1">
				<span className="block text-sm text-text-primary">{title}</span>
				<span className="block truncate text-xs text-text-muted">{detail}</span>
			</span>
			<Icon aria-hidden name="ChevronRight" size={14} strokeWidth={1.5} className="shrink-0 text-text-muted" />
		</button>
	);
}
