import { useMemo } from 'react';
import { curText, hunksOf, sgList, type DocStore } from '../../engine';
import { inlineToHtml } from './proseCodec';
import { ProseField } from './ProseField';

type Props = {
	store: DocStore;
	blockId: string;
	field?: string;
	markdown: string;
	readOnly?: boolean;
	placeholder?: string;
	onType: (markdown: string, expect: string) => void;
	registerFocus?: ProseField['registerFocus'];
	onSuggestionClick?: (suggestionId: string, anchor: HTMLElement) => void;
	commentOverlay?: React.ReactNode;
};

export function ProseWithSuggestions({
	store,
	blockId,
	field = 'markdown',
	markdown,
	readOnly,
	placeholder,
	onType,
	registerFocus,
	onSuggestionClick,
	commentOverlay,
}: Props) {
	const doc = store.doc;
	const textSuggestions = useMemo(
		() =>
			sgList(store).filter(
				(s) => s.kind === 'text' && s.op.id === blockId && (s.op.field || 'markdown') === field,
			),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- store mutations bump parent renderTick
		[store, blockId, field, markdown],
	);

	if (textSuggestions.length > 0) {
		const op = textSuggestions[0].op;
		const hk = hunksOf(curText(store, op), op.markdown);
		return (
			<div className="epci-prose epci-prose--pending" data-b={blockId} data-f={field}>
				{hk.ops.map((o, idx) => {
					if (o.t === 'eq') {
						return (
							<span key={`eq-${idx}-${o.s.slice(0, 8)}`} dangerouslySetInnerHTML={{ __html: inlineToHtml(o.s, doc) }} />
						);
					}
					const entry = textSuggestions.find((x) => x.kind === 'text' && x.h === o.h);
					const className =
						o.t === 'ins' ? 'epci-sg epci-sg--ins' : 'epci-sg epci-sg--del';
					return (
						<span
							key={entry?.id ?? `${o.t}-${idx}`}
							className={className}
							data-epci-suggestion-insert={o.t === 'ins' ? '' : undefined}
							data-epci-suggestion-delete={o.t === 'del' ? '' : undefined}
							role="button"
							tabIndex={0}
							onClick={(e) => entry && onSuggestionClick?.(entry.id, e.currentTarget)}
							onKeyDown={(e) => {
								if (e.key === 'Enter' || e.key === ' ') entry && onSuggestionClick?.(entry.id, e.currentTarget);
							}}
							dangerouslySetInnerHTML={{ __html: inlineToHtml(o.s, doc) }}
						/>
					);
				})}
			</div>
		);
	}

	return (
		<div className="epci-prose-wrap" data-bk={blockId}>
			<ProseField
				blockId={blockId}
				field={field}
				markdown={markdown}
				doc={doc}
				readOnly={readOnly}
				placeholder={placeholder}
				onType={onType}
				registerFocus={registerFocus}
			/>
			{commentOverlay}
		</div>
	);
}