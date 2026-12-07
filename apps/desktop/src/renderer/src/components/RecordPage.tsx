import { KeskaPage } from '@keska/ui';
import type { ReactNode } from 'react';

/** A fluid page whose toolbar stays put and whose body fills the rest. */
export function RecordPage({ toolbar, children }: { toolbar?: ReactNode; children: ReactNode }) {
	return (
		<KeskaPage measure="fluid">
			{toolbar ? <div className="flex w-full min-w-0 flex-none! items-start pb-1">{toolbar}</div> : null}
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
		</KeskaPage>
	);
}
