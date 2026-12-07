import { cn } from '@keska/ui';
import type { ReactNode } from 'react';

/** Same column + toolbar shell as platform `RecordBoard` / `RecordTable` (bleed + flex fill). */
export function MyWorkRecordShell({ toolbar, children }: { toolbar?: ReactNode; children: ReactNode }) {
	return (
		<div className="flex h-full min-h-0 w-[calc(100%+var(--space-2))] max-w-none flex-1 flex-col overflow-hidden -ml-[var(--space-2)] pl-[var(--space-2)]">
			{toolbar ? <div className="shrink-0 -mt-0.5">{toolbar}</div> : null}
			<div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', toolbar && 'pt-3')}>{children}</div>
		</div>
	);
}