import type { Finding, Proposal, WorkspaceClient } from '@epci/client';
import {
	Badge,
	Button,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Textarea,
} from '@keska/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../errorMessage';

/**
 * Minimal findings surface. The real {@link WorkspaceClient} implements these
 * four methods at runtime, but declares them optional, so the view asks for
 * exactly what it calls and tests pass a local fake.
 */
export interface FindingsClient {
	listFindings: (projectId?: string) => Promise<Finding[]>;
	getProposal: (id: string) => Promise<Proposal>;
	decideProposal: (id: string, decision: 'accept' | 'reject') => Promise<{ proposal: Proposal; finding?: Finding }>;
	dismissFinding: (id: string, reason: string) => Promise<Finding>;
}

function stateTone(state: Finding['state']): 'info' | 'success' | 'neutral' {
	if (state === 'resolved') return 'success';
	if (state === 'dismissed') return 'neutral';
	return 'info';
}

function changeLine(change: Proposal['changes'][number]): string {
	const patch = Object.entries(change.patch)
		.map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
		.join(', ');
	const target = change.objectId ? ` ${change.objectId}` : '';
	return `${change.op} ${change.objectType}${target} — ${patch}`;
}

function placeholderFor(proposal: Proposal): string | null {
	const created = proposal.changes.find((change) => change.objectType === 'deliverable');
	if (!created) return null;
	const kind = typeof created.patch.kind === 'string' ? created.patch.kind : 'deliverable';
	const title = typeof created.patch.title === 'string' ? created.patch.title : proposal.summary;
	return `Created ${kind} placeholder: ${title}.`;
}

export function NeedsAttentionView({
	client,
	projectId,
	monitorLabels,
}: {
	client: FindingsClient;
	projectId?: string;
	/** Monitor display labels (e.g. from company vocab/policy) keyed by monitorId. Raw id is shown when missing. */
	monitorLabels?: Record<string, string>;
}) {
	const [findings, setFindings] = useState<Finding[]>([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [selected, setSelected] = useState<Finding | null>(null);
	const [proposal, setProposal] = useState<Proposal | null>(null);
	const [proposalError, setProposalError] = useState<string | null>(null);
	const [reason, setReason] = useState('');
	const [busy, setBusy] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [result, setResult] = useState<string | null>(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);

	const openFindings = findings.filter((finding) => finding.state === 'open');
	const monitorLabel = useCallback((monitorId: string) => monitorLabels?.[monitorId] ?? monitorId, [monitorLabels]);

	const refresh = useCallback(async () => {
		setLoading(true);
		setLoadError(null);
		try {
			setFindings(await client.listFindings(projectId));
		} catch (failure: unknown) {
			setLoadError(errorMessage(failure, 'Failed to load findings'));
		} finally {
			setLoading(false);
		}
	}, [client, projectId]);

	useEffect(() => {
		void refresh();
	}, [refresh]);

	useEffect(() => {
		setActiveIndex((current) => Math.min(current, Math.max(openFindings.length - 1, 0)));
	}, [openFindings.length]);

	useEffect(() => {
		rowRefs.current[activeIndex]?.focus();
	}, [activeIndex]);

	useEffect(() => {
		setProposal(null);
		setProposalError(null);
		setReason('');
		setActionError(null);
		setResult(null);
		if (!selected?.proposalId) return;
		let cancelled = false;
		void client.getProposal(selected.proposalId).then(
			(next) => {
				if (!cancelled) setProposal(next);
			},
			(failure: unknown) => {
				if (!cancelled) setProposalError(errorMessage(failure, 'Failed to load the suggested action'));
			},
		);
		return () => {
			cancelled = true;
		};
	}, [client, selected]);

	async function decide(decision: 'accept' | 'reject') {
		if (!selected?.proposalId || busy) return;
		setBusy(true);
		setActionError(null);
		try {
			const decided = await client.decideProposal(selected.proposalId, decision);
			setProposal(decided.proposal);
			if (decision === 'accept') {
				const placeholder = placeholderFor(decided.proposal);
				setResult(placeholder ?? 'Suggested action accepted.');
			} else {
				setResult('Suggested action rejected. The finding stays open.');
			}
			const decidedFinding = decided.finding;
			if (decidedFinding) {
				setFindings((current) => current.map((item) => (item.id === decidedFinding.id ? decidedFinding : item)));
			}
			await refresh();
		} catch (failure: unknown) {
			setActionError(errorMessage(failure, 'Failed to decide the suggested action'));
		} finally {
			setBusy(false);
		}
	}

	async function dismiss() {
		const trimmed = reason.trim();
		if (!selected || !trimmed || busy) return;
		setBusy(true);
		setActionError(null);
		try {
			const dismissed = await client.dismissFinding(selected.id, trimmed);
			setFindings((current) => current.map((item) => (item.id === dismissed.id ? dismissed : item)));
			setSelected(null);
			await refresh();
		} catch (failure: unknown) {
			setActionError(errorMessage(failure, 'Failed to dismiss the finding'));
		} finally {
			setBusy(false);
		}
	}

	const decided = proposal != null && proposal.state !== 'pending';

	function moveActive(delta: number) {
		if (openFindings.length === 0) return;
		const next = Math.min(Math.max(activeIndex + delta, 0), openFindings.length - 1);
		setActiveIndex(next);
		if (selected != null) {
			setSelected(openFindings[next] ?? null);
		}
	}

	function onListKeyDown(event: React.KeyboardEvent<HTMLElement>) {
		const target = event.target as HTMLElement | null;
		if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
		const key = event.key.toLowerCase();
		if (key === 'j') {
			event.preventDefault();
			moveActive(1);
		} else if (key === 'k') {
			event.preventDefault();
			moveActive(-1);
		} else if (key === 'e') {
			event.preventDefault();
			const finding = openFindings[activeIndex];
			if (finding) setSelected(finding);
		}
	}

	return (
		<section aria-label="Needs attention" className="flex flex-col gap-4" onKeyDown={onListKeyDown}>
			{loading ? <p className="text-sm text-muted-foreground">Loading findings…</p> : null}
			{loadError ? (
				<p role="alert" className="text-sm text-destructive">
					{loadError}
				</p>
			) : null}
			{!loading && !loadError && openFindings.length === 0 ? (
				<p className="text-sm text-muted-foreground">No open findings.</p>
			) : null}
			{!loading && !loadError && openFindings.length > 0 ? (
				<>
					<p className="text-xs text-muted-foreground">J / K move between findings, E opens the focused finding.</p>
					<Table density="comfortable">
						<TableHeader>
							<TableRow>
								<TableHead>Title</TableHead>
								<TableHead>Monitor</TableHead>
								<TableHead>Objects</TableHead>
								<TableHead>Evidence</TableHead>
								<TableHead>State</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{openFindings.map((finding, index) => (
								<TableRow
									key={finding.id}
									ref={(node) => {
										rowRefs.current[index] = node;
									}}
									tabIndex={0}
									role="button"
									aria-label={`Open finding ${finding.id}`}
									className="cursor-pointer"
									onClick={() => {
										setActiveIndex(index);
										setSelected(finding);
									}}
									onKeyDown={(event) => {
										if (event.key === 'Enter' || event.key === ' ') {
											event.preventDefault();
											setActiveIndex(index);
											setSelected(finding);
										}
									}}
								>
									<TableCell>
										<span className="flex flex-col gap-0.5">
											<span className="font-medium text-foreground">{finding.title}</span>
											<span className="text-xs text-muted-foreground">{finding.id}</span>
										</span>
									</TableCell>
									<TableCell>{monitorLabel(finding.monitorId)}</TableCell>
									<TableCell>
										<span className="flex flex-wrap gap-1.5">
											{finding.objectRefs.map((objectRef) => (
												<Badge key={objectRef} variant="outline" label={objectRef} />
											))}
										</span>
									</TableCell>
									<TableCell>{`${finding.evidence.length} item${finding.evidence.length === 1 ? '' : 's'}`}</TableCell>
									<TableCell>
										<span className="flex flex-wrap gap-1.5">
											<Badge tone={stateTone(finding.state)} variant="outline" label={finding.state} />
										</span>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</>
			) : null}

			<Sheet
				open={selected != null}
				onOpenChange={(open) => {
					if (!open) setSelected(null);
				}}
			>
				<SheetContent side="right">
					{selected ? (
						<>
							<SheetHeader>
								<SheetTitle>{selected.title}</SheetTitle>
								<div className="flex flex-wrap gap-1.5">
									<Badge tone={stateTone(selected.state)} variant="outline" label={selected.state} />
								</div>
								<SheetDescription>{`${monitorLabel(selected.monitorId)} on ${selected.objectRefs.join(', ')}`}</SheetDescription>
							</SheetHeader>
							<div className="flex flex-col gap-4 py-4">
								<section aria-label="Evidence" className="flex flex-col gap-2">
									<h3 className="text-sm font-medium text-foreground">Evidence</h3>
									<ul className="flex flex-col gap-1.5">
										{selected.evidence.map((entry) => (
											<li key={entry} className="text-sm text-muted-foreground">
												<span className="text-foreground">{entry}</span>{' '}
												{selected.objectRefs.map((objectRef) => (
													<a key={objectRef} href={`#${objectRef}`} className="font-medium text-foreground underline">
														{objectRef}
													</a>
												))}
											</li>
										))}
									</ul>
								</section>
								<section aria-label="Suggested action" className="flex flex-col gap-2">
									<h3 className="text-sm font-medium text-foreground">Suggested action</h3>
									{proposalError ? (
										<p role="alert" className="text-sm text-destructive">
											{proposalError}
										</p>
									) : null}
									{!proposalError && !proposal ? (
										<p className="text-sm text-muted-foreground">Loading suggested action…</p>
									) : null}
									{proposal ? (
										<div className="flex flex-col gap-2">
											<p className="text-sm text-muted-foreground">{proposal.summary}</p>
											<ul className="flex flex-col gap-1 font-mono text-xs text-foreground">
												{proposal.changes.map((change) => (
													<li key={JSON.stringify(change)}>
														<span className={change.op === 'create' ? 'text-success' : 'text-destructive'}>
															{changeLine(change)}
														</span>
													</li>
												))}
											</ul>
										</div>
									) : null}
								</section>
								{result ? (
									<p role="status" className="text-sm text-foreground">
										{result}
									</p>
								) : null}
								{actionError ? (
									<p role="alert" className="text-sm text-destructive">
										{actionError}
									</p>
								) : null}
								{!decided ? (
									<div className="flex flex-col gap-3">
										<div className="flex flex-wrap gap-2">
											<Button type="button" disabled={busy || !proposal} onClick={() => void decide('accept')}>
												Accept
											</Button>
											<Button
												type="button"
												variant="outline"
												disabled={busy || !proposal}
												onClick={() => void decide('reject')}
											>
												Reject
											</Button>
										</div>
										<div className="flex flex-col gap-1.5">
											<label htmlFor="needs-attention-dismiss-reason" className="text-sm text-muted-foreground">
												Dismiss with reason
											</label>
											<Textarea
												id="needs-attention-dismiss-reason"
												placeholder="Why is this finding dismissed?"
												value={reason}
												onChange={(event) => setReason(event.target.value)}
											/>
											<Button
												type="button"
												variant="outline"
												disabled={busy || reason.trim().length === 0}
												onClick={() => void dismiss()}
											>
												Dismiss
											</Button>
										</div>
									</div>
								) : null}
							</div>
							<SheetFooter>
								<Button type="button" variant="ghost" onClick={() => setSelected(null)}>
									Close drawer
								</Button>
							</SheetFooter>
						</>
					) : null}
				</SheetContent>
			</Sheet>
		</section>
	);
}
