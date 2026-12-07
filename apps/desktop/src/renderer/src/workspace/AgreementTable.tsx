import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@keska/ui';
import { type MouseEvent, useRef } from 'react';
import { OpenCell } from '../components/OpenCell';
import type { PointerContextMenuHandle } from '../components/PointerContextMenu';
import { PointerContextMenu } from '../components/PointerContextMenu';
import { formatWindow } from './format';

export type FrameSummary = {
	id: string;
	title: string;
	agreementNumber: string;
	startDate: string;
	endDate: string;
};

async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		// ignore
	}
}

export function AgreementTable({
	frames,
	projectCounts,
	onOpen,
	fill = false,
}: {
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	onOpen: (id: string) => void;
	/** Fill the page when the table is the scrolling body. The master plan index leaves this off. */
	fill?: boolean;
}) {
	const menuRef = useRef<PointerContextMenuHandle>(null);

	const openMenu = (frame: FrameSummary, event: MouseEvent) => {
		menuRef.current?.open(event, [
			{ type: 'item', label: 'Open', onSelect: () => onOpen(frame.id) },
			{ type: 'separator' },
			{ type: 'item', label: 'Copy agreement number', onSelect: () => void copyText(frame.agreementNumber) },
			{ type: 'item', label: 'Copy title', onSelect: () => void copyText(frame.title) },
		]);
	};

	return (
		<>
			<Table density="comfortable" fill={fill}>
				<TableHeader>
					<TableRow>
						<TableHead>Agreement</TableHead>
						<TableHead>Title</TableHead>
						<TableHead>Window</TableHead>
						<TableHead>Projects</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{frames.map((frame) => (
						<TableRow
							key={frame.id}
							className="cursor-pointer"
							onClick={() => onOpen(frame.id)}
							onContextMenu={(event) => openMenu(frame, event)}
						>
							<TableCell>
								<OpenCell label={frame.agreementNumber} onOpen={(_anchor) => onOpen(frame.id)} />
							</TableCell>
							<TableCell>{frame.title}</TableCell>
							<TableCell>{formatWindow(frame.startDate, frame.endDate)}</TableCell>
							<TableCell>{projectCounts[frame.id] ?? 0}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<PointerContextMenu ref={menuRef} />
		</>
	);
}