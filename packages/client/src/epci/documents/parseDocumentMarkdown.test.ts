import { describe, expect, it } from 'vitest';
import { SEED_DOCUMENTS } from '../../../../mock/src/epci/seed/documents';
import {
	DocParseError,
	parseDoc,
	repairSectionHeadingMarkdown,
	serialiseDoc,
} from './parseDocumentMarkdown';

function parseFails(markdown: string): DocParseError {
	try {
		parseDoc(markdown);
	} catch (error) {
		expect(error).toBeInstanceOf(DocParseError);
		return error as DocParseError;
	}
	throw new Error('expected parseDoc to throw a DocParseError');
}

describe('document markdown grammar', () => {
	it('round-trips every seed document byte-for-byte', () => {
		expect(SEED_DOCUMENTS.length).toBe(5);
		for (const seed of SEED_DOCUMENTS) {
			expect(serialiseDoc(parseDoc(seed.markdown)), seed.id).toBe(seed.markdown);
		}
	});

	it('parses DOC-0042 sections, flags, tables, refs, facts and open items', () => {
		const seed = SEED_DOCUMENTS.find((item) => item.id === 'DOC-0042')!;
		const doc = parseDoc(seed.markdown);
		expect(doc.kind).toBe('document');
		expect(doc.frontMatter.owner).toBe('u-ola');
		expect(doc.sections.map((section) => section.id)).toEqual([
			'purpose',
			'scope',
			'isolations',
			'tags',
			'data',
			'open',
		]);
		expect(doc.sections[0]!.blocks).toEqual([]);
		expect(doc.sections[0]!.flags.required).toBe(true);

		const table = doc.sections[2]!.blocks[0]!;
		expect(table.kind).toBe('table');
		if (table.kind === 'table') {
			expect(table.id).toBe('isolation-points');
			expect(table.rows).toHaveLength(5);
			expect(table.rows[1]![3]).toBe('');
		}

		const tags = doc.sections[3]!.blocks.filter((block) => block.kind === 'ref');
		expect(tags).toHaveLength(2);

		const data = doc.sections[4]!.blocks.filter((block) => block.kind === 'fact');
		expect(data).toHaveLength(2);

		const open = doc.sections[5]!.blocks;
		expect(open.map((block) => block.kind)).toEqual(['decision', 'open-question']);
		const decision = open[0]!;
		if (decision.kind === 'decision') {
			expect(decision.state).toBe('open');
			expect(decision.owner).toBe('u-kari');
		} else {
			throw new Error('expected a decision block');
		}
	});

	it('parses DOC-0051 checklist states, holds and evidence', () => {
		const seed = SEED_DOCUMENTS.find((item) => item.id === 'DOC-0051')!;
		const doc = parseDoc(seed.markdown);
		expect(doc.kind).toBe('checklist');
		const items = doc.sections.flatMap((section) => section.blocks).filter((block) => block.kind === 'item');
		expect(items).toHaveLength(12);
		expect(items.filter((item) => item.kind === 'item' && item.hold === true)).toHaveLength(2);
		expect(items.filter((item) => item.kind === 'item' && item.evidence !== undefined)).toHaveLength(3);
		expect(items.filter((item) => item.kind === 'item' && item.state === 'done')).toHaveLength(2);
		expect(items.filter((item) => item.kind === 'item' && item.state === 'na')).toHaveLength(1);
	});

	it('parses DOC-0060 worksheet columns, rows and the missing owner', () => {
		const seed = SEED_DOCUMENTS.find((item) => item.id === 'DOC-0060')!;
		const doc = parseDoc(seed.markdown);
		expect(doc.kind).toBe('worksheet');
		expect(doc.frontMatter.columns).toHaveLength(7);
		expect(doc.worksheet!.rows).toHaveLength(8);
		expect(doc.worksheet!.rows.filter((row) => row.cells.severity === 'high')).toHaveLength(3);
		expect(doc.worksheet!.rows.find((row) => row.id === 'r6')!.cells.owner).toBe('');
	});

	it('parses DOC-0071 package section owners and ready states', () => {
		const seed = SEED_DOCUMENTS.find((item) => item.id === 'DOC-0071')!;
		const doc = parseDoc(seed.markdown);
		expect(doc.kind).toBe('document');
		expect(doc.frontMatter.owner).toBe('u-tor');
		expect(doc.sections.map((section) => section.flags.owner)).toEqual([
			'u-kari',
			'u-jonas',
			'u-mina',
			'u-per',
			'u-ola',
		]);
		expect(doc.sections.map((section) => section.flags.state ?? 'not_started')).toEqual([
			'ready',
			'ready',
			'not_started',
			'not_started',
			'not_started',
		]);
	});

	it('keeps edits serialisable: deciding d1 re-parses as decided', () => {
		const seed = SEED_DOCUMENTS.find((item) => item.id === 'DOC-0042')!;
		const doc = parseDoc(seed.markdown);
		const decision = doc.sections[5]!.blocks[0]!;
		if (decision.kind !== 'decision') throw new Error('expected a decision block');
		decision.state = 'decided';
		const again = parseDoc(serialiseDoc(doc));
		const changed = again.sections[5]!.blocks[0]!;
		expect(changed.kind).toBe('decision');
		if (changed.kind === 'decision') expect(changed.state).toBe('decided');
	});

	it('round-trips frozen ref snapshots and quoted columns', () => {
		const markdown = [
			'---',
			'type: design-basis',
			'id: DOC-0099',
			'title: Snapshot probe',
			'revision: A',
			'status: draft',
			'columns:',
			'  - { id: owner, label: Owner, type: role }',
			'  - { id: recommendation, label: Recommendation, type: text, promotes: action }',
			'---',
			'',
			'| id | owner | recommendation |',
			'|---|---|---|',
			'| r1 | process | Replace the valve |',
		].join('\n');
		const doc = parseDoc(markdown);
		expect(doc.worksheet!.rows[0]!.cells.recommendation).toBe('Replace the valve');
		expect(serialiseDoc(doc)).toBe(markdown);

		const refMarkdown = [
			'---',
			'type: design-basis',
			'id: DOC-0098',
			'title: Ref probe',
			'revision: A',
			'status: issued',
			'---',
			'',
			'## Tags {#tags}',
			':::ref tag=20-V-101 snap="rev C, verified 2026-05-01"',
			':::',
		].join('\n');
		const ref = parseDoc(refMarkdown);
		expect(ref.sections[0]!.blocks[0]).toMatchObject({ kind: 'ref', target: '20-V-101' });
		expect(serialiseDoc(ref)).toBe(refMarkdown);
	});

	it('round-trips the noevidence flag after evidence', () => {
		const markdown = [
			'---',
			'type: hce-checklist',
			'id: DOC-0001',
			'title: No evidence probe',
			'revision: A',
			'status: draft',
			'---',
			'',
			'## Checks {#checks}',
			'- [x] {#c1 role=process evidence=photo noevidence task=T-1} Checked without evidence',
			'- [ ] {#c2 noevidence} Just the flag',
		].join('\n');
		const doc = parseDoc(markdown);
		const items = doc.sections.flatMap((section) => section.blocks).filter((block) => block.kind === 'item');
		expect(items).toHaveLength(2);
		expect(items[0]).toMatchObject({ noEvidence: true, evidence: 'photo', task: 'T-1', state: 'done' });
		expect(items[1]).toMatchObject({ noEvidence: true });
		expect(items[1]).not.toHaveProperty('evidence');
		expect(serialiseDoc(doc)).toBe(markdown);
	});

	it('round-trips unknown fences as editable text with a quiet marker', () => {
		const markdown = [
			'---',
			'type: design-basis',
			'id: DOC-0097',
			'title: Tolerance probe',
			'revision: A',
			'status: draft',
			'---',
			'',
			'## Extra {#extra}',
			':::mystery tone=quiet ref="a b"',
			'Keeping this text exactly.',
			'Second line of the raw body.',
			':::',
			'',
			':::future-panel',
			'Raw future body.',
			':::',
			'',
			'Plain paragraph after.',
		].join('\n');
		const doc = parseDoc(markdown);
		expect(doc.sections[0]!.blocks).toHaveLength(3);
		const mystery = doc.sections[0]!.blocks[0]!;
		expect(mystery.kind).toBe('text');
		if (mystery.kind === 'text') {
			expect(mystery.lines).toEqual(['Keeping this text exactly.', 'Second line of the raw body.']);
			expect(mystery.unknownFence).toEqual({ fenceType: 'mystery', attrText: 'tone=quiet ref="a b"' });
		} else {
			throw new Error('expected a text block');
		}
		const future = doc.sections[0]!.blocks[1]!;
		expect(future).toMatchObject({ kind: 'text', unknownFence: { fenceType: 'future-panel', attrText: '' } });
		expect(doc.sections[0]!.blocks[2]).toMatchObject({ kind: 'text', lines: ['Plain paragraph after.'] });
		expect(doc.sections[0]!.blocks[2]).not.toHaveProperty('unknownFence');
		expect(serialiseDoc(doc)).toBe(markdown);
		// Re-parsing the serialised form is stable.
		expect(serialiseDoc(parseDoc(serialiseDoc(doc)))).toBe(markdown);
	});

	it('round-trips note fences with by and fromAgent', () => {
		const cases = [
			[
				'---',
				'type: design-basis',
				'id: DOC-0096',
				'title: Note probe',
				'revision: A',
				'status: draft',
				'---',
				'',
				'## Notes {#notes}',
				':::note by=u-ola fromAgent',
				'Agent drafted this note.',
				':::',
				'',
				':::note by=u-kari',
				'Human note, no agent flag.',
				':::',
			].join('\n'),
			[
				'---',
				'type: design-basis',
				'id: DOC-0095',
				'title: Bare note probe',
				'revision: A',
				'status: draft',
				'---',
				'',
				'## Notes {#notes}',
				':::note',
				'Just the body.',
				':::',
			].join('\n'),
		];
		for (const markdown of cases) {
			const doc = parseDoc(markdown);
			expect(serialiseDoc(doc)).toBe(markdown);
			expect(serialiseDoc(parseDoc(serialiseDoc(doc)))).toBe(markdown);
		}
		const agentNote = parseDoc(cases[0]!).sections[0]!.blocks[0]!;
		expect(agentNote).toEqual({ kind: 'note', by: 'u-ola', fromAgent: true, text: 'Agent drafted this note.' });
		const humanNote = parseDoc(cases[0]!).sections[0]!.blocks[1]!;
		expect(humanNote).toEqual({ kind: 'note', by: 'u-kari', text: 'Human note, no agent flag.' });
		const bareNote = parseDoc(cases[1]!).sections[0]!.blocks[0]!;
		expect(bareNote).toEqual({ kind: 'note', text: 'Just the body.' });
	});

	it('round-trips a user-added worksheet column from front matter', () => {
		const markdown = [
			'---',
			'type: mitigation',
			'id: DOC-0094',
			'title: Extra column probe',
			'revision: A',
			'status: draft',
			'columns:',
			'  - { id: owner, label: Owner, type: role }',
			'  - { id: vendor, label: Vendor, type: text }',
			'---',
			'',
			'| id | owner | vendor |',
			'|---|---|---|',
			'| r1 | process | Acme |',
		].join('\n');
		const doc = parseDoc(markdown);
		expect(doc.kind).toBe('worksheet');
		expect(doc.frontMatter.columns).toHaveLength(2);
		expect(doc.worksheet!.header).toEqual(['id', 'owner', 'vendor']);
		expect(doc.worksheet!.rows[0]!.cells.vendor).toBe('Acme');
		expect(serialiseDoc(doc)).toBe(markdown);
		expect(serialiseDoc(parseDoc(serialiseDoc(doc)))).toBe(markdown);
	});

	it('reports strict-grammar errors with line numbers', () => {
		expect(parseFails('no front matter').line).toBe(1);
		expect(
			parseFails(['---', 'type: x', 'id: y', 'title: t', 'revision: A', 'no-colon here', '---'].join('\n')).line,
		).toBe(6);
		expect(
			parseFails(['---', 'type: x', 'id: y', 'title: t', 'revision: A', 'status: draft', 'bogus: 1', '---'].join('\n'))
				.line,
		).toBe(7);
		expect(
			parseFails(
				['---', 'type: x', 'id: y', 'title: t', 'revision: A', 'status: draft', '---', '', '## No flags'].join('\n'),
			).line,
		).toBe(9);
		expect(
			parseFails(
				[
					'---',
					'type: x',
					'id: y',
					'title: t',
					'revision: A',
					'status: draft',
					'---',
					'',
					'## A {#a}',
					'',
					'## B {#a}',
				].join('\n'),
			).line,
		).toBe(11);
		// (An unknown :::mystery fence no longer fails: it parses as editable
		// text and round-trips exactly — covered by the tolerance tests below.)
		expect(
			parseFails(
				[
					'---',
					'type: x',
					'id: y',
					'title: t',
					'revision: A',
					'status: draft',
					'---',
					'',
					'## A {#a}',
					'',
					':::fact key=k value=v',
				].join('\n'),
			).line,
		).toBe(11);
		expect(
			parseFails(
				[
					'---',
					'type: hce-checklist',
					'id: y',
					'title: t',
					'revision: A',
					'status: draft',
					'---',
					'',
					'## A {#a}',
					'',
					'- [?] {#c1} text',
				].join('\n'),
			).line,
		).toBe(11);
	});

	it('repairs section headings that lost their title', () => {
		const broken = [
			'---',
			'type: x',
			'id: DOC-T',
			'title: T',
			'revision: A',
			'status: draft',
			'---',
			'',
			'##  {#purpose required}',
			'Body',
		].join('\n');
		parseFails(broken);
		const fixed = repairSectionHeadingMarkdown(broken);
		const doc = parseDoc(fixed);
		expect(doc.sections[0]?.title).toBe('Purpose');
		expect(fixed).toContain('## Purpose {#purpose required}');
	});

	it('never serialises an empty section title', () => {
		const doc = parseDoc(
			['---', 'type: x', 'id: DOC-T', 'title: T', 'revision: A', 'status: draft', '---', '', '## A {#a}', ''].join(
				'\n',
			),
		);
		doc.sections[0]!.title = '';
		const out = serialiseDoc(doc);
		expect(out).toContain('## A {#a}');
		expect(() => parseDoc(out)).not.toThrow();
	});
});
