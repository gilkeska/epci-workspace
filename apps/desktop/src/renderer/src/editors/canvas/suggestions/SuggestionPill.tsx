import { Icon } from '@keska/ui';

type Props = {
	anchor: DOMRect;
	onAccept: () => void;
	onReject: () => void;
};

export function SuggestionPill({ anchor, onAccept, onReject }: Props) {
	return (
		<div
			className="epci-suggestion-pill"
			style={{
				left: Math.max(8, anchor.left),
				top: Math.max(8, anchor.top - 32),
			}}
		>
			<button type="button" className="ok" title="Accept" aria-label="Accept" onClick={onAccept}>
				<Icon name="Check" size={14} aria-hidden />
			</button>
			<button type="button" title="Reject" aria-label="Reject" onClick={onReject}>
				<Icon name="X" size={14} aria-hidden />
			</button>
		</div>
	);
}