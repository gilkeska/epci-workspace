import { describe, expect, it } from 'vitest';
import { applyCoalesced, createStore, undoOps, type OrmenDocument } from '../engine';
import { htmlToMd, mdToHtml } from './prose/proseCodec';

const baseDoc = (): OrmenDocument => ({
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
		{ id: 'a', type: 'text', markdown: 'Covers module M2 topside systems.' },
		{ id: 'b', type: 'text', markdown: 'Pressure is {{fact:p}}.' },
	],
});

describe('typing coalescing and markdown contract', () => {
	it('coalesces consecutive setText on one field into one undo step', () => {
		const store = createStore(baseDoc());
		for (const t of ['x', 'xy', 'xyz']) {
			applyCoalesced(store, { op: 'setText', id: 'a', markdown: t }, 'txt:a');
		}
		expect(store.undo.length).toBe(1);
		undoOps(store);
		const a = store.doc.blocks.find((b) => b.id === 'a');
		expect(a && 'markdown' in a ? a.markdown : '').toBe('Covers module M2 topside systems.');
	});

	it('round-trips chips through the prose codec without losing tokens', () => {
		const doc = baseDoc();
		const md = 'Pressure is {{fact:p}} and {{ref:document:DOC-0007}}.';
		const html = mdToHtml(md, doc);
		const root = document.createElement('div');
		root.innerHTML = html;
		expect(htmlToMd(root)).toBe(md);
	});
});