import type { Project } from '@epci/client';
import {
	Button,
	Icon,
	PopoverMenu,
	PopoverMenuContent,
	PopoverMenuItem,
	PopoverMenuSearch,
	PopoverMenuTrigger,
} from '@keska/ui';
import { useMemo, useState } from 'react';

const RESULT_CAP = 50;

export function ProjectSectionChrome({
	projects,
	projectId,
	onProjectChange,
}: {
	projects: Project[];
	projectId: string;
	onProjectChange: (projectId: string) => void;
}) {
	const [query, setQuery] = useState('');
	const matches = useMemo(() => {
		const needle = query.trim().toLowerCase();
		const filtered =
			needle.length === 0 ? projects : projects.filter((project) => project.title.toLowerCase().includes(needle));
		return filtered.slice(0, RESULT_CAP);
	}, [projects, query]);
	const hidden = useMemo(() => {
		const needle = query.trim().toLowerCase();
		const count =
			needle.length === 0
				? projects.length
				: projects.filter((project) => project.title.toLowerCase().includes(needle)).length;
		return Math.max(0, count - RESULT_CAP);
	}, [projects, query]);

	return (
		<div className="keska-rail-nav__section-header">
			<span className="keska-rail-nav__section-header-label">Project</span>
			<PopoverMenu>
				<PopoverMenuTrigger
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
				<PopoverMenuContent align="end" className="w-72">
					<PopoverMenuSearch value={query} onChange={setQuery} placeholder="Filter projects" />
					<div className="max-h-64 overflow-y-auto">
						{matches.length === 0 ? <p className="px-3 py-2 text-sm text-text-muted">No projects match</p> : null}
						{matches.map((project) => (
							<PopoverMenuItem
								key={project.id}
								checked={project.id === projectId}
								onClick={() => onProjectChange(project.id)}
							>
								{project.title}
							</PopoverMenuItem>
						))}
						{hidden > 0 ? <p className="px-3 py-2 text-xs text-text-muted">Keep typing to narrow</p> : null}
					</div>
				</PopoverMenuContent>
			</PopoverMenu>
		</div>
	);
}
