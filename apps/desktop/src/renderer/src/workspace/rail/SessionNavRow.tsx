import type { Thread } from '@epci/client';
import { Icon, cn } from '@keska/ui';
import { useEffect, useRef, useState } from 'react';
import { SESSION_ICON } from '../sidebarIcons';
import { NavActionButton } from './NavActionButton';

export function SessionNavRow({
	thread,
	selected,
	nested,
	onSelect,
	onArchive,
	onRename,
}: {
	thread: Thread;
	selected: boolean;
	nested: boolean;
	onSelect: () => void;
	onArchive: () => void;
	onRename: (title: string) => void;
}) {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(thread.title);
	const inputRef = useRef<HTMLInputElement>(null);
	const committedRef = useRef(false);

	useEffect(() => {
		if (!editing) setDraft(thread.title);
	}, [editing, thread.title]);

	useEffect(() => {
		if (editing) {
			committedRef.current = false;
			inputRef.current?.select();
		}
	}, [editing]);

	const commit = () => {
		if (committedRef.current) return;
		committedRef.current = true;
		const next = draft.trim();
		setEditing(false);
		if (next.length > 0 && next !== thread.title) onRename(next);
		else setDraft(thread.title);
	};

	const cancel = () => {
		committedRef.current = true;
		setDraft(thread.title);
		setEditing(false);
	};

	return (
		<div className="epci-nav-row group/nav">
			<div className="keska-rail-nav__row">
				{editing ? (
					<div
						className={cn(
							'keska-rail-nav__item keska-rail-nav__item--inactive',
							nested && 'keska-rail-nav__item--sub',
						)}
					>
						<span className="keska-rail-nav__item-icon">
							<Icon aria-hidden name={SESSION_ICON} size={16} strokeWidth={1.5} className="text-current" />
						</span>
						<input
							ref={inputRef}
							aria-label={`Rename ${thread.title}`}
							className="epci-session-rename"
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							onBlur={commit}
							onKeyDown={(event) => {
								if (event.key === 'Enter') {
									event.preventDefault();
									commit();
								}
								if (event.key === 'Escape') {
									event.preventDefault();
									cancel();
								}
							}}
						/>
					</div>
				) : (
					<button
						type="button"
						aria-current={selected ? 'page' : undefined}
						className={cn(
							'keska-rail-nav__item',
							nested && 'keska-rail-nav__item--sub',
							selected ? 'keska-rail-nav__item--active' : 'keska-rail-nav__item--inactive',
						)}
						onClick={onSelect}
						onDoubleClick={() => setEditing(true)}
					>
						<span className="keska-rail-nav__item-icon">
							<Icon aria-hidden name={SESSION_ICON} size={16} strokeWidth={1.5} className="text-current" />
						</span>
						<span className="keska-rail-nav__item-label">{thread.title}</span>
					</button>
				)}
			</div>
			{editing ? null : (
				<div className="epci-nav-row__actions">
					<NavActionButton label={`Rename ${thread.title}`} icon="Pencil" onClick={() => setEditing(true)} />
					<NavActionButton label={`Archive ${thread.title}`} icon="Archive" onClick={onArchive} />
				</div>
			)}
		</div>
	);
}
