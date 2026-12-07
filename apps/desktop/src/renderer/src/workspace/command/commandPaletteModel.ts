import type { Anchor, DocumentSummary, EpciTag, EpciTask, GlobalScreen, Handover, User } from '@epci/client';

export type PaletteKind = 'document' | 'person' | 'tag' | 'screen' | 'task' | 'action';

export type PaletteEntry = {
	/** Stable id: `${kind}:${id}`. */
	id: string;
	kind: PaletteKind;
	/** Source id for documents, people, tags, screens, tasks, actions. */
	sourceId: string;
	label: string;
	hint?: string;
	icon?: string;
	/** Where the label should end up when opened. */
	action?: 'open-document' | 'open-screen' | 'open-task' | 'run' | 'note-person' | 'note-tag';
};

export type PaletteSources = {
	documents: DocumentSummary[];
	users: User[];
	tags: EpciTag[];
	screens: GlobalScreen[];
	tasks?: EpciTask[];
};

/** Recents most-recent-first; helpers never mutate inputs. */
export function recordRecent(recents: readonly string[], id: string, cap = 10): string[] {
	return [id, ...recents.filter((entry) => entry !== id)].slice(0, cap);
}

export function loadRecents(storageKey = 'epci:palette-recents'): string[] {
	try {
		const raw = window.sessionStorage.getItem(storageKey);
		if (!raw) return [];
		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
	} catch {
		return [];
	}
}

export function saveRecents(recents: readonly string[], storageKey = 'epci:palette-recents'): void {
	try {
		window.sessionStorage.setItem(storageKey, JSON.stringify(recents));
	} catch {
		// Storage is a nicety; the palette still works for this session.
	}
}

/** Recent-first ordering; anything not in recents keeps relative order. */
export function orderRecentFirst<T extends { id: string }>(entries: readonly T[], recents: readonly string[]): T[] {
	if (recents.length === 0) return [...entries];
	const rank = new Map(recents.map((id, index) => [id, index]));
	const recent = entries.filter((entry) => rank.has(entry.id));
	const rest = entries.filter((entry) => !rank.has(entry.id));
	recent.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
	return [...recent, ...rest];
}

/**
 * Instant type-ahead ranking: prefix matches first, then substring matches on
 * label/hint/id. Empty query keeps recent-first order.
 */
export function rankEntries(entries: readonly PaletteEntry[], query: string): PaletteEntry[] {
	const needle = query.trim().toLowerCase();
	if (!needle) return [...entries];
	const scored = entries.map((entry) => {
		const label = entry.label.toLowerCase();
		const hint = (entry.hint ?? '').toLowerCase();
		let score = -1;
		if (label.startsWith(needle)) score = 0;
		else if (hint.startsWith(needle)) score = 1;
		else if (label.includes(needle)) score = 2;
		else if (hint.includes(needle)) score = 3;
		else if (entry.id.toLowerCase().includes(needle)) score = 4;
		return { entry, score };
	});
	return scored
		.filter(({ score }) => score >= 0)
		.sort((a, b) => a.score - b.score)
		.map(({ entry }) => entry);
}

const KIND_ICON: Record<PaletteKind, string> = {
	document: 'FileText',
	person: 'User',
	tag: 'Tag',
	screen: 'LayoutGrid',
	task: 'CheckSquare',
	action: 'Zap',
};

export function buildPaletteEntries(sources: PaletteSources, recents: readonly string[]): PaletteEntry[] {
	const entries: PaletteEntry[] = [
		...sources.documents.map<PaletteEntry>((doc) => ({
			id: `document:${doc.id}`,
			kind: 'document',
			sourceId: doc.id,
			label: doc.title,
			hint: doc.id,
			icon: KIND_ICON.document,
			action: 'open-document',
		})),
		...sources.users.map<PaletteEntry>((user) => ({
			id: `person:${user.id}`,
			kind: 'person',
			sourceId: user.id,
			label: user.name,
			hint: 'Person',
			icon: KIND_ICON.person,
			action: 'note-person',
		})),
		...sources.tags.map<PaletteEntry>((tag) => ({
			id: `tag:${tag.id}`,
			kind: 'tag',
			sourceId: tag.id,
			label: tag.code,
			hint: tag.kind,
			icon: KIND_ICON.tag,
			action: 'note-tag',
		})),
		...sources.screens.map<PaletteEntry>((screen) => ({
			id: `screen:${screen.id}`,
			kind: 'screen',
			sourceId: screen.id,
			label: screen.title,
			hint: 'Screen',
			icon: KIND_ICON.screen,
			action: 'open-screen',
		})),
		...(sources.tasks ?? []).map<PaletteEntry>((task) => ({
			id: `task:${task.id}`,
			kind: 'task',
			sourceId: task.id,
			label: task.title,
			hint: task.status,
			icon: KIND_ICON.task,
			action: 'open-task',
		})),
	];
	return orderRecentFirst(entries, recents);
}

/** Handover hand-off: earliest due first; handovers without a due date last. */
export function sortHandoversByDue(handovers: readonly Handover[]): Handover[] {
	const stamp = (handover: Handover) => (handover.dueAt ? Date.parse(handover.dueAt) : Number.NaN);
	return [...handovers].sort((a, b) => {
		const dueA = stamp(a);
		const dueB = stamp(b);
		const aMissing = Number.isNaN(dueA);
		const bMissing = Number.isNaN(dueB);
		if (aMissing && bMissing) return a.createdAt.localeCompare(b.createdAt);
		if (aMissing) return 1;
		if (bMissing) return -1;
		if (dueA !== dueB) return dueA - dueB;
		return a.createdAt.localeCompare(b.createdAt);
	});
}

/** The block a handover points at: first scoped section, else first row. */
export function handoverAnchor(handover: Handover): Anchor | undefined {
	const sectionId = handover.sectionIds?.[0];
	if (sectionId) return { blockId: sectionId };
	const rowId = handover.rowIds?.[0];
	if (rowId) return { blockId: rowId };
	return undefined;
}

export type HandoverRow = {
	handover: Handover;
	documentTitle: string;
	/** Short note preview for the row. */
	preview: string;
	anchor?: Anchor;
};

const PREVIEW_LIMIT = 140;

export function buildHandoverRows(
	handovers: readonly Handover[],
	documents: readonly DocumentSummary[],
): HandoverRow[] {
	const titles = new Map(documents.map((doc) => [doc.id, doc.title]));
	return sortHandoversByDue(handovers).map((handover) => {
		const note = handover.note.trim();
		return {
			handover,
			documentTitle: titles.get(handover.documentId) ?? handover.documentId,
			preview: note.length > PREVIEW_LIMIT ? `${note.slice(0, PREVIEW_LIMIT - 1)}…` : note,
			anchor: handoverAnchor(handover),
		};
	});
}
