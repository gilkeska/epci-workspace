import type { Phase, Thread } from '@epci/client';
import { Icon } from '@keska/ui';
import { PHASE_ICON } from '../sidebarIcons';
import { selectionToNavId } from '../workspaceNavIds';
import { NavDisclosure } from './NavDisclosure';
import { SessionNavRow } from './SessionNavRow';
import { SplitNavRow } from './SplitNavRow';

export function PhaseNavGroup({
	phase,
	sessions,
	open,
	activeNavId,
	onToggle,
	onCreateSession,
	onSelectSession,
	onArchiveSession,
	onRenameSession,
	onSelectOverview,
}: {
	phase: Phase;
	sessions: Thread[];
	open: boolean;
	activeNavId: string;
	onToggle: () => void;
	onCreateSession: () => void;
	onSelectSession: (threadId: string) => void;
	onArchiveSession: (threadId: string) => void;
	onRenameSession: (threadId: string, title: string) => void;
	onSelectOverview: () => void;
}) {
	const overviewId = selectionToNavId({ kind: 'phase', id: phase.id });

	return (
		<div className="keska-rail-nav__group">
			<SplitNavRow
				label={phase.title}
				icon={
					<span className="keska-rail-nav__item-icon">
						<Icon aria-hidden name={PHASE_ICON} size={16} strokeWidth={1.5} className="text-current" />
					</span>
				}
				open={open}
				selected={activeNavId === overviewId}
				onOpenOverview={onSelectOverview}
				onToggle={onToggle}
				onCreateSession={onCreateSession}
			/>
			<NavDisclosure open={open}>
				<div className="keska-rail-nav__sublist">
					{sessions.map((thread) => (
						<SessionNavRow
							key={thread.id}
							nested
							thread={thread}
							selected={activeNavId === selectionToNavId({ kind: 'session', threadId: thread.id })}
							onSelect={() => onSelectSession(thread.id)}
							onArchive={() => onArchiveSession(thread.id)}
							onRename={(title) => onRenameSession(thread.id, title)}
						/>
					))}
				</div>
			</NavDisclosure>
		</div>
	);
}
