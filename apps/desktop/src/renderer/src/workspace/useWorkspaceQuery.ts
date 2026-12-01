import { useEffect, useRef, useState } from 'react';
import { errorMessage } from './errorMessage';

export type QueryStatus = 'loading' | 'error' | 'ready';

/**
 * Loads workspace data once per `key`. The fetcher may close over fresh values;
 * only `key` starts a new request, so a new object identity does not refetch.
 */
export function useWorkspaceQuery<T>(key: string, fetcher: () => Promise<T>, enabled = true) {
	const fetcherRef = useRef(fetcher);
	fetcherRef.current = fetcher;
	const [attempt, setAttempt] = useState(0);
	const [status, setStatus] = useState<QueryStatus>(enabled ? 'loading' : 'ready');
	const [data, setData] = useState<T | null>(null);
	const [error, setError] = useState<string | null>(null);

	// The fetcher is read from a ref. Only the key and a retry start a request.
	// biome-ignore lint/correctness/useExhaustiveDependencies: fetcher identity must not refetch
	useEffect(() => {
		if (!enabled) {
			setStatus('ready');
			setData(null);
			setError(null);
			return;
		}
		let cancelled = false;
		setStatus('loading');
		setError(null);
		void fetcherRef
			.current()
			.then((next) => {
				if (cancelled) return;
				setData(next);
				setStatus('ready');
			})
			.catch((reason: unknown) => {
				if (cancelled) return;
				setStatus('error');
				setError(errorMessage(reason, 'Failed to load'));
			});
		return () => {
			cancelled = true;
		};
	}, [attempt, enabled, key]);

	return {
		status,
		data,
		error,
		retry: () => setAttempt((current) => current + 1),
	};
}
