import type { Project, WorkflowSummary, WorkspaceClient } from '@epci/client';
import {
	Button,
	EmptyState,
	KeskaPage,
	KeskaSection,
	KeskaSummaryMetric,
	ScrollAreaWide,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import { type ComponentProps, lazy, Suspense, useMemo, useState } from 'react';
import { FilterButton } from '../../components/FilterButton';
import { ObjectTile } from '../../components/ObjectTile';
import { OpenCell } from '../../components/OpenCell';
import { PageHeader } from '../../components/PageHeader';
import { RecordPage } from '../../components/RecordPage';
import { ViewPills } from '../../components/ViewPills';
import { AgreementTable, type FrameSummary } from '../AgreementTable';
import { ContentChrome } from '../contentChrome';
import { CATALOG_ICONS } from '../objectIcons';
import { OverviewGrid, OverviewShortcut } from '../overviewTiles';
import { useWorkspaceQuery } from '../useWorkspaceQuery';
import { CatalogTable } from './CatalogTable';
import { CompanyWizardView } from './CompanyWizardView';
import { CATALOG_PAGES, type CatalogPage } from './catalog';

const WorkflowStudio = lazy(() =>
	import('@platform/klibtemplates/workflows/WorkflowStudio').then((mod) => ({ default: mod.WorkflowStudio })),
);

type CompanyPage = 'overview' | 'frames' | 'workflows' | CatalogPage;

const COMPANY_VIEWS: { value: CompanyPage; label: string; icon: string }[] = [
	{ value: 'overview', label: 'Overview', icon: 'LayoutDashboard' },
	{ value: 'frames', label: 'Agreements', icon: CATALOG_ICONS.frame },
	{ value: 'workflows', label: 'Workflows', icon: 'Workflow' },
	...CATALOG_PAGES,
];

export function isCompanyPage(view: string): view is CompanyPage {
	return COMPANY_VIEWS.some((item) => item.value === view);
}

function isCatalogPage(page: CompanyPage): page is CatalogPage {
	return CATALOG_PAGES.some((item) => item.value === page);
}

export function CompanyScreen({
	client,
	projects = [],
	frames = [],
	projectCounts,
	page = 'overview',
	workflowId = null,
	onPageChange,
	onOpenWorkflow,
	// biome-ignore lint/correctness/noUnusedFunctionParameters: kept for the caller's API
	onWorkflowTitle,
	onOpenFrame,
}: {
	client: WorkspaceClient;
	projects?: Project[];
	frames?: FrameSummary[];
	projectCounts?: Record<string, number>;
	page?: CompanyPage;
	workflowId?: string | null;
	onPageChange?: (page: CompanyPage) => void;
	onOpenWorkflow?: (id: string | null) => void;
	onWorkflowTitle?: (title: string) => void;
	onOpenFrame?: (id: string) => void;
}) {
	const [localPage, setLocalPage] = useState<CompanyPage>('overview');
	const [localWorkflow, setLocalWorkflow] = useState<string | null>(null);
	const workflowsQuery = useWorkspaceQuery('company:workflows', () => client.listWorkflows());
	const workflows = workflowsQuery.data ?? [];
	const activePage = onPageChange ? page : localPage;
	const openWorkflow = onOpenWorkflow ? workflowId : localWorkflow;
	const counts = useMemo(() => projectCounts ?? countProjects(projects), [projectCounts, projects]);
	const setPage = (next: CompanyPage) => {
		setLocalPage(next);
		onPageChange?.(next);
	};
	const setOpenWorkflow = (id: string | null) => {
		setLocalWorkflow(id);
		onOpenWorkflow?.(id);
	};
	const [showWizard, setShowWizard] = useState(false);
	/** The workspace client declares the wizard's import/publish methods optional; guard each call here. */
	const wizardClient = useMemo<ComponentProps<typeof CompanyWizardView>['client']>(
		() => ({
			getVocabularies: (version) => client.getVocabularies(version),
			listEpciUsers: () => client.listEpciUsers(),
			mapTerm: (id, kind) => client.mapTerm(id, kind),
			importCompanyData: (source) =>
				client.importCompanyData?.(source) ?? Promise.reject(new Error('importCompanyData is not available')),
			publishCompanyData: (note) =>
				client.publishCompanyData?.(note) ?? Promise.reject(new Error('publishCompanyData is not available')),
		}),
		[client],
	);

	if (showWizard) {
		return (
			<div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
				<div>
					<Button type="button" variant="outline" size="small" onClick={() => setShowWizard(false)}>
						Back to company
					</Button>
				</div>
				<CompanyWizardView client={wizardClient} />
			</div>
		);
	}
	if (openWorkflow) {
		return (
			<div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
				<div>
					<Button type="button" variant="outline" size="small" onClick={() => setOpenWorkflow(null)}>
						Back to workflows
					</Button>
				</div>
				<Suspense fallback={null}>
					<WorkflowStudio />
				</Suspense>
			</div>
		);
	}
	return (
		<>
			<ContentChrome trailing={<ViewPills value={activePage} onChange={setPage} options={COMPANY_VIEWS} />} />
			{activePage === 'frames' ? (
				<FrameTable frames={frames} projectCounts={counts} onOpen={(id) => onOpenFrame?.(id)} />
			) : activePage === 'workflows' ? (
				<WorkflowTable workflows={workflows} onOpen={setOpenWorkflow} />
			) : isCatalogPage(activePage) ? (
				<CatalogTable client={client} kind={activePage} />
			) : (
				<CompanyOverview
					frames={frames.length}
					projects={projects.length}
					workflows={workflows.length}
					onOpen={setPage}
					onOpenWizard={() => setShowWizard(true)}
				/>
			)}
		</>
	);
}

function countProjects(projects: Project[]): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const project of projects) {
		if (!project.frameAgreementId) continue;
		counts[project.frameAgreementId] = (counts[project.frameAgreementId] ?? 0) + 1;
	}
	return counts;
}

function CompanyOverview({
	frames,
	projects,
	workflows,
	onOpen,
	onOpenWizard,
}: {
	frames: number;
	projects: number;
	workflows: number;
	onOpen: (page: CompanyPage) => void;
	onOpenWizard?: () => void;
}) {
	return (
		<KeskaPage measure="fluid">
			<ScrollAreaWide contentClassName="mx-auto flex w-full max-w-6xl flex-col gap-6">
				<div className="flex flex-col gap-3">
					<PageHeader title="Company" subtitle="Frame agreements, workflows, and the catalogs the company shares." />
					{onOpenWizard ? (
						<div>
							<Button type="button" variant="outline" size="small" onClick={onOpenWizard}>
								Company data onboarding
							</Button>
						</div>
					) : null}
				</div>
				<KeskaSection title="At a glance" index={0}>
					<OverviewGrid>
						<KeskaSummaryMetric label="Frame agreements" value={String(frames)} index={0} />
						<KeskaSummaryMetric label="Projects" value={String(projects)} index={1} />
						<KeskaSummaryMetric label="Workflows" value={String(workflows)} hint="Templates" index={2} />
					</OverviewGrid>
				</KeskaSection>
				<KeskaSection title="Open" index={1}>
					<OverviewGrid>
						<OverviewShortcut
							icon={CATALOG_ICONS.frame}
							title="Agreements"
							detail={frames === 1 ? '1 agreement' : `${frames} agreements`}
							onClick={() => onOpen('frames')}
						/>
						<OverviewShortcut
							icon="Workflow"
							title="Workflows"
							detail={workflows === 1 ? '1 template' : `${workflows} templates`}
							onClick={() => onOpen('workflows')}
						/>
						{CATALOG_PAGES.map((catalog) => (
							<OverviewShortcut
								key={catalog.value}
								icon={catalog.icon}
								title={catalog.label}
								detail="Shared catalog"
								onClick={() => onOpen(catalog.value)}
							/>
						))}
					</OverviewGrid>
				</KeskaSection>
			</ScrollAreaWide>
		</KeskaPage>
	);
}

function FrameTable({
	frames,
	projectCounts,
	onOpen,
}: {
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	onOpen: (id: string) => void;
}) {
	const [selected, setSelected] = useState<Set<string>>(() => new Set());
	const options = [...new Set(frames.map((frame) => frame.agreementNumber).filter(Boolean))];
	const visible = selected.size === 0 ? frames : frames.filter((frame) => selected.has(frame.agreementNumber));
	if (frames.length === 0) {
		return (
			<KeskaPage measure="fluid">
				<EmptyState title="No frame agreements yet." />
			</KeskaPage>
		);
	}
	return (
		<RecordPage
			toolbar={<FilterButton label="Agreement" options={options} selected={selected} onChange={setSelected} />}
		>
			<AgreementTable frames={visible} projectCounts={projectCounts} onOpen={onOpen} fill />
		</RecordPage>
	);
}

function WorkflowTable({ workflows, onOpen }: { workflows: WorkflowSummary[]; onOpen: (id: string) => void }) {
	const [selected, setSelected] = useState<Set<string>>(() => new Set());
	const options = [...new Set(workflows.map((workflow) => workflow.objectType).filter(Boolean))];
	const visible = selected.size === 0 ? workflows : workflows.filter((workflow) => selected.has(workflow.objectType));
	if (workflows.length === 0) {
		return (
			<KeskaPage measure="fluid">
				<EmptyState title="No workflow templates yet." />
			</KeskaPage>
		);
	}
	return (
		<RecordPage
			toolbar={<FilterButton label="Applies to" options={options} selected={selected} onChange={setSelected} />}
		>
			<Table density="comfortable" fill>
				<TableHeader>
					<TableRow>
						<TableHead>Template</TableHead>
						<TableHead>Applies to</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{visible.map((workflow) => (
						<TableRow key={workflow.id} onClick={() => onOpen(workflow.id)}>
							<TableCell>
								<span className="inline-flex items-center gap-2">
									<ObjectTile name="Workflow" />
									<OpenCell label={workflow.title} onOpen={() => onOpen(workflow.id)} />
								</span>
							</TableCell>
							<TableCell>{workflow.objectType}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</RecordPage>
	);
}
