import type { EpciProject, LibraryRecord, WorkspaceClient } from '@epci/client';
import {
	Badge,
	Button,
	EmptyState,
	KeskaPage,
	KeskaSection,
	ScrollAreaWide,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import { useMemo, useState } from 'react';
import { ObjectTile } from '../../components/ObjectTile';
import { PageHeader } from '../../components/PageHeader';
import { formatWhen } from '../format';
import { QueryState } from '../QueryState';
import { statusTone } from '../recordMarks';
import { useWorkspaceQuery } from '../useWorkspaceQuery';
import { NewProjectDialog, PinnedCompanyDataChip } from './NewProjectDialog';

type WorkScopeRef = { kind: 'project' | 'phase'; id: string };

export function OverviewScreen({
	client,
	scope,
	agreementTitle,
	companyDataVersion,
	onCreatedProject,
}: {
	client: WorkspaceClient;
	scope: WorkScopeRef;
	/** Frame agreement this project sits under. */
	agreementTitle?: string;
	/** Company-data version the project is pinned to, when known. */
	companyDataVersion?: number;
	/** Fires when a project is created from a template via the New project host. */
	onCreatedProject?: (project: EpciProject) => void;
}) {
	const planQuery = useWorkspaceQuery(`overview-plan:${scope.kind}:${scope.id}`, () => client.getProjectPlan(scope));
	const documentsQuery = useWorkspaceQuery(`overview-documents:${scope.kind}:${scope.id}`, () =>
		client.listLibraryRecords(scope, 'document'),
	);
	const plan = planQuery.data ?? [];
	const documents = (documentsQuery.data ?? []).filter(
		(record): record is Extract<LibraryRecord, { type: 'document' }> => record.type === 'document',
	);
	const subject = useMemo(() => {
		if (scope.kind === 'phase') return plan.find((node) => node.kind === 'phase' && node.phaseId === scope.id);
		return plan.find((node) => node.kind === 'project' && node.projectId === scope.id);
	}, [plan, scope.id, scope.kind]);
	const milestones = useMemo(
		() =>
			plan
				.filter((node) => node.kind === 'milestone')
				.sort((a, b) => a.endDate.localeCompare(b.endDate))
				.slice(0, 3),
		[plan],
	);
	const delayed = useMemo(() => {
		const today = Date.now();
		return plan
			.filter((node) => node.kind === 'activity' && node.actualPercent < 100)
			.filter((node) => node.plannedPercent - node.actualPercent >= 10 || Date.parse(node.endDate) < today)
			.sort(
				(a, b) =>
					b.plannedPercent - b.actualPercent - (a.plannedPercent - a.actualPercent) ||
					a.endDate.localeCompare(b.endDate),
			)
			.slice(0, 3);
	}, [plan]);
	const facts = subject
		? [
				agreementTitle ? { label: 'Agreement', value: agreementTitle } : null,
				subject.assignee ? { label: 'Lead', value: subject.assignee } : null,
			].flatMap((item) => (item ? [item] : []))
		: [];

	return (
		<QueryState query={[planQuery, documentsQuery]} title="Could not load the overview">
			<KeskaPage measure="fluid">
				<ScrollAreaWide contentClassName="mx-auto w-full max-w-6xl">
					<div className="flex flex-col gap-6">
						<div>
							<PageHeader title="Overview" />
							{companyDataVersion !== undefined ? (
								<div className="mt-3">
									<PinnedCompanyDataChip version={companyDataVersion} />
								</div>
							) : null}
							{facts.length > 0 ? (
								<dl className="mt-4 flex w-full gap-8">
									{facts.map((item) => (
										<div key={item.label} className="min-w-0 flex-1">
											<dt className="text-xs text-text-muted">{item.label}</dt>
											<dd className="m-0 mt-0.5 text-sm text-text-primary">{item.value}</dd>
										</div>
									))}
								</dl>
							) : null}
							{scope.kind === 'project' && onCreatedProject ? (
								<div className="mt-4">
									<NewProjectHost client={client} onCreated={onCreatedProject} />
								</div>
							) : null}
						</div>
						<div className="grid gap-6 md:grid-cols-2">
							<section>
								<h2 className="m-0 mb-3 text-xs font-medium uppercase tracking-wide text-text-muted">Coming up</h2>
								{milestones.length > 0 ? (
									<ul className="m-0 flex list-none flex-col gap-2 p-0">
										{milestones.map((node) => (
											<li key={node.id} className="flex min-w-0 items-center gap-2 text-sm">
												<ObjectTile name="Flag" />
												<span className="min-w-0 flex-1 truncate text-text-primary">{node.title}</span>
												<span className="shrink-0 text-xs tabular-nums text-text-muted">
													{formatWhen(node.endDate)}
												</span>
											</li>
										))}
									</ul>
								) : (
									<p className="m-0 text-sm text-text-muted">Nothing coming up.</p>
								)}
							</section>
							<section>
								<h2 className="m-0 mb-3 text-xs font-medium uppercase tracking-wide text-text-muted">Need attention</h2>
								{delayed.length > 0 ? (
									<ul className="m-0 flex list-none flex-col gap-2 p-0">
										{delayed.map((node) => (
											<li key={node.id} className="flex min-w-0 items-center gap-2 text-sm">
												<ObjectTile name="TriangleAlert" />
												<span className="min-w-0 flex-1 truncate text-text-primary">{node.title}</span>
												<span className="shrink-0 text-xs tabular-nums text-text-muted">
													{formatWhen(node.endDate)}
												</span>
											</li>
										))}
									</ul>
								) : (
									<p className="m-0 text-sm text-text-muted">Nothing is delayed.</p>
								)}
							</section>
						</div>
						<KeskaSection title="Documents" index={0}>
							{documents.length > 0 ? (
								<Table density="comfortable">
									<TableHeader>
										<TableRow>
											<TableHead>Document</TableHead>
											<TableHead>Title</TableHead>
											<TableHead>Status</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{documents.map((document) => (
											<TableRow key={document.id}>
												<TableCell>{document.docId || '—'}</TableCell>
												<TableCell>{document.title}</TableCell>
												<TableCell>
													{document.status ? <Badge tone={statusTone(document.status)} label={document.status} /> : '—'}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							) : (
								<EmptyState title="No documents yet." />
							)}
						</KeskaSection>
					</div>
				</ScrollAreaWide>
			</KeskaPage>
		</QueryState>
	);
}

/** Project-home host: the New project button opening the dialog. */
function NewProjectHost({ client, onCreated }: { client: WorkspaceClient; onCreated: (project: EpciProject) => void }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button type="button" variant="outline" size="small" onClick={() => setOpen(true)}>
				New project
			</Button>
			<NewProjectDialog open={open} client={client} onOpenChange={setOpen} onCreated={onCreated} />
		</>
	);
}
