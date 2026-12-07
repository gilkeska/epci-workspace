import type {
	AgentService,
	DisciplineDef,
	EstimateComputation,
	EstimateLine,
	EstimateVersion,
	NormLibrary,
	Proposal,
	UnitDef,
	Vocabularies,
	WorkspaceClient,
} from '@epci/client';
import {
	Badge,
	Button,
	Callout,
	NumberField,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage } from '../errorMessage';

const BLOCK_ORDER: Record<string, number> = {
	engineering: 0,
	inquiry_po: 1,
	supplier_docs: 2,
	as_built: 3,
};

const BLOCK_LABEL: Record<string, string> = {
	engineering: 'Engineering',
	inquiry_po: 'Inquiry / PO',
	supplier_docs: 'Supplier docs',
	as_built: 'As-built',
};

type LineProposal = {
	lineId: string;
	quantity: number;
	quantityMod?: number;
	source: string;
};

function proposalQuantity(change: Proposal['changes'][number]): number | undefined {
	const quantity = change.patch.quantity;
	return typeof quantity === 'number' ? quantity : undefined;
}

function proposalQuantityMod(change: Proposal['changes'][number]): number | undefined {
	const quantityMod = change.patch.quantityMod;
	return typeof quantityMod === 'number' ? quantityMod : undefined;
}

function proposalSource(change: Proposal['changes'][number]): string {
	const source = change.patch.source;
	return typeof source === 'string' ? source : '';
}

function formatNumber(value: number | undefined): string {
	if (value === undefined || value === null) return '—';
	return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function EstimateView({
	client,
	agentService,
	estimateId,
	projectId,
}: {
	client: WorkspaceClient;
	agentService: AgentService | null;
	estimateId: string;
	projectId: string;
}) {
	const [estimate, setEstimate] = useState<EstimateVersion | null>(null);
	const [vocab, setVocab] = useState<Vocabularies | null>(null);
	const [normLibrary, setNormLibrary] = useState<NormLibrary | null>(null);
	const [computation, setComputation] = useState<EstimateComputation | null>(null);
	const [proposals, setProposals] = useState<LineProposal[]>([]);
	const [proposalSteps, setProposalSteps] = useState<string[]>([]);
	const [asking, setAsking] = useState(false);
	const [busyId, setBusyId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [createdDocId, setCreatedDocId] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [est, voc, lib, comp] = await Promise.all([
				client.getEstimate?.(projectId) ?? Promise.reject(new Error('getEstimate is not available')),
				client.getVocabularies(1),
				client.getNormLibrary(1),
				client.computeEstimate?.(estimateId) ?? Promise.resolve(null),
			]);
			setEstimate(est);
			setVocab(voc);
			setNormLibrary(lib);
			setComputation(comp);
		} catch (reason) {
			setError(errorMessage(reason, 'Failed to load the estimate'));
		} finally {
			setLoading(false);
		}
	}, [client, estimateId, projectId]);

	useEffect(() => {
		void load();
	}, [load]);

	const frozen = estimate?.frozen ?? false;

	const activityById = useMemo(() => {
		const map = new Map<string, NonNullable<NormLibrary['activityTypes'][number]>>();
		for (const item of normLibrary?.activityTypes ?? []) map.set(item.id, item);
		return map;
	}, [normLibrary]);

	const disciplineById = useMemo(() => {
		const map = new Map<string, DisciplineDef>();
		for (const item of vocab?.disciplines ?? []) map.set(item.id, item);
		return map;
	}, [vocab]);

	const unitById = useMemo(() => {
		const map = new Map<string, UnitDef>();
		for (const item of vocab?.units ?? []) map.set(item.id, item);
		return map;
	}, [vocab]);

	const hoursByLine = useMemo(() => {
		const map = new Map<string, number>();
		for (const item of computation?.lines ?? []) map.set(item.lineId, item.hours);
		return map;
	}, [computation]);

	const isPercent = useCallback(
		(line: EstimateLine) => activityById.get(line.activityTypeId)?.percentOf !== undefined,
		[activityById],
	);

	const saveAndRecompute = useCallback(
		async (nextLine: EstimateLine) => {
			if (!estimate) return;
			setBusyId(nextLine.id);
			setError(null);
			try {
				const saved = await client.saveEstimateLine?.(estimateId, nextLine);
				const recomputed = await client.computeEstimate?.(estimateId);
				setEstimate((current) =>
					current
						? {
								...current,
								lines: current.lines.map((item) =>
									item.id === (saved?.id ?? nextLine.id) ? (saved ?? nextLine) : item,
								),
							}
						: current,
				);
				if (recomputed) setComputation(recomputed);
			} catch (reason) {
				setError(errorMessage(reason, 'Failed to save the line'));
			} finally {
				setBusyId(null);
			}
		},
		[client, estimate, estimateId],
	);

	const handleQtyChange = useCallback(
		(line: EstimateLine, patch: { quantity?: number; quantityMod?: number }) => {
			if (frozen) return;
			const next: EstimateLine = { ...line };
			if (patch.quantity !== undefined) next.quantity = patch.quantity;
			if (patch.quantityMod !== undefined) next.quantityMod = patch.quantityMod;
			void saveAndRecompute(next);
		},
		[frozen, saveAndRecompute],
	);

	const askAgent = useCallback(async () => {
		if (!agentService) return;
		setAsking(true);
		setError(null);
		setProposalSteps([]);
		try {
			const steps: string[] = [];
			let proposal: Proposal | null = null;
			for await (const event of agentService.run('propose_estimate_quantities', { estimateId, projectId })) {
				if (event.type === 'step') steps.push(event.label);
				if (event.type === 'proposal') proposal = event.proposal;
			}
			setProposalSteps(steps);
			if (proposal && estimate) {
				const next: LineProposal[] = [];
				for (const change of proposal.changes) {
					if (change.objectType !== 'estimate-line') continue;
					const quantity = proposalQuantity(change);
					const quantityMod = proposalQuantityMod(change);
					if (quantity === undefined && quantityMod === undefined) continue;
					const patchLineId = typeof change.patch.lineId === 'string' ? change.patch.lineId : undefined;
					const patchActivity = typeof change.patch.activity === 'string' ? change.patch.activity : undefined;
					const line =
						estimate.lines.find((item) => item.id === change.objectId) ??
						(patchLineId ? estimate.lines.find((item) => item.id === patchLineId) : undefined) ??
						(patchActivity
							? estimate.lines.find((item) => activityById.get(item.activityTypeId)?.name === patchActivity)
							: undefined);
					if (!line) continue;
					next.push({
						lineId: line.id,
						quantity: quantity ?? line.quantity ?? 0,
						...(quantityMod !== undefined ? { quantityMod } : {}),
						source: proposalSource(change),
					});
				}
				setProposals(next);
			}
		} catch (reason) {
			setError(errorMessage(reason, 'The agent failed to propose quantities'));
		} finally {
			setAsking(false);
		}
	}, [agentService, activityById, estimate, estimateId, projectId]);

	const acceptProposal = useCallback(
		async (item: LineProposal) => {
			if (!estimate) return;
			const line = estimate.lines.find((candidate) => candidate.id === item.lineId);
			if (!line) return;
			const saved = await client.saveEstimateLine?.(estimateId, {
				...line,
				quantity: item.quantity,
				...(item.quantityMod !== undefined ? { quantityMod: item.quantityMod } : {}),
			});
			const recomputed = await client.computeEstimate?.(estimateId);
			setEstimate((current) =>
				current
					? {
							...current,
							lines: current.lines.map((candidate) =>
								candidate.id === item.lineId ? (saved ?? { ...line, quantity: item.quantity }) : candidate,
							),
						}
					: current,
			);
			if (recomputed) setComputation(recomputed);
			setProposals((current) => current.filter((entry) => entry.lineId !== item.lineId));
		},
		[client, estimate, estimateId],
	);

	const acceptAllProposals = useCallback(async () => {
		if (!estimate) return;
		const pending = [...proposals];
		for (const item of pending) {
			await acceptProposal(item);
		}
	}, [acceptProposal, estimate, proposals]);

	const freeze = useCallback(async () => {
		setError(null);
		try {
			const next = await client.freezeEstimate?.(estimateId);
			if (next) {
				setEstimate(next);
				const recomputed = await client.computeEstimate?.(estimateId);
				if (recomputed) setComputation(recomputed);
			}
		} catch (reason) {
			setError(errorMessage(reason, 'Failed to freeze the estimate'));
		}
	}, [client, estimateId]);

	const createBasis = useCallback(async () => {
		setError(null);
		try {
			const doc = await client.createEpciDocument(projectId, 'basis-of-estimate', `Basis of estimate — ${estimateId}`);
			setCreatedDocId(doc.id);
		} catch (reason) {
			setError(errorMessage(reason, 'Failed to create the basis of estimate'));
		}
	}, [client, estimateId, projectId]);

	const grouped = useMemo(() => {
		if (!estimate) return [] as { disciplineId: string; blocks: { block: string; lines: EstimateLine[] }[] }[];
		const nonPercent = estimate.lines.filter((line) => !isPercent(line));
		const disciplines = new Map<string, Map<string, EstimateLine[]>>();
		for (const line of nonPercent) {
			const block = activityById.get(line.activityTypeId)?.block ?? 'engineering';
			let blocks = disciplines.get(line.disciplineId);
			if (!blocks) {
				blocks = new Map();
				disciplines.set(line.disciplineId, blocks);
			}
			const rows = blocks.get(block) ?? [];
			rows.push(line);
			blocks.set(block, rows);
		}
		const disciplineOrder = (id: string) => {
			const index = (vocab?.disciplines ?? []).findIndex((item) => item.id === id);
			return index === -1 ? 999 : index;
		};
		return [...disciplines.entries()]
			.sort(([a], [b]) => disciplineOrder(a) - disciplineOrder(b))
			.map(([disciplineId, blocks]) => ({
				disciplineId,
				blocks: [...blocks.entries()]
					.sort(([a], [b]) => (BLOCK_ORDER[a] ?? 99) - (BLOCK_ORDER[b] ?? 99))
					.map(([block, lines]) => ({ block, lines })),
			}));
	}, [activityById, estimate, isPercent, vocab]);

	const percentLines = useMemo(
		() => (estimate ? estimate.lines.filter((line) => isPercent(line)) : []),
		[estimate, isPercent],
	);

	if (loading) {
		return <p className="p-6 text-[color:var(--text-muted)]">Loading estimate…</p>;
	}

	if (!estimate) {
		return (
			<div className="p-6">
				<Callout variant="danger" title="Estimate unavailable">
					{error ?? 'The estimate could not be loaded.'}
				</Callout>
			</div>
		);
	}

	const totalHours = computation?.totalHours ?? 0;
	const proposalByLine = new Map(proposals.map((item) => [item.lineId, item]));

	const renderLineRow = (line: EstimateLine) => {
		const activity = activityById.get(line.activityTypeId);
		const unit = unitById.get(line.unitId);
		const hours = hoursByLine.get(line.id) ?? 0;
		const percentOf = activity?.percentOf;
		const proposal = proposalByLine.get(line.id);
		const readOnly = frozen || busyId === line.id || percentOf !== undefined;
		return (
			<TableRow key={line.id} data-estimate-line={line.id}>
				<TableCell>{activity?.name ?? line.activityTypeId}</TableCell>
				<TableCell>{unit?.label ?? line.unitId}</TableCell>
				<TableCell>{line.mode === 'new' ? 'New' : 'Modification'}</TableCell>
				<TableCell>
					<NumberField
						aria-label={`Quantity new for ${line.id}`}
						size="small"
						value={line.quantity ?? undefined}
						disabled={readOnly}
						onValueChange={(value) => {
							const next = Number(value);
							if (Number.isFinite(next)) handleQtyChange(line, { quantity: next });
						}}
					/>
				</TableCell>
				<TableCell>
					<NumberField
						aria-label={`Quantity modification for ${line.id}`}
						size="small"
						value={line.quantityMod ?? undefined}
						disabled={readOnly}
						onValueChange={(value) => {
							const next = Number(value);
							if (Number.isFinite(next)) handleQtyChange(line, { quantityMod: next });
						}}
					/>
				</TableCell>
				<TableCell>{formatNumber(line.normHours)}</TableCell>
				<TableCell>
					{percentOf ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger
									render={<span className="cursor-help underline decoration-dotted underline-offset-4" />}
								>
									{formatNumber(hours)} h
								</TooltipTrigger>
								<TooltipContent>
									<p>
										{percentOf.percent}% of{' '}
										{percentOf.basis === 'as_built_deliverables'
											? 'as-built deliverables hours'
											: 'total engineering hours'}
									</p>
								</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : (
						`${hours ? hours.toFixed(2) : '0'} h`
					)}
				</TableCell>
				<TableCell>
					{proposal ? (
						<span className="flex flex-col gap-1">
							<span>{proposal.source || 'agent proposal'}</span>
							<span className="flex gap-2">
								<Button
									type="button"
									size="small"
									variant="outline"
									disabled={frozen}
									onClick={() => void acceptProposal(proposal)}
								>
									Accept
								</Button>
							</span>
						</span>
					) : (
						<span className="text-[color:var(--text-muted)]">—</span>
					)}
				</TableCell>
			</TableRow>
		);
	};

	return (
		<TooltipProvider>
			<section aria-label="Estimate" className="flex min-h-0 flex-1 flex-col gap-4 p-6">
				{frozen && (
					<Callout variant="info" title="Estimate frozen">
						Frozen on norm library v{estimate.normLibraryVersion ?? ''}. The grid is read-only.
					</Callout>
				)}
				{createdDocId && (
					<Callout variant="info" title="Basis of estimate created">
						Document {createdDocId} was created.
					</Callout>
				)}
				{error && (
					<Callout variant="danger" title="Something went wrong">
						{error}
					</Callout>
				)}

				<div className="flex flex-wrap items-center gap-3">
					<h2 className="text-lg font-semibold">Estimate {estimate.id}</h2>
					<span className="text-[color:var(--text-muted)]">Total {totalHours.toFixed(2)} h</span>
					{computation &&
						Object.entries(computation.perBlock).map(([block, hours]) => (
							<Badge key={block} variant="outline">
								{BLOCK_LABEL[block] ?? block}: {hours.toFixed(2)} h
							</Badge>
						))}
					<span className="flex-1" />
					<Button
						type="button"
						size="small"
						variant="outline"
						disabled={asking || frozen || !agentService}
						onClick={() => void askAgent()}
					>
						{asking ? 'Asking agent…' : 'Ask agent — fill quantities'}
					</Button>
					{proposals.length > 0 && (
						<Button type="button" size="small" disabled={frozen} onClick={() => void acceptAllProposals()}>
							Accept all ({proposals.length})
						</Button>
					)}
					<Button type="button" size="small" variant="outline" disabled={frozen} onClick={() => void freeze()}>
						Freeze
					</Button>
					<Button type="button" size="small" variant="outline" onClick={() => void createBasis()}>
						Create basis of estimate
					</Button>
				</div>

				{proposalSteps.length > 0 && (
					<ol className="list-disc pl-5 text-sm text-[color:var(--text-muted)]">
						{proposalSteps.map((step) => (
							<li key={step}>{step}</li>
						))}
					</ol>
				)}

				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Activity</TableHead>
							<TableHead>Unit</TableHead>
							<TableHead>Mode</TableHead>
							<TableHead>Qty new</TableHead>
							<TableHead>Qty mod</TableHead>
							<TableHead>Norm</TableHead>
							<TableHead>Hours</TableHead>
							<TableHead>Source</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{grouped.flatMap((group) => [
							<TableRow key={`discipline-${group.disciplineId}`} data-discipline={group.disciplineId}>
								<TableCell colSpan={8}>
									<strong>{disciplineById.get(group.disciplineId)?.name ?? group.disciplineId}</strong>
								</TableCell>
							</TableRow>,
							...group.blocks.flatMap((entry) => [
								<TableRow key={`block-${group.disciplineId}-${entry.block}`} data-block={entry.block}>
									<TableCell colSpan={8}>{BLOCK_LABEL[entry.block] ?? entry.block}</TableCell>
								</TableRow>,
								...entry.lines.map((line) => renderLineRow(line)),
							]),
						])}
						{percentLines.length > 0 && (
							<TableRow key="percent-header" data-percent-header="true">
								<TableCell colSpan={8}>Percent allowances</TableCell>
							</TableRow>
						)}
						{percentLines.map((line) => renderLineRow(line))}
					</TableBody>
				</Table>
			</section>
		</TooltipProvider>
	);
}
