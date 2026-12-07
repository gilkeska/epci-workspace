import { applyOps } from './ops';
import { OpError } from './schema';
import type { DocStore, Op, Proposal, SuggestionEntry } from './types';

function token(words: string[], index: number): string {
	return words[index] ?? '';
}

function lcsAt(table: Uint16Array[], i: number, j: number): number {
	return table[i]?.[j] ?? 0;
}

function diffWords(a: string, b: string) {
	const A = a.split(/(\s+)/);
	const B = b.split(/(\s+)/);
	const n = A.length;
	const m = B.length;
	const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
	for (let i = n - 1; i >= 0; i--) {
		const row = L[i];
		if (!row) continue;
		for (let j = m - 1; j >= 0; j--) {
			row[j] = token(A, i) === token(B, j) ? lcsAt(L, i + 1, j + 1) + 1 : Math.max(lcsAt(L, i + 1, j), lcsAt(L, i, j + 1));
		}
	}
	const out: { t: 'eq' | 'ins' | 'del'; s: string }[] = [];
	const push = (t: 'eq' | 'ins' | 'del', s: string) => {
		const l = out[out.length - 1];
		if (l && l.t === t) l.s += s;
		else out.push({ t, s });
	};
	let i = 0;
	let j = 0;
	while (i < n && j < m) {
		const ai = token(A, i);
		const bj = token(B, j);
		if (ai === bj) {
			push('eq', ai);
			i++;
			j++;
		} else if (lcsAt(L, i + 1, j) >= lcsAt(L, i, j + 1)) push('del', token(A, i++));
		else push('ins', token(B, j++));
	}
	while (i < n) push('del', token(A, i++));
	while (j < m) push('ins', token(B, j++));
	return out;
}

export function hunksOf(a: string, b: string) {
	const ops = diffWords(a, b);
	let h = -1;
	let inHunk = false;
	const out: { t: 'eq' | 'ins' | 'del'; s: string; h: number }[] = [];
	ops.forEach((o, i) => {
		if (o.t === 'eq') {
			const prev = i > 0 ? ops[i - 1] : undefined;
			const next = ops[i + 1];
			if (/^\s+$/.test(o.s) && prev && prev.t !== 'eq' && next && next.t !== 'eq') {
				out.push({ ...o, h });
				return;
			}
			inHunk = false;
			out.push({ ...o, h: -1 });
		} else {
			if (!inHunk) {
				h++;
				inHunk = true;
			}
			out.push({ ...o, h });
		}
	});
	return { ops: out, n: h + 1 };
}

export const applyHunks = (ops: ReturnType<typeof hunksOf>['ops'], accept: (h: number) => boolean) =>
	ops.map((o) => (o.t === 'eq' ? o.s : o.t === 'ins' ? (accept(o.h) ? o.s : '') : accept(o.h) ? '' : o.s)).join('');

let seq = 0;
const newId = (p: string) => `${p}${++seq}`;

export function proposeOps(store: DocStore, ops: Op[], summary: string, by = 'agent'): Proposal {
	const p: Proposal = {
		id: newId('p'),
		by,
		summary,
		ops: ops.map((o) => ({ ...o })),
		done: ops.map(() => false),
		incomplete: false,
	};
	store.proposals.push(p);
	return p;
}

export function curText(store: DocStore, op: Extract<Op, { op: 'setText' }>) {
	const b = store.doc.blocks.find((x) => x.id === op.id);
	if (!b) return '';
	const field = op.field || (b.type === 'heading' ? 'text' : 'markdown');
	return String((b as Record<string, unknown>)[field] ?? '');
}

function getCell(store: DocStore, op: Extract<Op, { op: 'setCell' }>) {
	const b = store.doc.blocks.find((x) => x.id === op.id);
	const r = b && b.type === 'table' ? b.rows.find((x) => x.id === op.rowId) : undefined;
	return r ? (r.cells[op.colId] ?? null) : null;
}

const isStale = (store: DocStore, op: Op) =>
	op.op === 'setText' && op.expect !== undefined && curText(store, op) !== op.expect;

export function sgList(store: DocStore): SuggestionEntry[] {
	const L: SuggestionEntry[] = [];
	for (const p of store.proposals) {
		p.ops.forEach((op, i) => {
			if (p.done[i]) return;
			if (op.op === 'setText') {
				if (isStale(store, op)) {
					L.push({ id: `${p.id}.${i}.s`, kind: 'stale', p, i, op });
					return;
				}
				const hk = hunksOf(curText(store, op), op.markdown);
				for (let h = 0; h < hk.n; h++) {
					L.push({ id: `${p.id}.${i}.${h}`, kind: 'text', p, i, op, h });
				}
			} else if (op.op === 'setCell') {
				L.push({ id: `${p.id}.${i}.0`, kind: 'cell', p, i, op });
			} else if (op.op === 'insertBlock') {
				L.push({ id: `${p.id}.${i}.0`, kind: 'block', p, i, op });
			}
		});
	}
	return L;
}

export const sgOpen = (store: DocStore) => sgList(store).filter((s) => s.kind !== 'stale');

function settle(store: DocStore) {
	for (const p of store.proposals) {
		p.ops.forEach((op, i) => {
			if (!p.done[i] && op.op === 'setText' && curText(store, op) === op.markdown) {
				p.done[i] = true;
			}
		});
	}
	store.proposals = store.proposals.filter((p) => p.done.some((d) => !d));
}

export function decideSuggestion(
	store: DocStore,
	id: string,
	accept: boolean,
	{ force = false, by = 'system' } = {},
): boolean {
	const s = sgList(store).find((x) => x.id === id);
	if (!s) return false;
	const { p, i } = s;
	const label = 'Accept agent suggestion';
	switch (s.kind) {
		case 'stale': {
			const op = s.op;
			if (accept && force) {
				applyOps(
					store,
					[{ op: 'setText', id: op.id, field: op.field, markdown: op.markdown }],
					{ label: 'Apply agent suggestion anyway', by },
				);
				p.done[i] = true;
			} else if (!accept) {
				p.done[i] = true;
			}
			break;
		}
		case 'text': {
			const op = s.op;
			const cur = curText(store, op);
			const hk = hunksOf(cur, op.markdown);
			if (accept) {
				applyOps(
					store,
					[
						{
							op: 'setText',
							id: op.id,
							field: op.field,
							expect: cur,
							markdown: applyHunks(hk.ops, (h) => h === s.h),
						},
					],
					{ label, by },
				);
			} else {
				op.markdown = applyHunks(hk.ops, (h) => h !== s.h);
			}
			break;
		}
		case 'block': {
			const op = s.op;
			if (accept) {
				applyOps(
					store,
					[{ op: 'insertBlock', after: op.after, block: structuredClone(op.block) }],
					{ label: 'Accept agent block', by },
				);
			}
			p.done[i] = true;
			break;
		}
		case 'cell': {
			const op = s.op;
			if (accept) {
				applyOps(
					store,
					[
						{
							op: 'setCell',
							id: op.id,
							rowId: op.rowId,
							colId: op.colId,
							expect: getCell(store, op),
							value: op.value,
						},
					],
					{ label, by },
				);
			}
			p.done[i] = true;
			break;
		}
	}
	settle(store);
	return true;
}

export function decideAll(store: DocStore, accept: boolean, { by = 'system' } = {}) {
	const n = sgOpen(store).length;
	if (!n) return { applied: 0, rejected: 0, skipped: 0, snapshot: [] as Proposal[] };
	if (!accept) {
		const snapshot = structuredClone(store.proposals);
		store.proposals = [];
		store.onChange?.(store, false);
		return { applied: 0, rejected: n, skipped: 0, snapshot };
	}
	const skipped = sgList(store).filter((s) => s.kind === 'stale').length;
	const batch: Op[] = [];
	const hit: [Proposal, number][] = [];
	for (const p of store.proposals) {
		p.ops.forEach((op, i) => {
			if (p.done[i] || isStale(store, op)) return;
			batch.push({
				...op,
				block: op.op === 'insertBlock' ? structuredClone(op.block) : undefined,
			} as Op);
			hit.push([p, i]);
		});
	}
	const u0 = store.undo.length;
	if (batch.length) {
		applyOps(store, batch, { label: `Accept ${n} suggestion${n > 1 ? 's' : ''} from Agent`, by });
		hit.forEach(([p, i]) => {
			p.done[i] = true;
		});
	}
	settle(store);
	return {
		applied: batch.length ? n : 0,
		rejected: 0,
		skipped,
		snapshot: [] as Proposal[],
		appliedUndoDepth: store.undo.length - u0,
	};
}