import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
	ContextMenuSub,
	ContextMenuSubContent,
	ContextMenuSubTrigger,
} from '@keska/ui';
import { forwardRef, useCallback, useImperativeHandle, useState } from 'react';

export type PointerMenuEntry =
	| { type: 'item'; label: string; disabled?: boolean; onSelect: () => void }
	| { type: 'separator' }
	| { type: 'sub'; label: string; disabled?: boolean; items: PointerMenuEntry[] };

export type PointerContextMenuHandle = {
	open: (event: Pick<MouseEvent, 'clientX' | 'clientY' | 'preventDefault'>, entries: PointerMenuEntry[]) => void;
	close: () => void;
};

function anchorAt(x: number, y: number) {
	return {
		getBoundingClientRect() {
			return DOMRect.fromRect({ x, y, width: 0, height: 0 });
		},
	};
}

function MenuRows({ entries, onClose }: { entries: PointerMenuEntry[]; onClose: () => void }) {
	return entries.map((entry, index) => {
		const key = `${entry.type}-${index}`;
		if (entry.type === 'separator') return <ContextMenuSeparator key={key} />;
		if (entry.type === 'sub') {
			return (
				<ContextMenuSub key={key}>
					<ContextMenuSubTrigger disabled={entry.disabled}>{entry.label}</ContextMenuSubTrigger>
					<ContextMenuSubContent className="w-56">
						<MenuRows entries={entry.items} onClose={onClose} />
					</ContextMenuSubContent>
				</ContextMenuSub>
			);
		}
		return (
			<ContextMenuItem
				key={key}
				disabled={entry.disabled}
				onClick={() => {
					entry.onSelect();
					onClose();
				}}
			>
				{entry.label}
			</ContextMenuItem>
		);
	});
}

/** Context menu opened at the pointer (chart rows, board cards, tables). */
export const PointerContextMenu = forwardRef<PointerContextMenuHandle>(function PointerContextMenu(_props, ref) {
	const [open, setOpen] = useState(false);
	const [point, setPoint] = useState({ x: 0, y: 0 });
	const [entries, setEntries] = useState<PointerMenuEntry[]>([]);

	const close = useCallback(() => setOpen(false), []);

	useImperativeHandle(
		ref,
		() => ({
			close,
			open(event, next) {
				event.preventDefault();
				setEntries(next);
				setPoint({ x: event.clientX, y: event.clientY });
				setOpen(true);
			},
		}),
		[close],
	);

	return (
		<ContextMenu open={open} onOpenChange={setOpen}>
			<ContextMenuContent
				align="start"
				anchor={anchorAt(point.x, point.y)}
				className="w-56"
				side="right"
				sideOffset={0}
			>
				<MenuRows entries={entries} onClose={close} />
			</ContextMenuContent>
		</ContextMenu>
	);
});