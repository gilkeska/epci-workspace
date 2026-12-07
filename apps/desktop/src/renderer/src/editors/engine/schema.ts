import type { DocBlock, OrmenDocument } from './types';

export class OpError extends Error {
	code: 'missing' | 'conflict' | 'invalid' | 'readonly';

	constructor(code: OpError['code'], message: string) {
		super(message);
		this.name = 'OpError';
		this.code = code;
	}
}

export const CONFIG = {
	roles: ['process', 'piping', 'instrument', 'electrical', 'hse', 'construction', 'operations'],
	columnTypes: ['text', 'enum', 'person', 'task', 'tag', 'date', 'number'],
	lockedStatuses: ['issued'],
} as const;

const str = (v: unknown): v is string => typeof v === 'string';

const mdField =
	(name: string, extra: ((b: DocBlock) => string | false | null | undefined)[] = []) =>
	(b: DocBlock) => {
		const markdown = 'markdown' in b ? b.markdown : undefined;
		return [
			...(str(markdown) ? [] : [`${name}.markdown must be a string`]),
			...extra.map((f) => f(b)).filter(Boolean),
		] as string[];
	};

function validateTable(b: DocBlock & { type: 'table' }) {
	if (!Array.isArray(b.columns) || !Array.isArray(b.rows)) return ['table needs columns and rows'];
	const errs: string[] = [];
	const colIds = new Set<string>();
	const rowIds = new Set<string>();
	for (const c of b.columns) {
		if (colIds.has(c.id)) errs.push(`duplicate column "${c.id}"`);
		colIds.add(c.id);
		if (!CONFIG.columnTypes.includes(c.type as (typeof CONFIG.columnTypes)[number])) {
			errs.push(`column "${c.id}": unknown type "${c.type}"`);
		}
		if (c.type === 'enum' && !Array.isArray(c.values)) errs.push(`column "${c.id}": enum needs values`);
	}
	for (const r of b.rows) {
		if (rowIds.has(r.id)) errs.push(`duplicate row "${r.id}"`);
		rowIds.add(r.id);
		for (const [k, v] of Object.entries(r.cells ?? {})) {
			const col = b.columns.find((c) => c.id === k);
			if (!col) {
				errs.push(`row ${r.id} has no column "${k}"`);
				continue;
			}
			if (col.type === 'enum' && v != null && v !== '' && col.values && !col.values.includes(v)) {
				errs.push(`row ${r.id}: "${v}" is not one of [${col.values.join(', ')}] in "${k}"`);
			}
		}
	}
	return errs;
}

const REGISTRY: Record<
	string,
	{ validate: (b: DocBlock) => string[] }
> = {
	heading: {
		validate: (b) =>
			[
				!('text' in b && str(b.text)) && 'heading.text must be a string',
				!('level' in b && [1, 2, 3].includes(b.level as number)) && 'heading.level must be 1, 2 or 3',
			].filter(Boolean) as string[],
	},
	text: { validate: mdField('text') },
	table: { validate: (b) => (b.type === 'table' ? validateTable(b) : ['not a table']) },
	decision: {
		validate: mdField('decision', [
			(b) => 'state' in b && !['open', 'decided'].includes(String(b.state)) && 'decision.state must be open or decided',
		]),
	},
	question: {
		validate: mdField('question', [
			(b) => 'state' in b && !['open', 'answered'].includes(String(b.state)) && 'question.state must be open or answered',
		]),
	},
	note: { validate: mdField('note') },
	check: {
		validate: mdField('check', [
			(b) => 'state' in b && !['open', 'done', 'na'].includes(String(b.state)) && 'check.state must be open, done or na',
			(b) =>
				'role' in b &&
				b.role != null &&
				!CONFIG.roles.includes(b.role as (typeof CONFIG.roles)[number]) &&
				`check.role "${String(b.role)}" is not a known role`,
		]),
	},
	unknown: { validate: () => [] },
};

export function validateDoc(doc: OrmenDocument): string[] {
	const errs: string[] = [];
	const ids = new Set<string>();
	for (const b of doc.blocks) {
		if (ids.has(b.id)) errs.push(`duplicate block id "${b.id}"`);
		ids.add(b.id);
		const def = REGISTRY[b.type];
		if (!def) {
			errs.push(`block ${b.id}: unknown type "${b.type}"`);
			continue;
		}
		for (const m of def.validate(b)) errs.push(`block ${b.id}: ${m}`);
	}
	for (const [k, f] of Object.entries(doc.facts)) {
		if (!f || !str(f.value)) errs.push(`fact "${k}" needs a string value`);
	}
	return errs;
}

export type RefTarget = { label: string; info?: string };

const refs = { resolve: (_key: string): RefTarget | null => null };

export function setRefs(resolve: (key: string) => RefTarget | null) {
	refs.resolve = resolve;
}

export function resolveRef(key: string, doc: OrmenDocument): RefTarget | null {
	const frozen = doc.frozenRefs[key];
	if (frozen) return { label: frozen.label };
	return refs.resolve(key);
}

export const mdToPlain = (md: string) =>
	String(md ?? '')
		.replace(/\{\{fact:([^}]+)\}\}/g, '$1')
		.replace(/\{\{ref:[^:}]+:([^}]+)\}\}/g, '$1')
		.replace(/[*`]/g, '');

export function sections(doc: OrmenDocument) {
	const out: { h: DocBlock | null; blocks: DocBlock[] }[] = [];
	let cur: { h: DocBlock | null; blocks: DocBlock[] } = { h: null, blocks: [] };
	out.push(cur);
	for (const b of doc.blocks) {
		if (b.type === 'heading') {
			cur = { h: b, blocks: [] };
			out.push(cur);
		} else cur.blocks.push(b);
	}
	return out.filter((s) => s.h || s.blocks.length);
}

export function lastId(doc: OrmenDocument): string | null {
	const tail = doc.blocks[doc.blocks.length - 1];
	return tail ? tail.id : null;
}

export function sectionEnd(doc: OrmenDocument, headingId: string): string | null {
	const s = sections(doc).find((x) => x.h && x.h.id === headingId);
	if (!s) return lastId(doc);
	const tail = s.blocks[s.blocks.length - 1];
	return tail ? tail.id : headingId;
}

export const hasContent = (b: DocBlock) =>
	b.type === 'table' || ('markdown' in b && String(b.markdown ?? '').trim() !== '');