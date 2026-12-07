import { inspectAnchorFromEvent, type InspectAnchor } from './inspectAnchor';

/** The first cell of a row that opens an object. The row click remains for the pointer. */
export function OpenCell({
	label,
	onOpen,
}: {
	label: string;
	onOpen: (anchor: InspectAnchor) => void;
}) {
	return (
		<button
			type="button"
			className="max-w-full truncate rounded-md px-1 py-0.5 text-left text-text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
			onClick={(event) => {
				event.stopPropagation();
				onOpen(inspectAnchorFromEvent(event));
			}}
		>
			{label}
		</button>
	);
}
