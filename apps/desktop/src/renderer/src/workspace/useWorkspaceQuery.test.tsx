import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useWorkspaceQuery } from './useWorkspaceQuery';

function Probe({ keyName, fetcher }: { keyName: string; fetcher: () => Promise<string> }) {
	const query = useWorkspaceQuery(keyName, fetcher);
	return (
		<div>
			<span>{query.status}</span>
			<span>{query.data ?? ''}</span>
			<span>{query.error ?? ''}</span>
			<button type="button" onClick={query.retry}>
				Try again
			</button>
		</div>
	);
}

describe('useWorkspaceQuery', () => {
	it('loads, reports an error, and retries without refetching a stable key', async () => {
		const fetcher = vi
			.fn<() => Promise<string>>()
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValueOnce('loaded');
		const { rerender } = render(<Probe keyName="same" fetcher={fetcher} />);
		expect(await screen.findByText('offline')).toBeTruthy();
		expect(fetcher).toHaveBeenCalledTimes(1);

		rerender(<Probe keyName="same" fetcher={fetcher} />);
		expect(fetcher).toHaveBeenCalledTimes(1);

		fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
		await waitFor(() => {
			expect(screen.getByText('loaded')).toBeTruthy();
		});
		expect(fetcher).toHaveBeenCalledTimes(2);
	});
});
