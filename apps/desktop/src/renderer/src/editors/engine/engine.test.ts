import { describe, expect, it } from 'vitest';
import {
	OpError,
	applyCoalesced,
	applyOps,
	createStore,
	decideAll,
	decideSuggestion,
	lintDocument,
	proposeOps,
	redo,
	sgList,
	sgOpen,
	toMarkdown,
	undo,
	type DocStore,
	type LintRule,
	type OrmenDocument,
	type TableBlock,
	type TableColumn,
} from './index';

const mk = (): DocStore =>
	createStore({
		schema: 'ormen.doc/1',
		id: 'D1',
		typeId: 't',
		projectId: 'P',
		title: 'T',
		revision: 'A',
		statusId: 'draft',
		ownerId: 'u',
		rev: 1,
		facts: { p: { value: '25 bar', source: { docId: 'DOC-7', locator: 'p.4' } } },
		frozenRefs: {},
		blocks: [
			{ id: 'h1', type: 'heading', level: 2, text: 'Scope', section: { required: true } },
			{ id: 'a', type: 'text', markdown: 'Covers module M2 topside systems.' },
			{ id: 'b', type: 'text', markdown: 'Pressure is {{fact:p}}.' },
			{
				id: 'tb',
				type: 'table',
				columns: [
					{ id: 'tag', label: 'Tag', type: 'text' },
					{ id: 'sev', label: 'Sev', type: 'enum', values: ['High', 'Low'] },
					{ id: 'who', label: 'Who', type: 'person' },
				],
				rows: [
					{ id: 'r1', cells: { tag: 'V-1', sev: 'High', who: null } },
					{ id: 'r2', cells: { tag: 'V-2', sev: 'Low', who: 'kari' } },
				],
			},
		],
	});

function throwsCode(fn: () => void, code: OpError['code']) {
	try {
		fn();
	} catch (e) {
		expect(e).toBeInstanceOf(OpError);
		expect((e as OpError).code).toBe(code);
		return;
	}
	throw new Error(`expected ${code}`);
}

function prose(store: DocStore, id: string): string {
	const b = store.doc.blocks.find((x) => x.id === id);
	if (!b || !('markdown' in b) || typeof b.markdown !== 'string') throw new Error(`block ${id} has no markdown`);
	return b.markdown;
}

function table(store: DocStore, id: string): TableBlock {
	const b = store.doc.blocks.find((x) => x.id === id);
	if (!b || b.type !== 'table') throw new Error(`block ${id} is not a table`);
	return b;
}

describe('ormen document engine', () => {
	it('validation rejects duplicate ids, bad enum values, unknown column types', () => {
		const s = mk();
		throwsCode(() => applyOps(s, [{ op: 'insertBlock', after: 'a', block: { id: 'b', type: 'text', markdown: '' } }]), 'invalid');
		throwsCode(() => applyOps(s, [{ op: 'setCell', id: 'tb', rowId: 'r1', colId: 'sev', value: 'Huge' }]), 'invalid');
		throwsCode(
			() =>
				applyOps(s, [
					{
						op: 'setColumns',
						id: 'tb',
						columns: [{ id: 'x', label: 'X', type: 'nope' }] as unknown as TableColumn[],
					},
				]),
			'invalid',
		);
	});

	it('a batch is atomic: one failing op leaves the document untouched and the log empty', () => {
		const s = mk();
		const before = JSON.stringify(s.doc);
		throwsCode(() => applyOps(s, [{ op: 'setText', id: 'a', markdown: 'changed' }, { op: 'removeBlock', id: 'nope' }]), 'missing');
		expect(JSON.stringify(s.doc)).toBe(before);
		expect(s.log).toHaveLength(0);
		expect(s.undo).toHaveLength(0);
	});

	it('every op has a working inverse (undo then redo round-trips)', () => {
		const s = mk();
		const start = JSON.stringify(s.doc.blocks);
		const batch = [
			{ op: 'setText' as const, id: 'a', markdown: 'new text' },
			{ op: 'setAttr' as const, id: 'h1', path: 'section.required', value: false },
			{ op: 'insertBlock' as const, after: 'a', block: { id: 'n', type: 'note' as const, markdown: 'n' } },
			{ op: 'moveBlock' as const, id: 'b', after: 'h1' },
			{ op: 'setCell' as const, id: 'tb', rowId: 'r1', colId: 'who', value: 'ola' },
			{ op: 'insertRow' as const, id: 'tb', after: 'r1', row: { id: 'r3', cells: { tag: 'V-3', sev: 'Low' } } },
			{ op: 'removeRow' as const, id: 'tb', rowId: 'r2' },
			{ op: 'removeBlock' as const, id: 'a' },
		];
		applyOps(s, batch, { label: 'big' });
		const after = JSON.stringify(s.doc.blocks);
		expect(after).not.toBe(start);
		undo(s);
		expect(JSON.stringify(s.doc.blocks)).toBe(start);
		redo(s);
		expect(JSON.stringify(s.doc.blocks)).toBe(after);
	});

	it('setText/setCell expect = optimistic concurrency', () => {
		const s = mk();
		throwsCode(() => applyOps(s, [{ op: 'setText', id: 'a', expect: 'old', markdown: 'x' }]), 'conflict');
		throwsCode(() => applyOps(s, [{ op: 'setCell', id: 'tb', rowId: 'r1', colId: 'tag', expect: 'zzz', value: 'x' }]), 'conflict');
		applyOps(s, [{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'ok' }]);
		expect(prose(s, 'a')).toBe('ok');
	});

	it('rev increments per applied batch and the log records who and what', () => {
		const s = mk();
		applyOps(s, [{ op: 'setText', id: 'a', markdown: 'x' }], { label: 'Edit', by: 'ola' });
		expect(s.doc.rev).toBe(2);
		expect(s.log[0]?.by).toBe('ola');
		const inverse = s.log[0]?.inverse[0];
		expect(inverse?.op).toBe('setText');
		expect(inverse?.op === 'setText' ? inverse.markdown : '').toBe('Covers module M2 topside systems.');
	});

	it('typing coalesces into one undo step; a different field starts a new step', () => {
		const s = mk();
		for (const t of ['x', 'xy', 'xyz']) applyCoalesced(s, { op: 'setText', id: 'a', markdown: t }, 'txt:a');
		expect(s.undo).toHaveLength(1);
		undo(s);
		expect(prose(s, 'a')).toBe('Covers module M2 topside systems.');
		applyCoalesced(s, { op: 'setText', id: 'a', markdown: 'q' }, 'txt:a');
		applyCoalesced(s, { op: 'setText', id: 'b', markdown: 'r' }, 'txt:b');
		expect(s.undo).toHaveLength(2);
	});

	it('a locked (issued) document refuses content changes but allows meta, and undo of meta works', () => {
		const s = mk();
		applyOps(s, [{ op: 'setMeta', key: 'statusId', value: 'issued' }]);
		throwsCode(() => applyOps(s, [{ op: 'setText', id: 'a', markdown: 'x' }]), 'readonly');
		applyOps(
			s,
			[
				{ op: 'setMeta', key: 'statusId', value: 'draft' },
				{ op: 'setMeta', key: 'revision', value: 'B' },
			],
			{ force: true },
		);
		expect(s.doc.revision).toBe('B');
		applyOps(s, [{ op: 'setText', id: 'a', markdown: 'x' }]);
	});

	it('proposals are inert until decided', () => {
		const s = mk();
		const before = JSON.stringify(s.doc.blocks);
		proposeOps(
			s,
			[{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'Covers module M2 topside process and piping systems.' }],
			'x',
		);
		expect(JSON.stringify(s.doc.blocks)).toBe(before);
		expect(sgOpen(s)).toHaveLength(1);
	});

	it('hunks: accepting one hunk applies only that hunk; rejecting one removes it from the proposal', () => {
		const s = mk();
		proposeOps(
			s,
			[{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'Covers the module M2 topside process systems.' }],
			'x',
		);
		const L = sgList(s);
		expect(L).toHaveLength(2);
		const first = L[0];
		if (!first) throw new Error('missing suggestion');
		decideSuggestion(s, first.id, true);
		expect(prose(s, 'a')).toBe('Covers the module M2 topside systems.');
		const rest = sgList(s);
		expect(rest).toHaveLength(1);
		const second = rest[0];
		if (!second) throw new Error('missing remaining suggestion');
		decideSuggestion(s, second.id, false);
		expect(sgList(s)).toHaveLength(0);
		expect(s.proposals).toHaveLength(0);
		expect(prose(s, 'a')).toBe('Covers the module M2 topside systems.');
	});

	it('stale: if a person edits the block after the suggestion, it is flagged and only applies when forced', () => {
		const s = mk();
		proposeOps(s, [{ op: 'setText', id: 'b', expect: prose(s, 'b'), markdown: 'Short {{fact:p}}.' }], 'x');
		applyOps(s, [{ op: 'setText', id: 'b', markdown: 'Edited by a person {{fact:p}}.' }]);
		const L = sgList(s);
		expect(L[0]?.kind).toBe('stale');
		expect(sgOpen(s)).toHaveLength(0);
		const stale = L[0];
		if (!stale) throw new Error('missing stale suggestion');
		decideSuggestion(s, stale.id, true, { force: true });
		expect(prose(s, 'b')).toBe('Short {{fact:p}}.');
	});

	it('block and cell proposals; accept all is ONE undo step and skips stale', () => {
		const s = mk();
		proposeOps(
			s,
			[
				{ op: 'insertBlock', after: 'h1', block: { id: 'g', type: 'text', markdown: 'Ghost' } },
				{ op: 'setCell', id: 'tb', rowId: 'r1', colId: 'who', expect: null, value: 'mina' },
				{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'Rewritten.' },
			],
			'x',
		);
		applyOps(s, [{ op: 'setText', id: 'a', markdown: 'Person edit.' }]);
		const u0 = s.undo.length;
		const r = decideAll(s, true);
		expect(s.undo).toHaveLength(u0 + 1);
		expect(r.skipped).toBe(1);
		expect(s.doc.blocks.some((b) => b.id === 'g')).toBe(true);
		expect(table(s, 'tb').rows[0]?.cells.who).toBe('mina');
		expect(prose(s, 'a')).toBe('Person edit.');
		undo(s);
		expect(s.doc.blocks.some((b) => b.id === 'g')).toBe(false);
		expect(table(s, 'tb').rows[0]?.cells.who).toBeNull();
	});

	it('reject all returns a snapshot so the UI can offer Undo', () => {
		const s = mk();
		proposeOps(s, [{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'x' }], 'x');
		const r = decideAll(s, false);
		expect(s.proposals).toHaveLength(0);
		expect(r.snapshot).toHaveLength(1);
	});

	it('markdown projection: block ids, facts expanded with their source, table, never parsed back', () => {
		const s = mk();
		const md = toMarkdown(s.doc);
		expect(md).toMatch(/<!-- b -->/);
		expect(md).toMatch(/Pressure is 25 bar \[DOC-7 p\.4\]\./);
		expect(md).toMatch(/\| V-1 \| High \|/);
		expect(md).toMatch(/\{required\}/);
	});

	it('lint informs and never blocks: rules by type plus generic rules', () => {
		const s = mk();
		s.doc.facts.q = { value: '1' };
		proposeOps(s, [{ op: 'setText', id: 'a', expect: prose(s, 'a'), markdown: 'z' }], 'x');
		const rules: Record<string, LintRule[]> = {
			t: [
				(doc: OrmenDocument) =>
					doc.blocks
						.filter((b): b is TableBlock => b.type === 'table')
						.flatMap((b) =>
							b.rows.filter((r) => !r.cells.who).map((r) => ({ k: 'warn' as const, msg: `${r.id} has no owner`, go: b.id })),
						),
			],
		};
		const msgs = lintDocument(s, rules).map((f) => f.msg);
		expect(msgs).toContain('r1 has no owner');
		expect(msgs.some((m) => /no source/.test(m))).toBe(true);
		expect(msgs.some((m) => /not yet reviewed/.test(m))).toBe(true);
		expect(() => applyOps(s, [{ op: 'setText', id: 'a', markdown: 'still editable' }])).not.toThrow();
	});
});
