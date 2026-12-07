import { UserAvatar } from '@keska/ui';
import { personDisplay, personTitle } from './display';

/**
 * Person display (spec 6.1): avatar + first name, with the full name and
 * role on hover. Agent authors get a sparkle instead of an avatar.
 */
export function PersonMark({
	id,
	name,
	role,
	isAgent = false,
	avatarOnly = false,
}: {
	id: string;
	name: string;
	role?: string | null;
	isAgent?: boolean;
	/** Canvas presence stack: avatar only, name on hover. */
	avatarOnly?: boolean;
}) {
	const display = personDisplay(name, role);
	if (isAgent) {
		return (
			<span className="inline-flex items-center gap-1 text-sm text-foreground" title={personTitle(display, true)}>
				<span aria-hidden className="text-text-muted">
					✨
				</span>
				<span>{display.firstName}</span>
				<span className="sr-only"> (agent)</span>
			</span>
		);
	}
	return (
		<span className="inline-flex min-w-0 items-center gap-1.5" title={personTitle(display)}>
			<UserAvatar size="sm" user={{ object_id: id, display_name: name }} />
			{avatarOnly ? <span className="sr-only">{display.firstName}</span> : (
				<span className="min-w-0 truncate text-sm text-foreground">{display.firstName}</span>
			)}
		</span>
	);
}
