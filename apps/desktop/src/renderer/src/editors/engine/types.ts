export type Op =
	| { op: 'insertBlock'; after: string | null; block: DocBlock }
	| { op: 'removeBlock'; id: string }
	| { op: 'moveBlock'; id: string; after: string | null }
	| { op: 'setText'; id: string; field?: string; markdown: string; expect?: string }
	| { op: 'setAttr'; id: string; path: string; value: unknown }
	| { op: 'setCell'; id: string; rowId: string; colId: string; value: string | null; expect?: string | null }
	| { op: 'insertRow'; id: string; after: string | null; row: TableRow }
	| { op: 'removeRow'; id: string; rowId: string }
	| { op: 'setColumns'; id: string; columns: TableColumn[] }
	| { op: 'setFact'; key: string; fact: FactValue | null }
	| { op: 'setMeta'; key: string; value: unknown };

export type FactValue = {
	value: string;
	source?: { docId?: string; locator?: string };
};

export type TableColumn = {
	id: string;
	label: string;
	type: 'text' | 'enum' | 'person' | 'task' | 'tag' | 'date' | 'number';
	values?: string[];
};

export type TableRow = {
	id: string;
	cells: Record<string, string | null>;
};

export type HeadingBlock = {
	id: string;
	type: 'heading';
	level: 1 | 2 | 3;
	text: string;
	section?: { required?: boolean };
};

export type MarkdownBlock = {
	id: string;
	type: 'text' | 'note' | 'decision' | 'question' | 'check';
	markdown: string;
	by?: string;
	fromAgent?: boolean;
	state?: string;
	ownerId?: string;
	role?: string;
	hold?: boolean;
	evidence?: { kind?: string; ref?: string | null };
	flag?: string | null;
	task?: string;
};

export type TableBlock = {
	id: string;
	type: 'table';
	columns: TableColumn[];
	rows: TableRow[];
};

export type UnknownBlock = {
	id: string;
	type: 'unknown';
	[key: string]: unknown;
};

export type DocBlock = HeadingBlock | MarkdownBlock | TableBlock | UnknownBlock;

export type OrmenDocument = {
	schema: 'ormen.doc/1';
	id: string;
	typeId: string;
	projectId: string;
	title: string;
	revision: string;
	statusId: string;
	ownerId: string;
	rev: number;
	facts: Record<string, FactValue>;
	frozenRefs: Record<string, { label: string; atRevision?: string }>;
	issued?: { open?: number; reason?: string } | null;
	blocks: DocBlock[];
};

export type Proposal = {
	id: string;
	by: string;
	summary: string;
	ops: Op[];
	done: boolean[];
	incomplete?: boolean;
};

export type CommentThread = {
	id: string;
	blockId: string;
	quote: string;
	res: boolean;
	msgs: { by: string; t: string; at?: string }[];
};

export type DocStore = {
	doc: OrmenDocument;
	undo: { label: string; ops: Op[]; key?: string; at?: number }[];
	redo: { label: string; ops: Op[] }[];
	log: { rev: number; by: string; label: string; ops: Op[]; inverse: Op[] }[];
	proposals: Proposal[];
	comments: CommentThread[];
	onChange?: (store: DocStore, silent: boolean) => void;
};

export type SuggestionEntry =
	| { id: string; kind: 'text'; p: Proposal; i: number; op: Extract<Op, { op: 'setText' }>; h: number }
	| { id: string; kind: 'block'; p: Proposal; i: number; op: Extract<Op, { op: 'insertBlock' }> }
	| { id: string; kind: 'cell'; p: Proposal; i: number; op: Extract<Op, { op: 'setCell' }> }
	| { id: string; kind: 'stale'; p: Proposal; i: number; op: Extract<Op, { op: 'setText' }> };

export type LintFinding = { k: 'bad' | 'warn'; msg: string; go: string | null };