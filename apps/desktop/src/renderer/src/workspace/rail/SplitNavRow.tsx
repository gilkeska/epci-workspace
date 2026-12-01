import { cn, Icon } from '@keska/ui';
import type { ReactNode } from 'react';
import { NavActionButton } from './NavActionButton';

export function SplitNavRow({
	label,
	className,
	icon,
	open,
	selected,
	onOpenOverview,
	onToggle,
	onCreateSession,
}: {
	label: string;
	className?: string;
	icon?: ReactNode;
	open: boolean;
	selected: boolean;
	onOpenOverview: () => void;
	onToggle: () => void;
	onCreateSession: () => void;
}) {
	return (
		<div className={cn('epci-nav-row group/nav', className)}>
			<div className="keska-rail-nav__row epci-split-nav">
				<button
					type="button"
					aria-current={selected ? 'page' : undefined}
					className={cn(
						'keska-rail-nav__item min-w-0 flex-1',
						selected ? 'keska-rail-nav__item--active' : 'keska-rail-nav__item--inactive',
					)}
					onClick={onOpenOverview}
				>
					{icon}
					<span className="keska-rail-nav__item-label">{label}</span>
				</button>
				<button
					type="button"
					aria-expanded={open}
					aria-label={`${open ? 'Collapse' : 'Expand'} ${label}`}
					className="keska-rail-nav__item keska-rail-nav__item--inactive epci-split-nav__toggle"
					onClick={onToggle}
				>
					<Icon
						aria-hidden
						className={cn('epci-split-nav__chevron', open && 'epci-split-nav__chevron--open')}
						name="ChevronDown"
						size={14}
						strokeWidth={1.5}
					/>
				</button>
			</div>
			<div className="epci-nav-row__actions epci-nav-row__actions--before-chevron">
				<NavActionButton label={`New session under ${label}`} icon="Plus" onClick={onCreateSession} />
			</div>
		</div>
	);
}
