import { ItemCardGrid } from '@keska/ui';
import { SessionTopicArtifactCard } from './SessionTopicArtifactCard';
import { SESSION_LANDING_TOPICS } from './sessionTopicPrompts';

export function SessionCommonTopics({ onSelectTopic }: { onSelectTopic: (prompt: string) => void }) {
	return (
		<section
			aria-labelledby="epci-session-common-topics-heading"
			className="epci-session-common-topics"
		>
			<header className="epci-session-common-topics__header">
				<h2 className="epci-session-common-topics__heading" id="epci-session-common-topics-heading">
					Common topics
				</h2>
			</header>
			<ItemCardGrid className="epci-session-common-topics__grid">
				{SESSION_LANDING_TOPICS.map((topic) => (
					<SessionTopicArtifactCard key={topic.id} topic={topic} onSelect={onSelectTopic} />
				))}
			</ItemCardGrid>
		</section>
	);
}