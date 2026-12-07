import { cn, Icon } from '@keska/ui';

export function GlobalNavRow({
	label,
	iconName,
	selected,
	count,
	onSelect,
}: {
	label: string;
	iconName: string;
	selected: boolean;
	/** Open work assigned to the current user. */
	count?: number;
	onSelect: () => void;
}) {
	return (
		<div className="keska-rail-nav__row">
			<button
				type="button"
				aria-current={selected ? 'page' : undefined}
				className={cn(
					'keska-rail-nav__item',
					selected ? 'keska-rail-nav__item--active' : 'keska-rail-nav__item--inactive',
				)}
				onClick={onSelect}
			>
				<span className="keska-rail-nav__item-icon">
					<Icon aria-hidden name={iconName} size={16} strokeWidth={1.5} className="text-current" />
				</span>
				<span className="keska-rail-nav__item-label">{label}</span>
				{count !== undefined && count > 0 ? (
					<span
						className={cn(
							'keska-rail-nav__item-badge tabular-nums',
							selected
								? 'border-2 border-surface-hover'
								: 'border-2 border-[hsl(var(--background))]',
						)}
					>
						{count > 99 ? '99+' : count}
					</span>
				) : null}
			</button>
		</div>
	);
}
