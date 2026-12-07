import type { WorkItem } from '@epci/client';
import {
	createContext,
	type MouseEvent,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from 'react';
import { inspectAnchorFromEvent, type InspectAnchor } from '../../components/inspectAnchor';
import { PointerContextMenu, type PointerContextMenuHandle } from '../../components/PointerContextMenu';
import { buildWorkItemMenuEntries } from './workItemMenuEntries';
import type { WorkItemPatch } from './workItemPatch';
import { WorkItemDetailSidecar } from './WorkItemDetailSidecar';
import { WorkItemPeekPopover } from './WorkItemPeekPopover';

type WorkItemInteractionsValue = {
	openItem: (id: string, anchor: InspectAnchor) => void;
	openItemMenu: (id: string, event: MouseEvent) => void;
};

const WorkItemInteractionsContext = createContext<WorkItemInteractionsValue | null>(null);

export function useWorkItemInteractions(): WorkItemInteractionsValue {
	const value = useContext(WorkItemInteractionsContext);
	if (!value) throw new Error('useWorkItemInteractions requires WorkItemInteractions');
	return value;
}

export function WorkItemInteractions({
	items,
	onUpdate,
	children,
}: {
	items: WorkItem[];
	onUpdate: (id: string, patch: WorkItemPatch) => void;
	children: ReactNode;
}) {
	const menuRef = useRef<PointerContextMenuHandle>(null);
	const menuAnchor = useRef<InspectAnchor | null>(null);
	const [peekId, setPeekId] = useState<string | null>(null);
	const [peekAnchor, setPeekAnchor] = useState<InspectAnchor | null>(null);
	const [drawerId, setDrawerId] = useState<string | null>(null);

	const peekItem = peekId ? (items.find((item) => item.id === peekId) ?? null) : null;
	const drawerItem = drawerId ? (items.find((item) => item.id === drawerId) ?? null) : null;

	const openDrawer = useCallback((id: string) => {
		setPeekId(null);
		setPeekAnchor(null);
		setDrawerId(id);
	}, []);

	const openItem = useCallback((id: string, anchor: InspectAnchor) => {
		setDrawerId(null);
		setPeekId(id);
		setPeekAnchor(anchor);
	}, []);

	const openItemMenu = useCallback(
		(id: string, event: MouseEvent) => {
			const item = items.find((candidate) => candidate.id === id);
			if (!item) return;
			menuAnchor.current = inspectAnchorFromEvent(event);
			menuRef.current?.open(event, buildWorkItemMenuEntries({
				item,
				onOpen: () => openItem(id, menuAnchor.current ?? inspectAnchorFromEvent(event)),
				onStatus: (status) => onUpdate(id, { status }),
			}));
		},
		[items, onUpdate, openItem],
	);

	const value = useMemo(() => ({ openItem, openItemMenu }), [openItem, openItemMenu]);

	return (
		<WorkItemInteractionsContext.Provider value={value}>
			{children}
			<PointerContextMenu ref={menuRef} />
			<WorkItemPeekPopover
				item={peekItem}
				anchor={peekAnchor}
				open={peekId !== null && peekAnchor !== null}
				onOpenChange={(next) => {
					if (!next) {
						setPeekId(null);
						setPeekAnchor(null);
					}
				}}
				onOpenDrawer={() => {
					if (peekId) openDrawer(peekId);
				}}
			/>
			<WorkItemDetailSidecar
				item={drawerItem}
				open={drawerId !== null}
				onOpenChange={(next) => {
					if (!next) setDrawerId(null);
				}}
				onUpdate={onUpdate}
			/>
		</WorkItemInteractionsContext.Provider>
	);
}