/** Find `quote` in rendered text nodes and wrap matches (reference prose.highlightQuote). */
export function highlightQuoteInElement(root: HTMLElement, quote: string, commentId: string, resolved: boolean) {
	if (!quote) return true;
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	const nodes: { n: Text; start: number }[] = [];
	let text = '';
	while (walker.nextNode()) {
		const n = walker.currentNode as Text;
		const parent = n.parentElement;
		if (parent?.closest('[data-epci-suggestion-delete]')) continue;
		nodes.push({ n, start: text.length });
		text += n.nodeValue ?? '';
	}
	const i = text.indexOf(quote);
	if (i < 0) return false;
	const j = i + quote.length;
	let last: HTMLElement | null = null;
	for (const { n, start } of nodes) {
		const s = Math.max(i, start);
		const e = Math.min(j, start + (n.nodeValue?.length ?? 0));
		if (s >= e) continue;
		const range = document.createRange();
		range.setStart(n, s - start);
		range.setEnd(n, e - start);
		const mark = document.createElement('span');
		mark.className = resolved ? 'epci-cm epci-cm--res' : 'epci-cm';
		mark.dataset.epciComment = commentId;
		mark.setAttribute('data-epci-comment', '');
		mark.tabIndex = 0;
		range.surroundContents(mark);
		last = mark;
	}
	if (last) {
		const badge = document.createElement('span');
		badge.className = `epci-comment-badge${resolved ? ' epci-comment-badge--res' : ''}`;
		badge.contentEditable = 'false';
		badge.dataset.epciComment = commentId;
		badge.textContent = resolved ? '✓' : '1';
		last.after(badge);
	}
	return true;
}