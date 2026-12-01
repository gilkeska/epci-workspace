import type { Workflow, WorkspaceClient } from '@epci/client';
import { KCanvas } from '@keska/canvas';
import {
	Button,
	EmptyState,
	Icon,
	ScrollAreaWide,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ViewPills } from '../../components/ViewPills';
import { ContentChrome } from '../contentChrome';
import { QueryState } from '../QueryState';
import { useWorkspaceQuery } from '../useWorkspaceQuery';
import { layoutWorkflow } from '../workflowGraph';

type WorkflowTab = 'flow' | 'visualization' | 'markdown';

export function WorkflowEditor({
	client,
	workflowId,
	onTitle,
}: {
	client: WorkspaceClient;
	workflowId: string;
	onTitle?: (title: string) => void;
}) {
	const query = useWorkspaceQuery(`workflow:${workflowId}`, () => client.getWorkflow(workflowId));
	const [tab, setTab] = useState<WorkflowTab>('flow');
	const workflow = query.data;

	useEffect(() => {
		if (workflow) onTitle?.(workflow.title);
	}, [onTitle, workflow]);

	if (!workflow) {
		return (
			<QueryState query={query} title="Could not load the workflow">
				{null}
			</QueryState>
		);
	}
	const depth = new Map<string, number>();
	for (const step of workflow.steps) {
		depth.set(step.id, step.parentId ? (depth.get(step.parentId) ?? 0) + 1 : 0);
	}
	const body =
		tab === 'visualization' ? (
			<WorkflowCanvas workflow={workflow} />
		) : tab === 'markdown' ? (
			<pre className="m-0 whitespace-pre-wrap text-sm">{workflow.markdown}</pre>
		) : (
			<Flow workflow={workflow} depth={depth} />
		);
	return (
		<QueryState query={query} title="Could not load the workflow">
			<div className="flex h-full min-h-0 flex-col">
				<ContentChrome
					trailing={
						<ViewPills
							value={tab}
							onChange={setTab}
							options={[
								{ value: 'flow', label: 'Flow', icon: 'GitBranch' },
								{ value: 'visualization', label: 'Visualization', icon: 'Waypoints' },
								{ value: 'markdown', label: 'Markdown', icon: 'FileText' },
							]}
						/>
					}
				/>
				{tab === 'visualization' ? (
					<div className="min-h-0 flex-1">{body}</div>
				) : (
					<ScrollAreaWide className="min-h-0 flex-1" contentClassName="flex flex-col gap-4 p-4">
						{body}
					</ScrollAreaWide>
				)}
			</div>
		</QueryState>
	);
}

/** `--background` is bare HSL components, so it has to be wrapped before it is a colour. */
function canvasSurface(element: HTMLElement): number {
	const fallback = 0xf8fafc;
	const probe = document.createElement('span');
	probe.style.backgroundColor = 'hsl(var(--background))';
	element.appendChild(probe);
	const color = getComputedStyle(probe).backgroundColor;
	probe.remove();
	const match = color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/);
	if (!match) return fallback;
	const alpha = match[4] === undefined ? 1 : Number(match[4]);
	if (alpha === 0) return fallback;
	const red = Math.round(Number(match[1]));
	const green = Math.round(Number(match[2]));
	const blue = Math.round(Number(match[3]));
	return (red << 16) + (green << 8) + blue;
}

function WorkflowCanvas({ workflow }: { workflow: Workflow }) {
	const frame = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState({ width: 0, height: 0 });
	const [surface, setSurface] = useState(0xf8fafc);
	const graph = useMemo(() => layoutWorkflow(workflow.steps), [workflow.steps]);
	useEffect(() => {
		const element = frame.current;
		if (!element) return;
		const measure = () => {
			const rect = element.getBoundingClientRect();
			setSurface(canvasSurface(element));
			if (rect.width > 0 && rect.height > 0)
				setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	return (
		<div ref={frame} className="relative min-h-[32rem] flex-1">
			{graph.nodes.length === 0 ? <EmptyState title="This flow has no items yet." /> : null}
			{graph.nodes.length > 0 && size.width > 0 && size.height > 0 ? (
				<div className="absolute inset-0">
					<KCanvas
						nodes={graph.nodes}
						edges={graph.edges}
						width={size.width}
						height={size.height}
						backgroundColor={surface}
						backgroundAlpha={1}
						autoFitContent
						fitPadding={32}
						showFloatingToolbar={false}
						connectionHandleNodeIds={null}
					/>
				</div>
			) : null}
		</div>
	);
}

function Flow({ workflow, depth }: { workflow: Workflow; depth: Map<string, number> }) {
	return (
		<div className="flex flex-col gap-6">
			<section>
				<h2 className="m-0 text-sm font-medium">General</h2>
				<p className="m-0 mt-2 text-sm">
					{workflow.title} — {workflow.description}
				</p>
			</section>
			<FieldTable title="Inputs" rows={workflow.inputs} showType />
			<FieldTable title="Conditions" rows={workflow.conditions} showType={false} />
			<section>
				<h2 className="m-0 mb-2 text-sm font-medium">Flow</h2>
				<Table density="comfortable">
					<TableHeader>
						<TableRow>
							<TableHead>Item</TableHead>
							<TableHead>Type</TableHead>
							<TableHead>Owner</TableHead>
							<TableHead>Repeat for each</TableHead>
							<TableHead>Include when</TableHead>
							<TableHead>Deps</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{workflow.steps.map((step) => (
							<TableRow key={step.id}>
								<TableCell>
									<span style={{ paddingLeft: (depth.get(step.id) ?? 0) * 16 }}>{step.title}</span>
								</TableCell>
								<TableCell>
									<span className="inline-flex items-center gap-2">
										<Icon
											aria-hidden
											name={step.type === 'Activity' ? 'Activity' : step.type === 'Report' ? 'FileText' : 'ListTodo'}
											size={14}
											strokeWidth={1.5}
											className="text-text-muted"
										/>
										{step.type}
									</span>
								</TableCell>
								<TableCell>{step.owner}</TableCell>
								<TableCell>{step.repeatForEach}</TableCell>
								<TableCell>{step.includeWhen}</TableCell>
								<TableCell>{step.deps}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>
		</div>
	);
}

function FieldTable({ title, rows, showType }: { title: string; rows: Workflow['inputs']; showType: boolean }) {
	return (
		<section>
			<div className="mb-2 flex items-center justify-between">
				<h2 className="m-0 text-sm font-medium">{title}</h2>
				<Button type="button" variant="outline" size="small" disabled>
					{title === 'Inputs' ? 'Add input' : 'Add condition'}
				</Button>
			</div>
			<Table density="comfortable">
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						{showType ? <TableHead>Type</TableHead> : null}
						<TableHead>Used by</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((row) => (
						<TableRow key={row.name}>
							<TableCell>{row.name}</TableCell>
							{showType ? <TableCell>{row.type}</TableCell> : null}
							<TableCell>{row.usedBy || '—'}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</section>
	);
}
