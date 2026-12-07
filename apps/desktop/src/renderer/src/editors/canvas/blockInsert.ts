import type { DocBlock } from '../engine';

const uid = () => `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const INSERTABLE_BLOCKS: { id: string; label: string; hint: string }[] = [
	{ id: 'text', label: 'Paragraph', hint: 'Plain text' },
	{ id: 'note', label: 'Note', hint: 'Anything free-form' },
	{ id: 'decision', label: 'Decision', hint: 'Question with an owner' },
	{ id: 'question', label: 'Open question', hint: 'Needs an answer' },
	{ id: 'table', label: 'Table', hint: 'Rows and columns' },
];

export function newBlock(kind: string): DocBlock {
	const id = uid();
	if (kind === 'note') return { id, type: 'note', markdown: '', by: 'Ola' };
	if (kind === 'decision') return { id, type: 'decision', markdown: '', state: 'open', ownerId: 'ola' };
	if (kind === 'question') return { id, type: 'question', markdown: '', state: 'open', ownerId: 'ola' };
	if (kind === 'table') {
		return {
			id,
			type: 'table',
			columns: [
				{ id: 'item', label: 'Item', type: 'text' },
				{ id: 'detail', label: 'Detail', type: 'text' },
			],
			rows: [{ id: `${id}-r`, cells: { item: '', detail: '' } }],
		};
	}
	return { id, type: 'text', markdown: '' };
}

export const PURPOSE_DRAFT =
	'This procedure sets out how module M2 is shut down, isolated and handed over safely for the planned 8-day shutdown, so that work starts only after every isolation point has been verified.';
