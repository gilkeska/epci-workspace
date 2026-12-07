import { Icon } from '@keska/ui';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { INSERTABLE_BLOCKS, newBlock } from './blockInsert';
import type { DocumentShell } from './useDocumentShell';

const ICONS: Record<string, 'PenLine' | 'AlertTriangle' | 'MessageSquare' | 'Table'> = {
	text: 'PenLine',
	note: 'PenLine',
	decision: 'AlertTriangle',
	question: 'MessageSquare',
	table: 'Table',
};

/** End of a section. Text becomes a paragraph. "/" opens a floating insert menu. */
export function AddLine({ afterId, shell }: { afterId: string | null; shell: DocumentShell }) {
	const lineRef = useRef<HTMLDivElement>(null);
	const [query, setQuery] = useState<string | null>(null);
	const [active, setActive] = useState(0);
	const [rect, setRect] = useState<DOMRect | null>(null);
	const matches =
		query === null
			? []
			: INSERTABLE_BLOCKS.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));

	useEffect(() => {
		setActive(0);
	}, [query]);

	const close = (clear: boolean) => {
		if (clear && lineRef.current) lineRef.current.textContent = '';
		setQuery(null);
		setRect(null);
	};

	const insert = (kind: string) => {
		const item = INSERTABLE_BLOCKS.find((entry) => entry.id === kind);
		shell.run([{ op: 'insertBlock', after: afterId, block: newBlock(kind) }], {
			label: `Add ${(item?.label ?? 'block').toLowerCase()}`,
		});
		close(true);
		lineRef.current?.focus();
	};

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (query !== null) {
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				event.preventDefault();
				if (!matches.length) return;
				setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
				return;
			}
			if (event.key === 'Enter') {
				event.preventDefault();
				if (matches[active]) insert(matches[active].id);
				return;
			}
			if (event.key === 'Escape') {
				event.preventDefault();
				close(true);
				return;
			}
		}
		if (event.key !== 'Enter' || event.shiftKey) return;
		event.preventDefault();
		const text = event.currentTarget.textContent?.trim() ?? '';
		if (!text || text.startsWith('/')) return;
		const block = newBlock('text');
		if (block.type === 'text') block.markdown = text;
		if (shell.run([{ op: 'insertBlock', after: afterId, block }], { label: 'Add paragraph' })) close(true);
	};

	return (
		<>
			<div
				ref={lineRef}
				className="epci-addline"
				contentEditable={!shell.readOnly}
				suppressContentEditableWarning
				role="textbox"
				aria-label="Add to section"
				data-placeholder="Write here, or type / for blocks"
				onInput={(event) => {
					const text = event.currentTarget.textContent ?? '';
					if (!text.startsWith('/')) {
						setQuery(null);
						setRect(null);
						return;
					}
					setQuery(text.slice(1));
					setRect(event.currentTarget.getBoundingClientRect());
				}}
				onKeyDown={onKeyDown}
			/>
			{query !== null && rect
				? createPortal(
						<div
							className="epci-overlay epci-slash-pop"
							role="listbox"
							aria-label="Insert"
							style={{ left: rect.left, top: rect.bottom + 6 }}
						>
							<div className="epci-slash-pop__label">Insert</div>
							{matches.length === 0 ? (
								<p>No block named that. Press Escape to clear.</p>
							) : (
								matches.map((item, index) => (
									<button
										key={item.id}
										type="button"
										role="option"
										aria-selected={index === active}
										className={index === active ? 'is-active' : undefined}
										onMouseEnter={() => setActive(index)}
										onMouseDown={(event) => event.preventDefault()}
										onClick={() => insert(item.id)}
									>
										<Icon name={ICONS[item.id] ?? 'PenLine'} size={16} aria-hidden />
										<span>
											{item.label}
											<span>{item.hint}</span>
										</span>
									</button>
								))
							)}
						</div>,
						document.body,
					)
				: null}
		</>
	);
}
