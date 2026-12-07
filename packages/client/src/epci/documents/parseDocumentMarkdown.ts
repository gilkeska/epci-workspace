/**
 * Document / checklist / worksheet markdown grammar (Phase 2a).
 *
 * This is a SEPARATE language from the workflow markdown handled by
 * `parseWorkflowMarkdown` / `printWorkflowMarkdown` (which belong to
 * `WorkflowStudio` and the estimator and MUST NOT be touched). Nothing in
 * this file imports from that parser, and nothing there imports from here.
 *
 * Canonical form (the serialiser always emits exactly this; seeds are
 * written in it, so `serialiseDoc(parseDoc(md)) === md` holds):
 * - Front matter between `---` lines; keys in order type, id, title,
 *   revision, status, owner?, columns? (worksheet only). Values run to end
 *   of line, so they need no quoting.
 * - One blank line after the closing `---`.
 * - Sections as `## Title {#id [flags]}` with flags in order
 *   `required`, `owner=<userId>`, `state=<state>`, `locked`. No blank line
 *   between the heading and its first block; exactly one blank line between
 *   blocks (except between two consecutive checklist items, which stay on
 *   consecutive lines) and before the next heading; no trailing blank line
 *   at end of document.
 * - Blocks: plain-text paragraphs, `:::table` / `:::ref` / `:::fact` /
 *   `:::decision` / `:::open-question` / `:::note` fences, and (checklists
 *   only) `- [ ] {#id ...} text` item lines. Attribute values with spaces or
 *   punctuation are double-quoted.
 * - Tolerance (guide-don't-gate): an unknown `:::fence` parses as a plain
 *   text block carrying the fence type, the raw attribute text and the body
 *   lines verbatim, so `serialiseDoc(parseDoc(md)) === md` still holds and
 *   nothing fails to open because of an unfamiliar block.
 * - Worksheets: front matter with `columns:`, one blank line, then a single
 *   bare markdown table whose first column is `id`.
 */

export class DocParseError extends Error {
	readonly line: number;

	constructor(message: string, line: number) {
		super(`line ${line}: ${message}`);
		this.name = 'DocParseError';
		this.line = line;
	}
}

export type DocKind = 'document' | 'checklist' | 'worksheet';

export type ColumnType = 'text' | 'enum' | 'role' | 'tag' | 'date' | 'number';

export interface ColumnDef {
	id: string;
	label: string;
	type: ColumnType;
	values?: string[];
	promotes?: string;
}

export interface FrontMatter {
	type: string;
	id: string;
	title: string;
	revision: string;
	status: string;
	owner?: string;
	columns?: ColumnDef[];
}

export interface SectionFlags {
	required?: boolean;
	owner?: string;
	state?: string;
	locked?: boolean;
}

/**
 * An unknown fence preserved as text: `kind` stays `text` so every consumer
 * keeps treating it as an editable paragraph, while `fenceType` / `attrText`
 * carry the quiet marker the serialiser needs to reproduce the fence exactly.
 */
export interface TextBlock {
	kind: 'text';
	lines: string[];
	unknownFence?: {
		fenceType: string;
		attrText: string;
	};
}

export interface TableBlock {
	kind: 'table';
	id: string;
	header: string[];
	rows: string[][];
}

export type RefTargetType = 'tag' | 'task' | 'deliverable';

export interface RefBlock {
	kind: 'ref';
	targetType: RefTargetType;
	target: string;
	snap?: string;
}

export interface FactBlock {
	kind: 'fact';
	key: string;
	value: string;
	source?: string;
}

export interface DecisionBlock {
	kind: 'decision';
	id: string;
	state: 'open' | 'decided';
	owner?: string;
	text: string;
}

export interface OpenQuestionBlock {
	kind: 'open-question';
	id: string;
	owner?: string;
	text: string;
}

/** A freeform note: `by` is the author id, `fromAgent` flags agent authorship. */
export interface NoteBlock {
	kind: 'note';
	by?: string;
	fromAgent?: boolean;
	text: string;
}

export type ChecklistItemState = 'open' | 'done' | 'na';

export type EvidenceType = 'photo' | 'document' | 'signature';

export interface ChecklistItemBlock {
	kind: 'item';
	id: string;
	state: ChecklistItemState;
	role?: string;
	hold?: boolean;
	evidence?: EvidenceType;
	noEvidence?: boolean;
	task?: string;
	text: string;
}

export type DocBlock =
	| TextBlock
	| TableBlock
	| RefBlock
	| FactBlock
	| DecisionBlock
	| OpenQuestionBlock
	| NoteBlock
	| ChecklistItemBlock;

export interface DocSection {
	id: string;
	title: string;
	flags: SectionFlags;
	blocks: DocBlock[];
}

export interface WorksheetRow {
	id: string;
	cells: Record<string, string>;
}

export interface WorksheetTable {
	header: string[];
	rows: WorksheetRow[];
}

export interface ParsedDoc {
	frontMatter: FrontMatter;
	kind: DocKind;
	sections: DocSection[];
	worksheet?: WorksheetTable;
}

const FENCE_TYPES = new Set(['table', 'ref', 'fact', 'decision', 'open-question', 'note']);

const FRONT_MATTER_KEYS = new Set(['type', 'id', 'title', 'revision', 'status', 'owner', 'columns']);

const REQUIRED_FRONT_MATTER_KEYS = ['type', 'id', 'title', 'revision', 'status'] as const;

const COLUMN_TYPES: ColumnType[] = ['text', 'enum', 'role', 'tag', 'date', 'number'];

const REF_TARGETS: RefTargetType[] = ['tag', 'task', 'deliverable'];

interface Attr {
	key: string;
	value: string | true;
}

/** Split `key=value key="quoted value" flag` into attributes (1-based line for errors). */
function parseAttrs(text: string, line: number): Attr[] {
	const attrs: Attr[] = [];
	let i = 0;
	const fail = (message: string): never => {
		throw new DocParseError(message, line);
	};
	while (i < text.length) {
		while (i < text.length && /\s/.test(text[i]!)) i++;
		if (i >= text.length) break;
		const keyStart = i;
		while (i < text.length && /[A-Za-z0-9_-]/.test(text[i]!)) i++;
		if (i === keyStart) fail(`bad attribute near "${text.slice(i, i + 12)}"`);
		const key = text.slice(keyStart, i);
		if (i >= text.length || text[i] !== '=') {
			attrs.push({ key, value: true });
			continue;
		}
		i++;
		if (i < text.length && text[i] === '"') {
			i++;
			let value = '';
			let closed = false;
			while (i < text.length) {
				const ch = text[i]!;
				if (ch === '\\' && i + 1 < text.length && (text[i + 1] === '"' || text[i + 1] === '\\')) {
					value += text[i + 1];
					i += 2;
					continue;
				}
				if (ch === '"') {
					closed = true;
					i++;
					break;
				}
				value += ch;
				i++;
			}
			if (!closed) fail(`unterminated quoted value for "${key}"`);
			attrs.push({ key, value });
		} else {
			const valueStart = i;
			while (i < text.length && !/\s/.test(text[i]!)) i++;
			attrs.push({ key, value: text.slice(valueStart, i) });
		}
	}
	return attrs;
}

function attrMap(attrs: Attr[], line: number): Map<string, string | true> {
	const map = new Map<string, string | true>();
	for (const attr of attrs) {
		if (map.has(attr.key)) throw new DocParseError(`duplicate attribute "${attr.key}"`, line);
		map.set(attr.key, attr.value);
	}
	return map;
}

function requiredString(map: Map<string, string | true>, key: string, what: string, line: number): string {
	const value = map.get(key);
	if (typeof value !== 'string' || value.length === 0) {
		throw new DocParseError(`${what} needs ${key}=<value>`, line);
	}
	return value;
}

function optionalString(map: Map<string, string | true>, key: string, line: number): string | undefined {
	const value = map.get(key);
	if (value === undefined) return undefined;
	if (typeof value !== 'string' || value.length === 0) {
		throw new DocParseError(`"${key}" needs a value`, line);
	}
	return value;
}

function isFenceClose(lineText: string): boolean {
	return /^:::\s*$/.test(lineText);
}

function splitTableRow(lineText: string): string[] | null {
	const trimmed = lineText.trim();
	if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
	return trimmed
		.slice(1, -1)
		.split('|')
		.map((cell) => cell.trim());
}

function isSeparatorRow(cells: string[]): boolean {
	return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseColumnDef(text: string, line: number): ColumnDef {
	const fail = (message: string): never => {
		throw new DocParseError(`bad column "{ ${text} }": ${message}`, line);
	};
	const parts = splitTopLevel(text, ',');
	const entries = new Map<string, string>();
	for (const part of parts) {
		const colon = part.indexOf(':');
		if (colon < 0) fail(`expected "key: value" in "${part.trim()}"`);
		entries.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim());
	}
	const id = entries.get('id') ?? '';
	const label = entries.get('label') ?? '';
	const typeText = entries.get('type') ?? '';
	if (!id || !label) fail('columns need id and label');
	if (!COLUMN_TYPES.includes(typeText as ColumnType)) fail(`unknown column type "${typeText}"`);
	const valuesText = entries.get('values');
	let values: string[] | undefined;
	if (valuesText !== undefined) {
		const list = valuesText.trim();
		if (!list.startsWith('[') || !list.endsWith(']')) fail(`values must be [a, b], got "${valuesText}"`);
		values = splitTopLevel(list.slice(1, -1), ',')
			.map((item) => unquote(item.trim(), line))
			.filter((item) => item.length > 0);
	}
	const column: ColumnDef = { id, label, type: typeText as ColumnType };
	if (values !== undefined) column.values = values;
	const promotes = entries.get('promotes');
	if (promotes !== undefined) column.promotes = unquote(promotes, line);
	for (const key of entries.keys()) {
		if (!['id', 'label', 'type', 'values', 'promotes'].includes(key)) fail(`unknown column key "${key}"`);
	}
	return column;
}

/** Split on a delimiter, ignoring delimiters inside [...] and "..." . */
function splitTopLevel(text: string, delimiter: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let quoted: string | null = null;
	let current = '';
	for (let i = 0; i < text.length; i++) {
		const ch = text[i]!;
		if (quoted !== null) {
			current += ch;
			if (ch === '\\' && i + 1 < text.length) {
				current += text[i + 1];
				i++;
			} else if (ch === quoted) {
				quoted = null;
			}
			continue;
		}
		if (ch === '"' || ch === "'") {
			quoted = ch;
			current += ch;
		} else if (ch === '[') {
			depth++;
			current += ch;
		} else if (ch === ']') {
			depth = Math.max(0, depth - 1);
			current += ch;
		} else if (ch === delimiter && depth === 0) {
			parts.push(current);
			current = '';
		} else {
			current += ch;
		}
	}
	parts.push(current);
	return parts;
}

function unquote(text: string, line: number): string {
	const trimmed = text.trim();
	if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
		return parseAttrs(`k=${trimmed}`, line)[0]!.value as string;
	}
	return trimmed;
}

const SECTION_HEADING = /^## (.+?) \{#([^}]*)\}\s*$/;
const CHECKLIST_ITEM = /^- \[( |x|-)\] \{#([^}]*)\} ?(.*)$/;
const FENCE_OPEN = /^:::([A-Za-z-]+)\s*(.*)$/;

interface LineCursor {
	lines: string[];
	index: number;
}

function parseFrontMatter(cursor: LineCursor): FrontMatter {
	if (cursor.lines[0] !== '---') throw new DocParseError('document must start with a --- front matter block', 1);
	let close = -1;
	for (let i = 1; i < cursor.lines.length; i++) {
		if (cursor.lines[i] === '---') {
			close = i;
			break;
		}
	}
	if (close < 0) throw new DocParseError('front matter is missing its closing ---', cursor.lines.length);
	const values = new Map<string, string>();
	const columns: ColumnDef[] = [];
	let inColumns = false;
	for (let i = 1; i < close; i++) {
		const lineText = cursor.lines[i]!;
		const line = i + 1;
		const columnMatch = /^(\s*)- \{(.*)\}\s*$/.exec(lineText);
		if (columnMatch !== null) {
			if (!inColumns) throw new DocParseError('column entry outside a columns: list', line);
			columns.push(parseColumnDef(columnMatch[2]!, line));
			continue;
		}
		const entry = /^([A-Za-z0-9_-]+):(.*)$/.exec(lineText);
		if (entry === null) throw new DocParseError(`bad front matter line "${lineText.trim()}"`, line);
		const key = entry[1]!;
		const value = entry[2]!.trim();
		if (!FRONT_MATTER_KEYS.has(key)) throw new DocParseError(`unknown front matter key "${key}"`, line);
		if (values.has(key)) throw new DocParseError(`duplicate front matter key "${key}"`, line);
		if (key === 'columns') {
			if (value !== '') throw new DocParseError('columns: takes a list on the following lines, not a value', line);
			inColumns = true;
			values.set(key, '');
			continue;
		}
		inColumns = false;
		values.set(key, value);
	}
	for (const key of REQUIRED_FRONT_MATTER_KEYS) {
		if (!values.has(key) || values.get(key)!.length === 0) {
			throw new DocParseError(`front matter is missing "${key}"`, close + 1);
		}
	}
	const doc: FrontMatter = {
		type: values.get('type')!,
		id: values.get('id')!,
		title: values.get('title')!,
		revision: values.get('revision')!,
		status: values.get('status')!,
	};
	const owner = values.get('owner');
	if (owner !== undefined && owner.length > 0) doc.owner = owner;
	if (values.has('columns')) {
		if (columns.length === 0) throw new DocParseError('columns: needs at least one column', close + 1);
		doc.columns = columns;
	}
	cursor.index = close + 1;
	return doc;
}

const FLAG_KEYS = new Set(['required', 'owner', 'state', 'locked']);

function parseSectionHeading(lineText: string, line: number): { id: string; title: string; flags: SectionFlags } {
	const match = SECTION_HEADING.exec(lineText);
	if (match === null) {
		throw new DocParseError('sections look like "## Title {#id [flags]}"', line);
	}
	const attrs = parseAttrs(match[2]!, line);
	const idAttr = attrs[0];
	if (idAttr === undefined || idAttr.value !== true || FLAG_KEYS.has(idAttr.key)) {
		throw new DocParseError('section needs an id first, e.g. "## Title {#purpose required}"', line);
	}
	const id = idAttr.key;
	const map = attrMap(attrs.slice(1), line);
	for (const key of map.keys()) {
		if (!FLAG_KEYS.has(key)) {
			throw new DocParseError(`unknown section flag "${key}"`, line);
		}
	}
	const flags: SectionFlags = {};
	if (map.get('required') === true) {
		flags.required = true;
	} else if (map.has('required')) {
		throw new DocParseError('"required" takes no value', line);
	}
	const owner = optionalString(map, 'owner', line);
	if (owner !== undefined) flags.owner = owner;
	const state = optionalString(map, 'state', line);
	if (state !== undefined) flags.state = state;
	if (map.get('locked') === true) {
		flags.locked = true;
	} else if (map.has('locked')) {
		throw new DocParseError('"locked" takes no value', line);
	}
	return { id, title: match[1]!.trim(), flags };
}

const ITEM_FLAG_KEYS = new Set(['role', 'hold', 'evidence', 'noevidence', 'task']);

function parseChecklistItem(lineText: string, line: number): ChecklistItemBlock {
	const match = CHECKLIST_ITEM.exec(lineText);
	if (match === null) throw new DocParseError('checklist items look like "- [ ] {#id ...} text"', line);
	const stateChar = match[1]!;
	const state: ChecklistItemState = stateChar === 'x' ? 'done' : stateChar === '-' ? 'na' : 'open';
	const attrs = parseAttrs(match[2]!, line);
	const idAttr = attrs[0];
	if (idAttr === undefined || idAttr.value !== true || ITEM_FLAG_KEYS.has(idAttr.key)) {
		throw new DocParseError('checklist item needs an id first, e.g. "- [ ] {#c1 role=process} text"', line);
	}
	const id = idAttr.key;
	const map = attrMap(attrs.slice(1), line);
	for (const key of map.keys()) {
		if (!ITEM_FLAG_KEYS.has(key)) {
			throw new DocParseError(`unknown checklist attribute "${key}"`, line);
		}
	}
	const item: ChecklistItemBlock = { kind: 'item', id, state, text: match[3]!.trim() };
	const role = optionalString(map, 'role', line);
	if (role !== undefined) item.role = role;
	if (map.get('hold') === true) {
		item.hold = true;
	} else if (map.has('hold')) {
		throw new DocParseError('"hold" takes no value', line);
	}
	const evidence = optionalString(map, 'evidence', line);
	if (evidence !== undefined) {
		if (evidence !== 'photo' && evidence !== 'document' && evidence !== 'signature') {
			throw new DocParseError(`evidence must be photo, document or signature, got "${evidence}"`, line);
		}
		item.evidence = evidence;
	}
	if (map.get('noevidence') === true) {
		item.noEvidence = true;
	} else if (map.has('noevidence')) {
		throw new DocParseError('"noevidence" takes no value', line);
	}
	const task = optionalString(map, 'task', line);
	if (task !== undefined) item.task = task;
	return item;
}

function parseFenceBlock(fenceType: string, attrText: string, cursor: LineCursor, openLine: number): DocBlock {
	const body: string[] = [];
	let i = cursor.index;
	for (; i < cursor.lines.length; i++) {
		if (isFenceClose(cursor.lines[i]!)) break;
		body.push(cursor.lines[i]!);
	}
	if (i >= cursor.lines.length) throw new DocParseError(`":::${fenceType}" block is missing its closing :::`, openLine);
	cursor.index = i + 1;
	if (!FENCE_TYPES.has(fenceType)) {
		// Guide-don't-gate: keep the fence as editable text carrying the raw
		// body and a quiet marker, so it round-trips exactly instead of failing.
		return { kind: 'text', lines: [...body], unknownFence: { fenceType, attrText: attrText.trimEnd() } };
	}
	const map = attrMap(parseAttrs(attrText, openLine), openLine);
	const text = body.join('\n').trim();

	if (fenceType === 'table') {
		for (const key of map.keys()) {
			if (key !== 'id') throw new DocParseError(`unknown table attribute "${key}"`, openLine);
		}
		const id = requiredString(map, 'id', 'table block', openLine);
		if (body.length < 2) throw new DocParseError('table block needs a header row and a separator row', openLine);
		const header = splitTableRow(body[0]!);
		const separator = splitTableRow(body[1]!);
		if (header === null) throw new DocParseError('table header must be a |...| row', openLine + 1);
		if (separator === null || !isSeparatorRow(separator) || separator.length !== header.length) {
			throw new DocParseError('table needs a |---|---| separator row matching the header', openLine + 2);
		}
		const rows: string[][] = [];
		for (let r = 2; r < body.length; r++) {
			const cells = splitTableRow(body[r]!);
			if (cells === null) throw new DocParseError('table rows must be |...| rows', openLine + 1 + r);
			if (cells.length !== header.length) {
				throw new DocParseError(
					`table row has ${cells.length} cells but the header has ${header.length}`,
					openLine + 1 + r,
				);
			}
			rows.push(cells);
		}
		return { kind: 'table', id, header, rows };
	}

	if (fenceType === 'ref') {
		let targetType: RefTargetType | null = null;
		let target = '';
		for (const candidate of REF_TARGETS) {
			const value = optionalString(map, candidate, openLine);
			if (value !== undefined) {
				if (targetType !== null)
					throw new DocParseError('ref block takes exactly one of tag, task, deliverable', openLine);
				targetType = candidate;
				target = value;
			}
		}
		if (targetType === null)
			throw new DocParseError('ref block needs tag=<id>, task=<id> or deliverable=<id>', openLine);
		for (const key of map.keys()) {
			if (key !== targetType && key !== 'snap') throw new DocParseError(`unknown ref attribute "${key}"`, openLine);
		}
		const block: RefBlock = { kind: 'ref', targetType, target };
		const snap = optionalString(map, 'snap', openLine);
		if (snap !== undefined) block.snap = snap;
		if (text.length > 0) throw new DocParseError('ref block takes no body text', openLine + 1);
		return block;
	}

	if (fenceType === 'fact') {
		for (const key of map.keys()) {
			if (!['key', 'value', 'source'].includes(key))
				throw new DocParseError(`unknown fact attribute "${key}"`, openLine);
		}
		const block: FactBlock = {
			kind: 'fact',
			key: requiredString(map, 'key', 'fact block', openLine),
			value: requiredString(map, 'value', 'fact block', openLine),
		};
		const source = optionalString(map, 'source', openLine);
		if (source !== undefined) block.source = source;
		if (text.length > 0) throw new DocParseError('fact block takes no body text', openLine + 1);
		return block;
	}

	if (fenceType === 'decision') {
		for (const key of map.keys()) {
			if (!['id', 'state', 'owner'].includes(key))
				throw new DocParseError(`unknown decision attribute "${key}"`, openLine);
		}
		const state = requiredString(map, 'state', 'decision block', openLine);
		if (state !== 'open' && state !== 'decided') {
			throw new DocParseError(`decision state must be open or decided, got "${state}"`, openLine);
		}
		const block: DecisionBlock = {
			kind: 'decision',
			id: requiredString(map, 'id', 'decision block', openLine),
			state,
			text,
		};
		const owner = optionalString(map, 'owner', openLine);
		if (owner !== undefined) block.owner = owner;
		return block;
	}

	if (fenceType === 'note') {
		for (const key of map.keys()) {
			if (!['by', 'fromAgent'].includes(key)) throw new DocParseError(`unknown note attribute "${key}"`, openLine);
		}
		const block: NoteBlock = { kind: 'note', text };
		const by = optionalString(map, 'by', openLine);
		if (by !== undefined) block.by = by;
		const fromAgent = map.get('fromAgent');
		if (fromAgent === true || fromAgent === 'true') {
			block.fromAgent = true;
		} else if (fromAgent !== undefined && fromAgent !== 'false') {
			throw new DocParseError('"fromAgent" takes no value', openLine);
		}
		return block;
	}

	const block: OpenQuestionBlock = { kind: 'open-question', id: '', text };
	for (const key of map.keys()) {
		if (!['id', 'owner'].includes(key)) throw new DocParseError(`unknown open-question attribute "${key}"`, openLine);
	}
	block.id = requiredString(map, 'id', 'open-question block', openLine);
	const owner = optionalString(map, 'owner', openLine);
	if (owner !== undefined) block.owner = owner;
	return block;
}

function flushText(lines: string[], blocks: DocBlock[]): void {
	const trimmed = [...lines];
	while (trimmed.length > 0 && trimmed[trimmed.length - 1]!.trim() === '') trimmed.pop();
	if (trimmed.length > 0) blocks.push({ kind: 'text', lines: trimmed });
}

function parseSections(cursor: LineCursor): DocSection[] {
	const sections: DocSection[] = [];
	const seen = new Set<string>();
	while (cursor.index < cursor.lines.length) {
		const raw = cursor.lines[cursor.index]!;
		const line = cursor.index + 1;
		if (raw.trim() === '') {
			cursor.index++;
			continue;
		}
		if (!raw.startsWith('## ')) {
			throw new DocParseError('expected a section like "## Title {#id}"', line);
		}
		const { id, title, flags } = parseSectionHeading(raw, line);
		if (seen.has(id)) throw new DocParseError(`duplicate section id "${id}"`, line);
		seen.add(id);
		cursor.index++;
		const blocks: DocBlock[] = [];
		let textLines: string[] = [];
		const flush = (): void => {
			flushText(textLines, blocks);
			textLines = [];
		};
		while (cursor.index < cursor.lines.length) {
			const body = cursor.lines[cursor.index]!;
			const bodyLine = cursor.index + 1;
			if (body.startsWith('## ')) break;
			if (body.trim() === '') {
				if (textLines.length > 0) textLines.push('');
				cursor.index++;
				continue;
			}
			if (body.startsWith('#')) throw new DocParseError('only ## section headings are allowed', bodyLine);
			const fence = FENCE_OPEN.exec(body);
			if (fence !== null) {
				flush();
				cursor.index++;
				blocks.push(parseFenceBlock(fence[1]!, fence[2] ?? '', cursor, bodyLine));
				continue;
			}
			if (CHECKLIST_ITEM.test(body)) {
				flush();
				blocks.push(parseChecklistItem(body, bodyLine));
				cursor.index++;
				continue;
			}
			if (/^- \[/.test(body)) {
				throw new DocParseError('checklist items look like "- [ ] {#id ...} text"', bodyLine);
			}
			if (splitTableRow(body) !== null) {
				throw new DocParseError('bare tables are worksheet-only; documents use a :::table block', bodyLine);
			}
			textLines.push(body);
			cursor.index++;
		}
		flush();
		sections.push({ id, title, flags, blocks });
	}
	return sections;
}

function parseWorksheetTable(cursor: LineCursor, columns: ColumnDef[]): WorksheetTable {
	const tableLines: { text: string; line: number }[] = [];
	while (cursor.index < cursor.lines.length) {
		const raw = cursor.lines[cursor.index]!;
		if (raw.trim() === '') {
			cursor.index++;
			continue;
		}
		if (splitTableRow(raw) === null) {
			throw new DocParseError('worksheet body must be a single |...| table', cursor.index + 1);
		}
		tableLines.push({ text: raw, line: cursor.index + 1 });
		cursor.index++;
	}
	if (tableLines.length < 2)
		throw new DocParseError('worksheet needs a header row and a separator row', cursor.index + 1);
	const header = splitTableRow(tableLines[0]!.text);
	const separator = splitTableRow(tableLines[1]!.text);
	if (header === null || header[0] !== 'id') {
		throw new DocParseError('worksheet table must start with an | id | column', tableLines[0]!.line);
	}
	if (separator === null || !isSeparatorRow(separator) || separator.length !== header.length) {
		throw new DocParseError('worksheet needs a |---|---| separator row matching the header', tableLines[1]!.line);
	}
	const columnIds = columns.map((column) => column.id);
	const extra = header.slice(1).filter((name) => !columnIds.includes(name));
	if (extra.length > 0 || header.length - 1 !== columnIds.length) {
		throw new DocParseError('worksheet table columns must match the front matter columns', tableLines[0]!.line);
	}
	const rows: WorksheetRow[] = [];
	const seen = new Set<string>();
	for (let r = 2; r < tableLines.length; r++) {
		const cells = splitTableRow(tableLines[r]!.text)!;
		if (cells.length !== header.length) {
			throw new DocParseError(
				`worksheet row has ${cells.length} cells but the header has ${header.length}`,
				tableLines[r]!.line,
			);
		}
		const id = cells[0]!;
		if (id.length === 0)
			throw new DocParseError('worksheet rows need a stable id in the first column', tableLines[r]!.line);
		if (seen.has(id)) throw new DocParseError(`duplicate worksheet row id "${id}"`, tableLines[r]!.line);
		seen.add(id);
		const record: Record<string, string> = {};
		for (let c = 0; c < header.length; c++) record[header[c]!] = cells[c]!;
		rows.push({ id, cells: record });
	}
	return { header, rows };
}

/** Parse a document, checklist or worksheet from its strict markdown form. */
export function parseDoc(markdown: string): ParsedDoc {
	const cursor: LineCursor = { lines: markdown.split('\n'), index: 0 };
	const frontMatter = parseFrontMatter(cursor);
	const isWorksheet = frontMatter.columns !== undefined;
	if (isWorksheet) {
		const worksheet = parseWorksheetTable(cursor, frontMatter.columns!);
		return { frontMatter, kind: 'worksheet', sections: [], worksheet };
	}
	const sections = parseSections(cursor);
	const kind: DocKind = sections.some((section) => section.blocks.some((block) => block.kind === 'item'))
		? 'checklist'
		: 'document';
	return { frontMatter, kind, sections };
}

function quoteAttr(value: string): string {
	if (/^[A-Za-z0-9_@./#:+-]+$/.test(value)) return value;
	return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function serialiseColumn(column: ColumnDef): string {
	let inner = `id: ${column.id}, label: ${column.label}, type: ${column.type}`;
	if (column.values !== undefined) inner += `, values: [${column.values.join(', ')}]`;
	if (column.promotes !== undefined) inner += `, promotes: ${column.promotes}`;
	return `  - { ${inner} }`;
}

function serialiseFrontMatter(doc: FrontMatter): string[] {
	const lines = [
		'---',
		`type: ${doc.type}`,
		`id: ${doc.id}`,
		`title: ${doc.title}`,
		`revision: ${doc.revision}`,
		`status: ${doc.status}`,
	];
	if (doc.owner !== undefined) lines.push(`owner: ${doc.owner}`);
	if (doc.columns !== undefined) {
		lines.push('columns:');
		for (const column of doc.columns) lines.push(serialiseColumn(column));
	}
	lines.push('---');
	return lines;
}

/** Visible section title — never empty, so serialised headings stay parseable. */
export function sectionDisplayTitle(title: string, sectionId: string): string {
	const trimmed = title.trim();
	if (trimmed) return trimmed;
	if (!sectionId) return 'Section';
	return sectionId.charAt(0).toUpperCase() + sectionId.slice(1).replace(/-/g, ' ');
}

/**
 * Fix headings accidentally emptied in the editor (`##  {#purpose required}`).
 * The grammar requires a non-empty title before `{#id ...}`.
 */
export function repairSectionHeadingMarkdown(markdown: string): string {
	return markdown.replace(/^##\s+\{#(\w+)([^}]*)\}\s*$/gm, (_line, id: string, rest: string) => {
		return `## ${sectionDisplayTitle('', id)} {#${id}${rest}}`;
	});
}

function serialiseSectionHeading(section: DocSection): string {
	let flags = `#${section.id}`;
	if (section.flags.required === true) flags += ' required';
	if (section.flags.owner !== undefined) flags += ` owner=${quoteAttr(section.flags.owner)}`;
	if (section.flags.state !== undefined) flags += ` state=${quoteAttr(section.flags.state)}`;
	if (section.flags.locked === true) flags += ' locked';
	return `## ${sectionDisplayTitle(section.title, section.id)} {${flags}}`;
}

function serialiseBlock(block: DocBlock): string[] {
	switch (block.kind) {
		case 'text': {
			if (block.unknownFence !== undefined) {
				const { fenceType, attrText } = block.unknownFence;
				return [`:::${fenceType}${attrText.length > 0 ? ` ${attrText}` : ''}`, ...block.lines, ':::'];
			}
			return [...block.lines];
		}
		case 'table': {
			const lines = [
				`:::table id=${quoteAttr(block.id)}`,
				`| ${block.header.join(' | ')} |`,
				`|${block.header.map(() => '---').join('|')}|`,
			];
			for (const row of block.rows) lines.push(`| ${row.join(' | ')} |`);
			lines.push(':::');
			return lines;
		}
		case 'ref': {
			const lines = [
				`:::ref ${block.targetType}=${quoteAttr(block.target)}${block.snap !== undefined ? ` snap=${quoteAttr(block.snap)}` : ''}`,
				':::',
			];
			return lines;
		}
		case 'fact': {
			const lines = [
				`:::fact key=${quoteAttr(block.key)} value=${quoteAttr(block.value)}${block.source !== undefined ? ` source=${quoteAttr(block.source)}` : ''}`,
				':::',
			];
			return lines;
		}
		case 'decision': {
			const lines = [
				`:::decision id=${quoteAttr(block.id)} state=${block.state}${block.owner !== undefined ? ` owner=${quoteAttr(block.owner)}` : ''}`,
				...block.text.split('\n'),
				':::',
			];
			return lines;
		}
		case 'open-question': {
			const lines = [
				`:::open-question id=${quoteAttr(block.id)}${block.owner !== undefined ? ` owner=${quoteAttr(block.owner)}` : ''}`,
				...block.text.split('\n'),
				':::',
			];
			return lines;
		}
		case 'note': {
			const lines = [
				`:::note${block.by !== undefined ? ` by=${quoteAttr(block.by)}` : ''}${block.fromAgent === true ? ' fromAgent' : ''}`,
				...block.text.split('\n'),
				':::',
			];
			return lines;
		}
		case 'item': {
			const mark = block.state === 'done' ? 'x' : block.state === 'na' ? '-' : ' ';
			let attrs = `#${block.id}`;
			if (block.role !== undefined) attrs += ` role=${quoteAttr(block.role)}`;
			if (block.hold === true) attrs += ' hold';
			if (block.evidence !== undefined) attrs += ` evidence=${block.evidence}`;
			if (block.noEvidence === true) attrs += ' noevidence';
			if (block.task !== undefined) attrs += ` task=${quoteAttr(block.task)}`;
			return [`- [${mark}] {${attrs}}${block.text.length > 0 ? ` ${block.text}` : ''}`];
		}
	}
}

/** Serialise a parsed document back to its canonical markdown form. */
export function serialiseDoc(doc: ParsedDoc): string {
	const lines = serialiseFrontMatter(doc.frontMatter);
	if (doc.kind === 'worksheet') {
		if (doc.worksheet === undefined) throw new Error('worksheet documents need a worksheet table');
		lines.push('');
		lines.push(`| ${doc.worksheet.header.join(' | ')} |`);
		lines.push(`|${doc.worksheet.header.map(() => '---').join('|')}|`);
		for (const row of doc.worksheet.rows) {
			lines.push(`| ${doc.worksheet.header.map((name) => row.cells[name] ?? '').join(' | ')} |`);
		}
		return lines.join('\n');
	}
	for (const section of doc.sections) {
		lines.push('');
		lines.push(serialiseSectionHeading(section));
		let previous: DocBlock['kind'] | null = null;
		for (const block of section.blocks) {
			// Consecutive checklist items stay on consecutive lines; every
			// other boundary gets exactly one blank line.
			if (previous !== null && !(previous === 'item' && block.kind === 'item')) lines.push('');
			previous = block.kind;
			lines.push(...serialiseBlock(block));
		}
	}
	return lines.join('\n');
}
