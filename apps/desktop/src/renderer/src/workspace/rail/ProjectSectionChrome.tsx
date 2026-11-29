import type { Project } from '@epci/client';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Icon, cn } from '@keska/ui';

export function ProjectSectionChrome({
	projects,
	projectId,
	onProjectChange,
}: {
	projects: Project[];
	projectId: string;
	onProjectChange: (projectId: string) => void;
}) {
	return (
		<div className="keska-rail-nav__section-header">
			<span className="keska-rail-nav__section-header-label">Project</span>
			<DropdownMenu>
				<DropdownMenuTrigger
					nativeButton
					render={
						<Button
							type="button"
							variant="ghost"
							size="square-sm"
							className="ms-auto shrink-0 text-text-secondary opacity-70 hover:opacity-100"
							aria-label="Switch project"
							title="Switch project"
						>
							<Icon name="ArrowLeftRight" size={14} strokeWidth={1.5} />
						</Button>
					}
				/>
				<DropdownMenuContent align="end" className="min-w-[13rem]">
					{projects.map((project) => (
						<DropdownMenuItem
							key={project.id}
							onClick={() => onProjectChange(project.id)}
							onSelect={() => onProjectChange(project.id)}
						>
							<span className={cn(project.id === projectId && 'font-medium')}>{project.title}</span>
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
