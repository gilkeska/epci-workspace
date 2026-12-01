import { Icon } from '@keska/ui';
import type { SessionCommonTopic } from './sessionTopicPrompts';

export function SessionTopicArtifactCard({
	topic,
	onSelect,
}: {
	topic: SessionCommonTopic;
	onSelect: (prompt: string) => void;
}) {
	return (
		<button
			type="button"
			className="epci-session-topic-card keska-focus-ring"
			aria-label={`${topic.title}. ${topic.summary}`}
			onClick={() => onSelect(topic.prompt)}
		>
			<div className="epci-session-topic-card__preview">
				<div className="epci-session-topic-card__frame" aria-hidden>
					<Icon name={topic.icon} size={30} strokeWidth={1.35} />
				</div>
			</div>
			<div className="epci-session-topic-card__footer">
				<span className="epci-session-topic-card__title">{topic.title}</span>
				<span className="epci-session-topic-card__summary">{topic.summary}</span>
			</div>
		</button>
	);
}