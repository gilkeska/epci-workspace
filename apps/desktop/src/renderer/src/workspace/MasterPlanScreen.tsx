import type { PlanNode, WorkspaceClient } from '@epci/client';
import { EmptyState, KeskaPage, ScrollAreaWide } from '@keska/ui';
import { useState } from 'react';
import { ViewPills } from '../components/ViewPills';
import { AgreementTable, type FrameSummary } from './AgreementTable';
import { ContentChrome } from './contentChrome';
import { QueryState } from './QueryState';
import { ScheduleView } from './ScheduleView';
import { useWorkspaceQuery } from './useWorkspaceQuery';

type PlanView = 'plan' | 'hours' | 'milestones';

export type { FrameSummary };

export function MasterPlanIndex({
	frames,
	projectCounts,
	onOpen,
}: {
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	onOpen: (id: string) => void;
}) {
	return (
		<KeskaPage measure="fluid">
			<ScrollAreaWide contentClassName="mx-auto w-full max-w-6xl">
				<div className="flex flex-col gap-6">
					{frames.length === 0 ? (
						<EmptyState title="No frame agreements yet." />
					) : (
						<AgreementTable frames={frames} projectCounts={projectCounts} onOpen={onOpen} />
					)}
				</div>
			</ScrollAreaWide>
		</KeskaPage>
	);
}

export function MasterPlanScreen({
	client,
	frameAgreementId,
	view = 'plan',
	onViewChange,
}: {
	client: WorkspaceClient;
	frameAgreementId: string;
	view?: PlanView;
	onViewChange?: (view: PlanView) => void;
}) {
	const query = useWorkspaceQuery<PlanNode[]>(
		`master:${frameAgreementId}`,
		() => client.getMasterPlan(frameAgreementId),
		frameAgreementId.length > 0,
	);
	const [localView, setLocalView] = useState<PlanView>(view);
	const currentView = onViewChange ? view : localView;
	const setView = (next: PlanView) => {
		setLocalView(next);
		onViewChange?.(next);
	};

	return (
		<>
			<ContentChrome
				trailing={
					<ViewPills
						value={currentView}
						onChange={setView}
						options={[
							{ value: 'plan', label: 'Master Plan', icon: 'ChartGantt' },
							{ value: 'hours', label: 'Hours', icon: 'Clock' },
							{ value: 'milestones', label: 'Milestones', icon: 'Flag' },
						]}
					/>
				}
			/>
			<QueryState query={query} title="Could not load the plan">
				<ScheduleView
					nodes={query.data ?? []}
					columns={currentView === 'hours' ? 'hours' : 'progress'}
					milestoneOnly={currentView === 'milestones'}
				/>
			</QueryState>
		</>
	);
}
