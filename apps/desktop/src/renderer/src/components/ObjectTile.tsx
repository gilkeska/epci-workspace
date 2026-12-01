import { Icon } from '@keska/ui';

/** The muted square in front of an object icon, shared by cards across the workspace. */
export function ObjectTile({ name }: { name: string }) {
	return (
		<span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-text-muted">
			<Icon aria-hidden name={name} size={16} strokeWidth={1.5} />
		</span>
	);
}
