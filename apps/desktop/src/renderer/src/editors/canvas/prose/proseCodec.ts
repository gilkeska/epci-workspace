import type { OrmenDocument } from '../../engine/types';
import { resolveRef } from '../../engine/schema';

const esc = (t: unknown) =>
	String(t ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/"/g, '&quot;');

function chipHtml(kind: 'fact' | 'ref', arg: string, token: string, doc: OrmenDocument) {
	if (kind === 'fact') {
		const f = doc.facts[arg];
		if (!f) {
			return `<span class="epci-fact fact-missing" contenteditable="false" data-tok="${esc(token)}">missing fact</span>`;
		}
		const source = f.source
			? [f.source.docId, f.source.locator].filter(Boolean).join(' · ')
			: 'No source recorded';
		return `<span class="epci-fact" contenteditable="false" tabindex="0" data-fact="${esc(arg)}" data-tok="${esc(token)}" data-source="${esc(source)}">${esc(f.value)}</span>`;
	}
	const r = resolveRef(arg, doc);
	const label = r ? r.label : arg.split(':').pop() ?? arg;
	const cls = arg.startsWith('document:') ? 'epci-ref-chip' : 'epci-fact';
	return `<span class="${cls}" contenteditable="false" tabindex="0" data-ref="${esc(arg)}" data-tok="${esc(token)}">${esc(label)}</span>`;
}

export function inlineToHtml(src: string, doc: OrmenDocument) {
	const held: string[] = [];
	const keep = (h: string) => `\u0001${held.push(h) - 1}\u0001`;
	let s = String(src).replace(/\{\{(fact|ref):([^}]+)\}\}/g, (m, k, a) =>
		keep(chipHtml(k as 'fact' | 'ref', a, m, doc)),
	);
	s = esc(s).replace(/`([^`]+)`/g, (m, c) => keep(`<code>${c}</code>`));
	s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
	return s.replace(/\u0001(\d+)\u0001/g, (_m, i) => held[Number(i)] ?? '');
}

export function mdToHtml(md: string, doc: OrmenDocument) {
	return String(md)
		.split(/\n{2,}/)
		.filter((p) => p.trim() !== '')
		.map((p) => {
			const lines = p.split('\n');
			if (lines.every((l) => /^- /.test(l))) {
				return `<ul>${lines.map((l) => `<li>${inlineToHtml(l.slice(2), doc)}</li>`).join('')}</ul>`;
			}
			if (lines.every((l) => /^\d+\. /.test(l))) {
				return `<ol>${lines.map((l) => `<li>${inlineToHtml(l.replace(/^\d+\. /, ''), doc)}</li>`).join('')}</ol>`;
			}
			return `<p>${lines.map((l) => inlineToHtml(l, doc)).join('<br>')}</p>`;
		})
		.join('');
}

export function htmlToMd(root: HTMLElement, single = false): string {
	const inline = (n: Node): string => {
		if (n.nodeType === Node.TEXT_NODE) return n.nodeValue?.replace(/\u00a0/g, ' ') ?? '';
		if (n.nodeType !== Node.ELEMENT_NODE) return '';
		const el = n as HTMLElement;
		if (el.dataset.tok) return el.dataset.tok;
		if (el.classList.contains('epci-comment-badge')) return '';
		const t = el.tagName;
		if (t === 'BR') return single ? ' ' : '\n';
		const inner = [...el.childNodes].map(inline).join('');
		if ((t === 'B' || t === 'STRONG') && inner.trim()) return `**${inner}**`;
		if ((t === 'I' || t === 'EM') && inner.trim()) return `*${inner}*`;
		if (t === 'CODE') return `\`${inner}\``;
		return inner;
	};

	if (single) return [...root.childNodes].map(inline).join('').replace(/\s*\n\s*/g, ' ').trim();

	const out: string[] = [];
	let buf = '';
	const flush = () => {
		if (buf.trim() !== '') out.push(buf.replace(/^\n+|\n+$/g, ''));
		buf = '';
	};
	for (const n of root.childNodes) {
		const t = n.nodeType === Node.ELEMENT_NODE ? (n as HTMLElement).tagName : '';
		if (t === 'UL' || t === 'OL') {
			flush();
			const items = [...(n as HTMLElement).children].map(
				(li, i) =>
					`${t === 'UL' ? '- ' : `${i + 1}. `}${[...li.childNodes].map(inline).join('').replace(/\n/g, ' ')}`,
			);
			out.push(items.join('\n'));
		} else if (t === 'P' || t === 'DIV') {
			flush();
			buf = [...n.childNodes].map(inline).join('');
			flush();
		} else {
			buf += inline(n);
		}
	}
	flush();
	return out.join('\n\n');
}