import type { WorkScope, WorkspaceClient } from '@epci/client';
import { QueryState } from './QueryState';
import { ScheduleView } from './ScheduleView';
import { useWorkspaceQuery } from './useWorkspaceQuery';

export function PlanScreen({ client, scope }: { client: WorkspaceClient; scope: WorkScope }) {
	const query = useWorkspaceQuery(`plan:${scope.kind}:${scope.id}`, () => client.getProjectPlan(scope));
	return (
		<QueryState query={query} title="Could not load the plan">
			<ScheduleView nodes={query.data ?? []} columns="discipline" />
		</QueryState>
	);
}
