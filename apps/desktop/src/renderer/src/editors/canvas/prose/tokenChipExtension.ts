import { Node, mergeAttributes } from '@tiptap/core';

/** Inline atom for {{fact:…}} and {{ref:…}} tokens — round-trip uses data-tok. */
export const TokenChip = Node.create({
	name: 'tokenChip',
	group: 'inline',
	inline: true,
	atom: true,
	selectable: true,

	addAttributes() {
		return {
			token: { default: null },
			label: { default: '' },
			source: { default: null },
			chipKind: { default: 'fact' },
		};
	},

	parseHTML() {
		return [
			{
				tag: 'span[data-tok]',
				getAttrs: (el) => {
					const node = el as HTMLElement;
					return {
						token: node.dataset.tok ?? '',
						label: node.textContent ?? '',
						source: node.dataset.source ?? null,
						chipKind: node.classList.contains('epci-ref-chip') ? 'ref' : 'fact',
					};
				},
			},
		];
	},

	renderHTML({ HTMLAttributes }) {
		const kind = HTMLAttributes.chipKind === 'ref' ? 'epci-ref-chip' : 'epci-fact';
		const attrs: Record<string, string> = {
			'data-tok': HTMLAttributes.token,
			contenteditable: 'false',
			class: kind,
		};
		if (HTMLAttributes.source) attrs['data-source'] = HTMLAttributes.source;
		return ['span', mergeAttributes(attrs), HTMLAttributes.label];
	},
});