import { Button, Callout, IconSpinner } from '@keska/ui';
import type { ReactNode } from 'react';
import type { useWorkspaceQuery } from './useWorkspaceQuery';

type QuerySlice = Pick<ReturnType<typeof useWorkspaceQuery>, 'status' | 'error' | 'retry'>;

function firstProblem(queries: QuerySlice[]): QuerySlice | null {
	const loading = queries.find((query) => query.status === 'loading');
	if (loading) return loading;
	return queries.find((query) => query.status === 'error') ?? null;
}

/** Spinner, the danger callout with Try again, or the loaded children. */
export function QueryState({
	query,
	title,
	children,
}: {
	query: QuerySlice | QuerySlice[];
	title: string;
	children: ReactNode;
}) {
	const pending = firstProblem(Array.isArray(query) ? query : [query]);
	if (!pending) return <div className="epci-arrive flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>;
	if (pending.status === 'loading') {
		return (
			<div className="flex flex-1 items-center justify-center p-6">
				<IconSpinner />
			</div>
		);
	}
	return (
		<div className="p-6">
			<Callout variant="danger" title={title}>
				{pending.error}
				<Button type="button" variant="outline" size="small" className="mt-3" onClick={pending.retry}>
					Try again
				</Button>
			</Callout>
		</div>
	);
}
