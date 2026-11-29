import { SplitNavRow } from './SplitNavRow';

export function ProjectNavRow({
	projectTitle,
	open,
	selected,
	onOpenOverview,
	onToggle,
	onCreateSession,
}: {
	projectTitle: string;
	open: boolean;
	selected: boolean;
	onOpenOverview: () => void;
	onToggle: () => void;
	onCreateSession: () => void;
}) {
	return (
		<SplitNavRow
			className="epci-project-nav"
			label={projectTitle}
			open={open}
			selected={selected}
			onOpenOverview={onOpenOverview}
			onToggle={onToggle}
			onCreateSession={onCreateSession}
		/>
	);
}
