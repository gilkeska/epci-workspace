import { cn } from '@keska/ui';
import type { ReactNode } from 'react';

/** Opens and closes a block of nav rows. Collapsed rows stay out of the tab order. */
export function NavDisclosure({ open, children }: { open: boolean; children: ReactNode }) {
	return (
		<div className={cn('epci-disclose', open && 'epci-disclose--open')}>
			<div className="epci-disclose__clip" inert={open ? undefined : true}>
				{children}
			</div>
		</div>
	);
}
