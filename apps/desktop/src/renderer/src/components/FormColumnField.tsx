import { Label } from '@keska/ui';
import type { ReactNode } from 'react';

/** Label beside the control — same row as platform `RecordForm`. */
export function FormColumnField({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex items-center gap-3">
			<Label className="w-28 shrink-0">{label}</Label>
			<div className="min-w-0 flex-1">{children}</div>
		</div>
	);
}
