import type { WorkItem } from '@epci/client';
import type { PointerMenuEntry } from '../../components/PointerContextMenu';
import { STATUS_ORDER } from './status';

async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		// ignore — dev shells without clipboard permission
	}
}

export function buildWorkItemMenuEntries(input: {
	item: WorkItem;
	onOpen: () => void;
	onStatus: (status: string) => void;
}): PointerMenuEntry[] {
	const { item, onOpen, onStatus } = input;
	const statusItems: PointerMenuEntry[] = STATUS_ORDER.map((status) => ({
		type: 'item',
		label: status,
		disabled: item.status === status,
		onSelect: () => onStatus(status),
	}));

	return [
		{ type: 'item', label: 'Open', onSelect: onOpen },
		{ type: 'separator' },
		{ type: 'sub', label: 'Change status', items: statusItems },
		...(item.status !== 'Done'
			? [{ type: 'item' as const, label: 'Mark done', onSelect: () => onStatus('Done') }]
			: []),
		{ type: 'separator' },
		{ type: 'item', label: 'Copy title', onSelect: () => void copyText(item.title) },
	];
}