import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SessionCommonTopics } from './SessionCommonTopics';

describe('SessionCommonTopics', () => {
	it('sends the full prompt when a topic is chosen', () => {
		const onSelectTopic = vi.fn();
		render(<SessionCommonTopics onSelectTopic={onSelectTopic} />);

		expect(screen.getByRole('heading', { name: 'Common topics' })).toBeTruthy();

		fireEvent.click(screen.getByRole('button', { name: /Master plan/i }));

		expect(onSelectTopic).toHaveBeenCalledWith(
			'Summarize what matters on the master plan and flag anything that looks at risk.',
		);
	});
});