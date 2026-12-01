import { cn, Icon } from '@keska/ui';

export function RailSectionHeader({
	label,
	open,
	onToggle,
	className,
}: {
	label: string;
	open: boolean;
	onToggle: () => void;
	className?: string;
}) {
	return (
		<button
			type="button"
			aria-expanded={open}
			className={cn('keska-rail-nav__section-header keska-focus-ring', className)}
			onClick={onToggle}
		>
			<span className="keska-rail-nav__section-header-label">{label}</span>
			<Icon
				aria-hidden
				className={cn(
					'keska-rail-nav__section-header-chevron',
					!open && 'keska-rail-nav__section-header-chevron--collapsed',
				)}
				name="ChevronDown"
				size={12}
				strokeWidth={1.5}
			/>
		</button>
	);
}
