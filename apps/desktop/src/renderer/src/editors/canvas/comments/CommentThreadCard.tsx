import { Button, Icon } from '@keska/ui';
import { useEffect, useRef, useState } from 'react';
import { DEMO_PEOPLE } from '../demoData';
import type { CommentThread } from '../../engine/types';

type Props = {
	thread: CommentThread;
	anchorRect: DOMRect | null;
	onClose: () => void;
	onReply: (text: string) => void;
	onToggleResolved: () => void;
};

export function CommentThreadCard({ thread, anchorRect, onClose, onReply, onToggleResolved }: Props) {
	const [draft, setDraft] = useState('');
	const inputRef = useRef<HTMLTextAreaElement>(null);

	useEffect(() => {
		inputRef.current?.focus();
	}, []);

	const style = (() => {
		const width = 320;
		const height = 220;
		const gap = 6;
		if (!anchorRect) return { left: 24, top: 120 };
		const left = Math.max(8, Math.min(anchorRect.left, window.innerWidth - width - 8));
		const below = anchorRect.bottom + gap;
		const top = below + height > window.innerHeight - 8 ? Math.max(8, anchorRect.top - height - gap) : below;
		return { left, top };
	})();

	return (
		<div className="epci-overlay epci-thread-pop" style={style} role="dialog" aria-label="Comment thread">
			<div className="epci-thread-card">
				<div className="epci-thread-top">
					<span>Comment</span>
					<button type="button" className="epci-thread-close" aria-label="Close" onClick={onClose}>
						<Icon name="X" size={14} aria-hidden />
					</button>
				</div>
				<ul className="epci-thread-list">
					{thread.msgs.map((m, i) => (
						<li key={`${m.by}-${i}`} className="epci-thread-msg">
							<span className="epci-thread-av" aria-hidden>
								{DEMO_PEOPLE[m.by]?.initials ?? m.by.slice(0, 2).toUpperCase()}
							</span>
							<div>
								<b>{DEMO_PEOPLE[m.by]?.n ?? m.by}</b>{' '}
								<span className="text-muted-foreground text-xs">{m.at ?? 'now'}</span>
								<p>{m.t}</p>
							</div>
						</li>
					))}
				</ul>
				<textarea
					ref={inputRef}
					className="epci-thread-input"
					rows={2}
					placeholder={thread.msgs.length ? 'Reply' : 'Add a comment'}
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === 'Enter' && !e.shiftKey) {
							e.preventDefault();
							const v = draft.trim();
							if (!v) return;
							onReply(v);
							setDraft('');
						}
					}}
				/>
				<div className="epci-thread-actions">
					{thread.msgs.length > 0 ? (
						<Button type="button" variant="outline" size="sm" onClick={onToggleResolved}>
							{thread.res ? 'Reopen' : 'Resolve'}
						</Button>
					) : null}
					<Button
						type="button"
						size="sm"
						className="epci-thread-primary"
						disabled={!draft.trim()}
						onClick={() => {
							const v = draft.trim();
							if (!v) return;
							onReply(v);
							setDraft('');
						}}
					>
						{thread.msgs.length ? 'Reply' : 'Comment'}
					</Button>
				</div>
			</div>
		</div>
	);
}