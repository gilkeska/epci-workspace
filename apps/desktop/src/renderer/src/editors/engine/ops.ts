import { OpError, CONFIG, validateDoc } from './schema';
import type { DocBlock, DocStore, Op, OrmenDocument, TableBlock } from './types';

function applyOp(doc: OrmenDocument, op: Op): Op {
	const idx = (id: string) => {
		const i = doc.blocks.findIndex((b) => b.id === id);
		if (i < 0) throw new OpError('missing', `no block "${id}"`);
		return i;
	};
	const block = (id: string): DocBlock => {
		const b = doc.blocks[idx(id)];
		if (!b) throw new OpError('missing', `no block "${id}"`);
		return b;
	};
	const table = (id: string): TableBlock => {
		const b = block(id);
		if (b.type !== 'table') throw new OpError('invalid', `block "${id}" is not a table`);
		return b;
	};
	const getPath = (o: Record<string, unknown>, p: string) => p.split('.').reduce<unknown>((a, k) => (a as Record<string, unknown>)?.[k], o);
	const setPath = (o: Record<string, unknown>, p: string, v: unknown) => {
		const k = p.split('.');
		const last = k.pop();
		if (!last) return;
		const parent = k.reduce<Record<string, unknown>>((a, x) => a[x] as Record<string, unknown>, o);
		parent[last] = v;
	};

	switch (op.op) {
		case 'insertBlock': {
			if (doc.blocks.some((b) => b.id === op.block.id)) {
				throw new OpError('invalid', `block id "${op.block.id}" already exists`);
			}
			const i = op.after == null ? 0 : idx(op.after) + 1;
			doc.blocks.splice(i, 0, op.block);
			return { op: 'removeBlock', id: op.block.id };
		}
		case 'removeBlock': {
			const i = idx(op.id);
			const removed = doc.blocks[i];
			if (!removed) throw new OpError('missing', `no block "${op.id}"`);
			doc.blocks.splice(i, 1);
			const prev = i > 0 ? doc.blocks[i - 1] : undefined;
			return { op: 'insertBlock', after: prev ? prev.id : null, block: removed };
		}
		case 'moveBlock': {
			const i = idx(op.id);
			const prevBlock = i > 0 ? doc.blocks[i - 1] : undefined;
			const prev = prevBlock ? prevBlock.id : null;
			const moved = doc.blocks[i];
			if (!moved) throw new OpError('missing', `no block "${op.id}"`);
			doc.blocks.splice(i, 1);
			const j = op.after == null ? 0 : doc.blocks.findIndex((x) => x.id === op.after) + 1;
			if (op.after != null && j === 0) throw new OpError('missing', `no block "${op.after}"`);
			doc.blocks.splice(j, 0, moved);
			return { op: 'moveBlock', id: op.id, after: prev };
		}
		case 'setText': {
			const b = block(op.id);
			const field = op.field || (b.type === 'heading' ? 'text' : 'markdown');
			const current = (b as Record<string, unknown>)[field] ?? '';
			if (op.expect !== undefined && current !== op.expect) {
				throw new OpError('conflict', `block ${op.id} changed since the suggestion was made`);
			}
			const old = current;
			(b as Record<string, unknown>)[field] = op.markdown;
			return { op: 'setText', id: op.id, field, markdown: String(old) };
		}
		case 'setAttr': {
			const b = block(op.id) as unknown as Record<string, unknown>;
			const old = getPath(b, op.path) ?? null;
			setPath(b, op.path, op.value);
			return { op: 'setAttr', id: op.id, path: op.path, value: old };
		}
		case 'setCell': {
			const b = table(op.id);
			const row = b.rows.find((r) => r.id === op.rowId);
			if (!row) throw new OpError('missing', `no row "${op.rowId}"`);
			if (!b.columns.some((c) => c.id === op.colId)) {
				throw new OpError('missing', `no column "${op.colId}"`);
			}
			const current = row.cells[op.colId] ?? null;
			if (op.expect !== undefined && current !== op.expect) {
				throw new OpError('conflict', `cell ${op.rowId}.${op.colId} changed since the suggestion was made`);
			}
			const old = current;
			row.cells[op.colId] = op.value;
			return { op: 'setCell', id: op.id, rowId: op.rowId, colId: op.colId, value: old };
		}
		case 'insertRow': {
			const b = table(op.id);
			if (b.rows.some((r) => r.id === op.row.id)) {
				throw new OpError('invalid', `row id "${op.row.id}" already exists`);
			}
			const i = op.after == null ? 0 : b.rows.findIndex((r) => r.id === op.after) + 1;
			b.rows.splice(i, 0, op.row);
			return { op: 'removeRow', id: op.id, rowId: op.row.id };
		}
		case 'removeRow': {
			const b = table(op.id);
			const i = b.rows.findIndex((r) => r.id === op.rowId);
			if (i < 0) throw new OpError('missing', `no row "${op.rowId}"`);
			const row = b.rows[i];
			if (!row) throw new OpError('missing', `no row "${op.rowId}"`);
			b.rows.splice(i, 1);
			const prev = i > 0 ? b.rows[i - 1] : undefined;
			return { op: 'insertRow', id: op.id, after: prev ? prev.id : null, row };
		}
		case 'setColumns': {
			const b = table(op.id);
			const old = b.columns;
			b.columns = op.columns;
			return { op: 'setColumns', id: op.id, columns: old };
		}
		case 'setFact': {
			const old = doc.facts[op.key] ?? null;
			if (op.fact == null) delete doc.facts[op.key];
			else doc.facts[op.key] = op.fact;
			return { op: 'setFact', key: op.key, fact: old };
		}
		case 'setMeta': {
			const old = (doc as unknown as Record<string, unknown>)[op.key] ?? null;
			(doc as unknown as Record<string, unknown>)[op.key] = op.value;
			return { op: 'setMeta', key: op.key, value: old };
		}
		default:
			throw new OpError('invalid', `unknown op`);
	}
}

export function createStore(doc: OrmenDocument): DocStore {
	return { doc, undo: [], redo: [], log: [], proposals: [], comments: [], onChange: undefined };
}

export const isLocked = (doc: OrmenDocument) => CONFIG.lockedStatuses.includes(doc.statusId as 'issued');

export function applyOps(
	store: DocStore,
	ops: Op[],
	{
		label = 'Edit',
		by = 'system',
		silent = false,
		record = true,
		target = 'undo' as 'undo' | 'redo',
		force = false,
	} = {},
): Op[] {
	if (isLocked(store.doc) && !force && ops.some((o) => o.op !== 'setMeta')) {
		throw new OpError('readonly', 'Issued revisions are read-only. Create a new revision to change them.');
	}
	const next = structuredClone(store.doc);
	const inverse: Op[] = [];
	for (const op of ops) inverse.unshift(applyOp(next, op));
	const errs = validateDoc(next);
	if (errs.length) throw new OpError('invalid', errs.join('; '));
	next.rev += 1;
	store.doc = next;
	store.log.unshift({
		rev: next.rev,
		by,
		label,
		ops: structuredClone(ops),
		inverse: structuredClone(inverse),
	});
	if (record) {
		store.undo.push({ label, ops: inverse });
		store.redo.length = 0;
	} else {
		(target === 'redo' ? store.undo : store.redo).push({ label, ops: inverse });
	}
	store.onChange?.(store, silent);
	return inverse;
}

export function applyCoalesced(
	store: DocStore,
	op: Op,
	key: string,
	{ by = 'system', windowMs = 2500 } = {},
) {
	const before = store.undo.length;
	const prev = store.undo[before - 1];
	applyOps(store, [op], { label: 'Edit text', by, silent: true });
	const now = Date.now();
	if (prev && prev.key === key && now - (prev.at ?? 0) < windowMs && store.undo.length === before + 1) {
		store.undo.pop();
		prev.at = now;
	} else {
		const top = store.undo[store.undo.length - 1];
		if (top) {
			top.key = key;
			top.at = now;
		}
	}
}

export function undoOps(store: DocStore) {
	const e = store.undo.pop();
	if (!e) return;
	applyOps(store, e.ops, { label: `Undo: ${e.label}`, record: false, target: 'undo' });
}

export function redoOps(store: DocStore) {
	const e = store.redo.pop();
	if (!e) return;
	applyOps(store, e.ops, { label: `Redo: ${e.label}`, record: false, target: 'redo' });
}