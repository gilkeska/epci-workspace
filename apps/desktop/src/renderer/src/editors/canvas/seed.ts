import {
	applyOps,
	createStore,
	proposeOps,
	setRefs,
	type DocBlock,
	type DocStore,
	type OrmenDocument,
} from '../engine';
import { DEMO_REF_OBJECTS } from './demoData';

const tBlock = (id: string, markdown: string, extra: Partial<DocBlock> = {}): DocBlock =>
	({ id, type: 'text', markdown, ...extra }) as DocBlock;

const hBlock = (id: string, text: string, extra: Partial<DocBlock> = {}): DocBlock =>
	({ id, type: 'heading', level: 2, text, ...extra }) as DocBlock;

function env(
	id: string,
	typeId: string,
	title: string,
	blocks: DocBlock[],
	facts: OrmenDocument['facts'] = {},
): OrmenDocument {
	return {
		schema: 'ormen.doc/1',
		id,
		typeId,
		projectId: 'PRJ-M2',
		title,
		revision: 'D',
		statusId: 'draft',
		ownerId: 'ola',
		rev: 1,
		facts,
		frozenRefs: {},
		issued: null,
		blocks,
	};
}

export function seedProcedureDoc0042(): DocStore {
	setRefs((key) => DEMO_REF_OBJECTS[key] ?? null);
	const iso: DocBlock = {
		id: 'tb-iso',
		type: 'table',
		columns: [
			{ id: 'tag', label: 'Tag', type: 'text' },
			{ id: 'type', label: 'Isolation type', type: 'text' },
			{ id: 'method', label: 'Method', type: 'text' },
			{ id: 'verifiedBy', label: 'Verified by', type: 'person' },
		],
		rows: [
			{
				id: 'r1',
				cells: { tag: '20-V-101', type: 'Blind', method: 'Spade at flange F-12', verifiedBy: 'jonas' },
			},
			{
				id: 'r2',
				cells: {
					tag: '20-P-102A',
					type: 'Double block and bleed',
					method: 'Close XV-102A and XV-102B, bleed at B-3',
					verifiedBy: null,
				},
			},
			{
				id: 'r3',
				cells: { tag: '20-E-201', type: 'Electrical', method: 'Lockout at MCC-2 feeder F-7', verifiedBy: 'per' },
			},
			{
				id: 'r4',
				cells: {
					tag: '20-I-301',
					type: 'Instrument air',
					method: 'Close root valve RV-301, vent downstream',
					verifiedBy: null,
				},
			},
			{
				id: 'r5',
				cells: { tag: '20-V-104', type: 'Blind', method: 'Spade at flange F-19', verifiedBy: null },
			},
		],
	};

	const proc = createStore(
		env(
			'DOC-0042',
			'shutdown-isolation-procedure',
			'Shutdown and isolation procedure, module M2',
			[
				hBlock('sec-purpose', 'Purpose', { section: { required: true } }),
				hBlock('sec-scope', 'Scope'),
				tBlock(
					'b-scope1',
					'This procedure covers shutdown, isolation and handover of module M2 topside systems inside the battery limits during the planned 8-day shutdown.',
				),
				tBlock(
					'b-scope2',
					'Design pressure for the isolated section is {{fact:design-pressure}}, and the operating envelope follows {{ref:document:DOC-0007}}.',
				),
				hBlock('sec-iso', 'Isolation points'),
				iso,
				hBlock('sec-open', 'Open items'),
				{
					id: 'b-dec1',
					type: 'decision',
					state: 'open',
					ownerId: 'kari',
					markdown: 'Use a double block and bleed instead of a spade at F-12?',
				} as DocBlock,
			],
			{
				'design-pressure': {
					value: '25 bar',
					source: { docId: 'DOC-0007', locator: 'p.4, clause 3.2' },
				},
			},
		),
	);

	proc.comments.push({
		id: 'c1',
		blockId: 'b-scope1',
		quote: 'battery limits',
		res: false,
		msgs: [{ by: 'kari', t: 'Do we include the flare header tie-in inside the battery limits?', at: '12 min ago' }],
	});

	const scope1 = proc.doc.blocks.find((b) => b.id === 'b-scope1');
	if (scope1 && 'markdown' in scope1) {
		proposeOps(
			proc,
			[
				{
					op: 'setText',
					id: 'b-scope1',
					expect: scope1.markdown,
					markdown:
						'This procedure covers shutdown, isolation and handover of module M2 topside process, piping, instrumentation and electrical systems inside the battery limits during the planned 8-day shutdown.',
				},
			],
			'Widen the scope wording',
			'agent',
		);
	}

	return proc;
}

export function seedMinimalProcedure(documentId: string, title: string): DocStore {
	setRefs((key) => DEMO_REF_OBJECTS[key] ?? null);
	return createStore(
		env(documentId, 'shutdown-isolation-procedure', title, [
			hBlock('sec-purpose', 'Purpose', { section: { required: true } }),
			tBlock('b-intro', ''),
		]),
	);
}

export function getOrCreateDocumentStore(documentId: string, title: string): DocStore {
	if (documentId === 'DOC-0042') return seedProcedureDoc0042();
	return seedMinimalProcedure(documentId, title);
}

/** Re-attach onChange after clone/serialization would drop it — stores are kept in a module map. */
const storeCache = new Map<string, DocStore>();

export function documentStoreFor(documentId: string, title: string): DocStore {
	let store = storeCache.get(documentId);
	if (!store) {
		store = getOrCreateDocumentStore(documentId, title);
		storeCache.set(documentId, store);
	}
	return store;
}

export function resetDocumentStoreCache() {
	storeCache.clear();
}

export function touchStoreMeta(store: DocStore, title: string) {
	if (store.doc.title === title) return;
	try {
		applyOps(store, [{ op: 'setMeta', key: 'title', value: title }], { label: 'Rename title' });
	} catch {
		// Title sync is best-effort when the shell passes a display title.
	}
}