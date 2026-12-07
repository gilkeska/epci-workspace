import type {
	Anchor,
	DocumentSummary,
	EpciTag,
	EpciTask,
	GlobalScreen,
	WorkspaceClient,
} from '@epci/client';
import { CommandPalette } from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PLACE_NAV_ID } from '../workspaceRoute';
import {
	buildPaletteEntries,
	loadRecents,
	orderRecentFirst,
	type PaletteEntry,
	rankEntries,
	recordRecent,
	saveRecents,
} from './commandPaletteModel';

const NEW_SESSION_ACTION: PaletteEntry = {
	id: 'action:new-session',
	kind: 'action',
	sourceId: 'new-session',
	label: 'New session',
	hint: 'Starts a fresh session in the current project',
	icon: 'Zap',
	action: 'run',
};

function useCommandPaletteHotkey(open: boolean, onToggle: (next: boolean) => void): void {
	const openRef = useRef(open);
	openRef.current = open;
	const onToggleRef = useRef(onToggle);
	onToggleRef.current = onToggle;
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
				event.preventDefault();
				onToggleRef.current(!openRef.current);
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);
}

/**
 * Cmd+K palette host: owns open state, returns focus to the opener on close,
 * and dispatches each result. People and tags have no page of their own, so
 * selecting one names the way past via `onNotice` (guide, don't gate).
 */
export function CommandPaletteHost({
	client,
	documents,
	screens,
	onOpenDocument,
	onSelectScreen,
	onNewSession,
	onNotice,
}: {
	client: WorkspaceClient;
	documents: DocumentSummary[];
	screens: GlobalScreen[];
	onOpenDocument: (documentId: string, anchor?: Anchor) => void;
	onSelectScreen: (navId: string) => void;
	onNewSession?: () => void;
	onNotice?: (message: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [recents, setRecents] = useState<string[]>(() => loadRecents());
	const [people, setPeople] = useState<WorkspaceClient['listEpciUsers'] extends () => Promise<infer T> ? T : never>([]);
	const [tags, setTags] = useState<EpciTag[]>([]);
	const [tasks, setTasks] = useState<EpciTask[]>([]);
	const [loadFailed, setLoadFailed] = useState(false);
	const openerRef = useRef<Element | null>(null);
	const openRef = useRef(open);
	openRef.current = open;

	useCommandPaletteHotkey(open, setOpen);

	useEffect(() => {
		if (!open) return;
		openerRef.current = document.activeElement;
		setQuery('');
		setLoadFailed(false);
		let cancelled = false;
		void (async () => {
			const [peopleResult, tagsResult, tasksResult] = await Promise.allSettled([
				client.listEpciUsers(),
				client.listTags?.() ?? Promise.resolve([]),
				client.listMyWork?.() ?? Promise.resolve([]),
			]);
			if (cancelled) return;
			if (peopleResult.status === 'fulfilled') setPeople(peopleResult.value);
			if (tagsResult.status === 'fulfilled') setTags(tagsResult.value);
			if (tasksResult.status === 'fulfilled') setTasks(tasksResult.value);
			if (peopleResult.status === 'rejected' && tagsResult.status === 'rejected' && tasksResult.status === 'rejected') {
				setLoadFailed(true);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [open, client]);

	useEffect(() => {
		if (!open && openerRef.current instanceof HTMLElement) {
			openerRef.current.focus({ preventScroll: true });
		}
	}, [open]);

	const entries = useMemo(
		() =>
			orderRecentFirst(
				[...buildPaletteEntries({ documents, users: people, tags, screens, tasks }, recents), NEW_SESSION_ACTION],
				recents,
			),
		[documents, people, tags, screens, tasks, recents],
	);
	const ranked = useMemo(() => rankEntries(entries, query), [entries, query]);
	const items = useMemo(
		() =>
			ranked.map((entry) => ({
				id: entry.id,
				label: entry.label,
				hint: [entry.kind, entry.hint].filter(Boolean).join(' · ') || undefined,
				icon: entry.icon,
			})),
		[ranked],
	);

	const close = useCallback(() => setOpen(false), []);

	const handleSelect = useCallback(
		(item: { id: string }) => {
			const entry = ranked.find((candidate) => candidate.id === item.id);
			if (!entry) return;
			const remember = () => {
				const next = recordRecent(recents, entry.id);
				setRecents(next);
				saveRecents(next);
			};
			if (entry.action === 'open-document') {
				remember();
				close();
				onOpenDocument(entry.sourceId);
				return;
			}
			if (entry.action === 'open-screen') {
				remember();
				close();
				onSelectScreen(entry.sourceId);
				return;
			}
			if (entry.kind === 'task') {
				close();
				onSelectScreen(PLACE_NAV_ID['my-work']);
				return;
			}
			if (entry.id === NEW_SESSION_ACTION.id) {
				close();
				onNewSession?.();
				return;
			}
			if (entry.action === 'note-person') {
				close();
				onNotice?.(
					`${entry.label} — people don't have a page of their own yet. Their handovers are under My Work, and you can add a note in any session.`,
				);
				return;
			}
			if (entry.action === 'note-tag') {
				close();
				onNotice?.(
					`${entry.label} — tags don't have a page of their own yet. The Library in a project shows tagged records, and you can add a note in any session.`,
				);
				return;
			}
			close();
		},
		[ranked, recents, close, onOpenDocument, onSelectScreen, onNewSession, onNotice],
	);

	return (
		<>
			<CommandPalette
				open={open}
				onOpenChange={(next) => {
					if (!next) close();
					else setOpen(true);
				}}
				filterMode="external"
				items={items}
				query={query}
				onQueryChange={setQuery}
				onSelect={handleSelect}
				placeholder="Search documents, people, tags, screens, actions…"
				emptyMessage={
					loadFailed
						? 'Search is still available for documents and screens — people, tags and tasks could not be loaded'
						: 'No results — try a document title, a person, or a tag code'
				}
				dialogTitle="Search documents, people, tags, screens and actions"
			/>
		</>
	);
}
