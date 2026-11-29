import { Icon, cn } from '@keska/ui';
import { NavActionButton } from './NavActionButton';

export function ProjectSplitRow({
	projectTitle,
	treeOpen,
	selected,
	onSelectProject,
	onToggleTree,
	onCreateSession,
}: {
	projectTitle: string;
	treeOpen: boolean;
	selected: boolean;
	onSelectProject: () => void;
	onToggleTree: () => void;
	onCreateSession: () => void;
}) {
	return (
		<div className="epci-project-split group/project-split keska-rail-nav__group">
			<div className="epci-nav-row group/nav flex min-w-0 items-stretch gap-0.5">
				<div className="keska-rail-nav__row flex min-w-0 flex-1 items-stretch">
					<button
						type="button"
						aria-current={selected ? 'page' : undefined}
						className={cn(
							'keska-rail-nav__item min-w-0 flex-1 rounded-e-none',
							selected ? 'keska-rail-nav__item--active' : 'keska-rail-nav__item--inactive',
						)}
						onClick={onSelectProject}
					>
						<span className="keska-rail-nav__item-label">{projectTitle}</span>
					</button>
					<button
						type="button"
						aria-expanded={treeOpen}
						aria-label={`${treeOpen ? 'Collapse' : 'Expand'} project tree`}
						className={cn(
							'keska-rail-nav__item keska-rail-nav__item--inactive shrink-0 rounded-s-none px-2',
							'border-s border-border-subtle',
						)}
						onClick={onToggleTree}
					>
						<Icon
							aria-hidden
							className={cn('keska-rail-nav__group-chevron', treeOpen && 'keska-rail-nav__group-chevron--open')}
							name="ChevronDown"
							size={14}
							strokeWidth={1.5}
						/>
					</button>
				</div>
				<div className="epci-nav-row__actions flex shrink-0 items-center opacity-0 transition-opacity group-hover/nav:opacity-100">
					<NavActionButton
						label={`New session under ${projectTitle}`}
						icon="Plus"
						onClick={onCreateSession}
					/>
				</div>
			</div>
		</div>
	);
}