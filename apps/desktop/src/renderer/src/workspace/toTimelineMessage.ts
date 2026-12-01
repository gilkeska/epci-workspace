import type { ChatMessage } from '@epci/client';
import type { ChatTimelineMessage } from '@keska/chat';

export function toTimelineMessage(message: ChatMessage): ChatTimelineMessage {
	if (message.role === 'user') {
		return {
			id: message.id,
			type: 'user',
			message: message.body,
			timestamp: message.createdAtUnixMs,
		};
	}
	return {
		id: message.id,
		type: 'info',
		message: message.body,
		timestamp: message.createdAtUnixMs,
	};
}
