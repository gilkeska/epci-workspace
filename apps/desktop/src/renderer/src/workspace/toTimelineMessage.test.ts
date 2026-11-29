import { describe, expect, it } from 'vitest';
import { toTimelineMessage } from './toTimelineMessage';

describe('toTimelineMessage', () => {
	it('maps user messages', () => {
		expect(
			toTimelineMessage({
				id: 'm1',
				threadId: 't1',
				role: 'user',
				body: 'Hello',
				createdAtUnixMs: 100,
			}),
		).toEqual({
			id: 'm1',
			type: 'user',
			message: 'Hello',
			timestamp: 100,
		});
	});

	it('maps assistant messages to info', () => {
		expect(
			toTimelineMessage({
				id: 'm2',
				threadId: 't1',
				role: 'assistant',
				body: 'Hi there',
				createdAtUnixMs: 200,
			}),
		).toEqual({
			id: 'm2',
			type: 'info',
			message: 'Hi there',
			timestamp: 200,
		});
	});
});
