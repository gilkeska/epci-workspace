import { useLayoutEffect, useRef } from 'react';
import type { CommentThread } from '../../engine/types';
import { highlightQuoteInElement } from './commentHighlight';

type Props = {
	blockId: string;
	comments: CommentThread[];
	children: React.ReactNode;
	onOpenComment: (commentId: string, anchor: HTMLElement) => void;
};

export function CommentAnchoredProse({ blockId, comments, children, onOpenComment }: Props) {
	const hostRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const host = hostRef.current;
		if (!host) return;
		host.querySelectorAll('.epci-cm, .epci-comment-badge').forEach((el) => el.remove());
		for (const cm of comments.filter((c) => c.blockId === blockId)) {
			const prose = host.querySelector('.ProseMirror, .epci-prose--pending');
			if (!prose || !(prose instanceof HTMLElement)) continue;
			const ok = highlightQuoteInElement(prose, cm.quote, cm.id, cm.res);
			if (!ok && !host.querySelector(`[data-epci-comment-orphan="${cm.id}"]`)) {
				const orphan = document.createElement('div');
				orphan.className = 'epci-comment-orphan';
				orphan.dataset.epciCommentOrphan = cm.id;
				orphan.innerHTML =
					'Comment on text that changed · <span class="epci-comment-orphan__link">Original text changed</span>';
				orphan.addEventListener('click', () => onOpenComment(cm.id, orphan));
				host.appendChild(orphan);
			}
		}
		host.querySelectorAll('[data-epci-comment]').forEach((el) => {
			el.addEventListener('click', () => {
				const id = (el as HTMLElement).dataset.epciComment;
				if (id) onOpenComment(id, el as HTMLElement);
			});
		});
	}, [blockId, comments, onOpenComment, children]);

	return (
		<div ref={hostRef} className="epci-comment-host" data-bk={blockId}>
			{children}
		</div>
	);
}