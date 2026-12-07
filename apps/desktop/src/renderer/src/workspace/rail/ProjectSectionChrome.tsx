import type { Project } from '@epci/client';
import {
	type AutocompleteOption,
	Button,
	Icon,
	KAutocomplete,
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@keska/ui';
import { useCallback, useMemo, useState } from 'react';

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
	const [open, setOpen] = useState(false);

	const selected = useMemo((): AutocompleteOption | null => {
		const project = projects.find((item) => item.id === projectId);
		return project ? { label: project.title, value: project.id } : null;
	}, [projectId, projects]);

	const fetchSuggestions = useCallback(
		async (query: string) => {
			const needle = query.trim().toLowerCase();
			const filtered =
				needle.length === 0 ? projects : projects.filter((project) => project.title.toLowerCase().includes(needle));
			return filtered.slice(0, RESULT_CAP).map((project) => ({
				label: project.title,
				value: project.id,
			}));
		},
		[projects],
	);

	return (
		<div className="epci-project-section-chrome keska-rail-nav__section-header">
			<span className="keska-rail-nav__section-header-label">Project</span>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger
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
				<PopoverContent align="end" className="w-72 overflow-hidden p-0" side="bottom" surface="glass">
					<KAutocomplete
						embedded
						clearable={false}
						emptyMessage="No projects match"
						fetchSuggestions={fetchSuggestions}
						searchPlaceholder="Search…"
						size="small"
						value={selected}
						onChange={(next) => {
							if (!next || Array.isArray(next)) return;
							const id = next.value;
							if (typeof id === 'string') {
								onProjectChange(id);
								setOpen(false);
							}
						}}
					/>
				</PopoverContent>
			</Popover>
		</div>
	);
}