import { sgOpen } from './proposals';
import { resolveRef } from './schema';
import type { DocStore, LintFinding, MarkdownBlock, OrmenDocument } from './types';

/** Replace {{fact:key}} with value plus its source, and {{ref:kind:id}} with its label. */
export function mdExpand(md: string | null | undefined, doc: OrmenDocument): string {
	return String(md || '')
		.replace(/\{\{fact:([^}]+)\}\}/g, (_m, k: string) => {
			const f = doc.facts[k];
			if (!f) return `[missing fact ${k}]`;
			const src = f.source ? [f.source.docId, f.source.locator].filter(Boolean).join(' ') : '';
			return f.source ? `${f.value} [${src}]` : `${f.value} [no source]`;
		})
		.replace(/\{\{ref:([^}]+)\}\}/g, (_m, k: string) => {
			const r = resolveRef(k, doc);
			return r ? r.label : `[unresolved ${k}]`;
		});
}

export type MarkdownViewOptions = {
	statusNames?: Record<string, string>;
	nameOf?: (id: string | null | undefined) => string;
};

function checkMark(state: string | undefined): string | undefined {
	if (!state) return undefined;
	return ({ open: ' ', done: 'x', na: '-' } as Record<string, string>)[state];
}

function checkPrefix(b: MarkdownBlock): string {
	const evidence =
		b.evidence && b.evidence.kind
			? `evidence: ${b.evidence.kind}${b.evidence.ref ? ' ok' : ' (missing)'}`
			: false;
	return [b.hold && 'HOLD', b.role, evidence].filter(Boolean).join(', ');
}

/**
 * Agent-facing markdown. Generated from the JSON document and never parsed back.
 * Block ids are HTML comments so an agent can address a block.
 */
export function toMarkdown(doc: OrmenDocument, { statusNames = {}, nameOf = (id) => id || 'nobody' }: MarkdownViewOptions = {}): string {
	const out = [
		`---\ntype: ${doc.typeId}\nid: ${doc.id}\nrevision: ${doc.revision}\nstatus: ${statusNames[doc.statusId] || doc.statusId}\nrev: ${doc.rev}\n---`,
	];
	for (const b of doc.blocks) {
		const tag = `<!-- ${b.id} -->\n`;
		let s: string;
		switch (b.type) {
			case 'heading':
				s = '#'.repeat(b.level) + ' ' + b.text + (b.section?.required ? '  {required}' : '');
				break;
			case 'text':
				s = b.markdown.trim() ? mdExpand(b.markdown, doc) : '(empty)';
				break;
			case 'table': {
				const cell = (rowId: string, colId: string, colType: string) => {
					const row = b.rows.find((r) => r.id === rowId);
					const raw = row?.cells[colId] ?? '';
					return colType === 'person' ? (raw ? nameOf(raw) : '') : mdExpand(raw, doc);
				};
				s =
					'| ' +
					b.columns.map((c) => c.label).join(' | ') +
					' |\n|' +
					b.columns.map(() => '---').join('|') +
					'|\n' +
					b.rows.map((r) => '| ' + b.columns.map((c) => cell(r.id, c.id, c.type)).join(' | ') + ' |').join('\n');
				break;
			}
			case 'decision':
				s = `> DECISION (${b.state}, ${nameOf(b.ownerId)}): ${mdExpand(b.markdown, doc)}`;
				break;
			case 'question':
				s = `> QUESTION (${b.state}, ${nameOf(b.ownerId)}): ${mdExpand(b.markdown, doc)}`;
				break;
			case 'note':
				s = `> NOTE: ${mdExpand(b.markdown, doc)}`;
				break;
			case 'check':
				s = `- [${checkMark(b.state)}] ${checkPrefix(b)}: ${mdExpand(b.markdown, doc)}`;
				break;
			default:
				s = '> UNKNOWN BLOCK (preserved)';
		}
		out.push(tag + s);
	}
	return out.join('\n\n');
}

export type LintRule = (doc: OrmenDocument) => LintFinding[];

/** Findings inform; they never block applyOps. Rules are keyed by document type. */
export function lintDocument(store: DocStore, rulesByType: Record<string, LintRule[]> = {}): LintFinding[] {
	const doc = store.doc;
	const out: LintFinding[] = [];
	for (const rule of rulesByType[doc.typeId] ?? []) out.push(...rule(doc));
	for (const [k, f] of Object.entries(doc.facts)) {
		if (!f.source) out.push({ k: 'warn', msg: `Fact "${k}" has no source`, go: null });
	}
	const pending = sgOpen(store);
	const first = pending[0];
	if (first) {
		out.push({
			k: 'warn',
			msg: `${pending.length} suggestion${pending.length > 1 ? 's' : ''} not yet reviewed`,
			go: first.kind === 'block' ? first.op.after : first.op.id,
		});
	}
	return out;
}
