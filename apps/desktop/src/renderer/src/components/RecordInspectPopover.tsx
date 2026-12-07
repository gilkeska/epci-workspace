import { Popover, PopoverContent } from '@keska/ui';
import type { ReactNode } from 'react';
import { type InspectAnchor, resolveInspectAnchor } from './inspectAnchor';

export function RecordInspectPopover({
	open,
	anchor,
	title,
	header,
	fields,
	children,
	onOpenChange,
}: {
	open: boolean;
	anchor: InspectAnchor | null;
	title?: string;
	header?: ReactNode;
	onOpenChange: (open: boolean) => void;
	fields?: { label: string; value: ReactNode }[];
	children?: ReactNode;
}) {
	if (!anchor) return null;

	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverContent
				anchor={resolveInspectAnchor(anchor)}
				align="start"
				className="w-[min(24rem,calc(100vw-2rem))] p-4 shadow-lg"
				mobilePresentation="popover"
				side="right"
				sideOffset={6}
			>
				<div className="flex flex-col gap-3">
					{header}
					{title ? <p className="text-sm text-foreground">{title}</p> : null}
					{children}
					{fields && fields.length > 0 ? (
						<dl className="flex flex-col gap-3">
							{fields.map((field) => (
								<div key={field.label} className="flex items-center gap-3">
									<dt className="w-28 shrink-0 text-sm font-normal text-foreground">{field.label}</dt>
									<dd className="min-w-0 flex-1 text-sm text-text-secondary">{field.value}</dd>
								</div>
							))}
						</dl>
					) : null}
				</div>
			</PopoverContent>
		</Popover>
	);
}
