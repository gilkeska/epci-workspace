import type {
	AgentService,
	CompanyData,
	CompanyImportSession,
	Proposal,
	User,
	Vocabularies,
	WorkspaceClient,
} from '@epci/client';
import { createAgentService } from '@epci/client';
import { Button, Callout } from '@keska/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

type WizardClient = Pick<WorkspaceClient, 'getVocabularies' | 'listEpciUsers' | 'mapTerm'> & {
	importCompanyData: NonNullable<WorkspaceClient['importCompanyData']>;
	publishCompanyData: NonNullable<WorkspaceClient['publishCompanyData']>;
	/** Parks a term so it publishes with the company data (guide, don't gate). */
	parkTerm?: (id: string, parked: boolean) => Promise<Vocabularies>;
};

export const WIZARD_STEPS = [
	'Bring what exists',
	'Agent proposes',
	'Map to kinds',
	'Approve in batches',
	'Dry run and publish',
] as const;

type FamilyId = 'vocab' | 'norm' | 'workflows';

const FAMILIES: { id: FamilyId; label: string; objectTypes: string[] }[] = [
	{ id: 'vocab', label: 'Vocabulary', objectTypes: ['vocabulary'] },
	{ id: 'norm', label: 'Norm library', objectTypes: ['norm-library'] },
	{ id: 'workflows', label: 'Workflows', objectTypes: ['workflow'] },
];

function familyFor(change: Proposal['changes'][number]): FamilyId | null {
	for (const family of FAMILIES) {
		if (family.objectTypes.includes(change.objectType)) return family.id;
	}
	return null;
}

function errorText(reason: unknown, fallback: string): string {
	return reason instanceof Error && reason.message ? reason.message : fallback;
}

function splitDelta(label: string): { before: string; after: string } {
	const parts = label.split('->').map((part) => part.trim());
	if (parts.length === 2 && parts[0] && parts[1]) return { before: parts[0], after: parts[1] };
	return { before: label, after: 'updated' };
}

export function CompanyWizardView({
	client,
	agentService: agentServiceProp,
	onPublished,
}: {
	client: WizardClient;
	agentService?: AgentService;
	onPublished?: (data: CompanyData) => void;
}) {
	const [step, setStep] = useState(0);
	const [session, setSession] = useState<CompanyImportSession | null>(null);
	const [vocab, setVocab] = useState<Vocabularies | null>(null);
	const [vocabError, setVocabError] = useState<string | null>(null);
	const [vocabLoading, setVocabLoading] = useState(false);
	const [agentSteps, setAgentSteps] = useState<string[]>([]);
	const [proposal, setProposal] = useState<Proposal | null>(null);
	const [reviewed, setReviewed] = useState<Set<FamilyId>>(new Set());
	const [users, setUsers] = useState<User[]>([]);
	const [approverId, setApproverId] = useState('');
	const [approved, setApproved] = useState<Set<FamilyId>>(new Set());
	const [dryAccepted, setDryAccepted] = useState<Set<string>>(new Set());
	const [note, setNote] = useState('');
	const [published, setPublished] = useState<CompanyData | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const defaultAgentService = useMemo(() => createAgentService({ delayMs: 0 }), []);
	const agentService = agentServiceProp ?? defaultAgentService;

	const unmapped = vocab?.unmapped ?? [];
	const parkedTerms = unmapped.filter((term) => term.parked);
	const parkedIds = vocab ? parkedTerms.map((term) => term.id) : (session?.parkedIds ?? []);
	// Only unparked unmapped terms count as remaining: parked terms are
	// usable and listed under Needs attention, so publishing is allowed once
	// zero unparked terms remain. The wizard itself never blocks on them.
	const remainingCount = vocab
		? unmapped.filter((term) => !term.parked).length
		: Math.max(0, (session?.unmappedCount ?? 0) - parkedIds.length);
	const canPublish = remainingCount === 0;

	const familyChanges = useMemo(() => {
		const map = new Map<FamilyId, Proposal['changes']>();
		for (const family of FAMILIES) map.set(family.id, []);
		if (proposal) {
			for (const change of proposal.changes) {
				const family = familyFor(change);
				if (family) map.get(family)?.push(change);
			}
		}
		return map;
	}, [proposal]);

	const dryRunRows = useMemo(() => {
		if (!session) return [];
		return session.deltas.slice(0, 2).map((delta) => ({
			id: delta.id,
			label: delta.label,
			detail: delta.detail,
			...splitDelta(delta.label),
		}));
	}, [session]);

	const loadVocab = useCallback(async () => {
		setVocabLoading(true);
		setVocabError(null);
		try {
			const next = await client.getVocabularies(0);
			setVocab(next);
		} catch (reason) {
			setVocab(null);
			setVocabError(errorText(reason, 'Could not load vocabularies'));
		} finally {
			setVocabLoading(false);
		}
	}, [client]);

	const loadUsers = useCallback(async () => {
		try {
			const next = await client.listEpciUsers();
			setUsers(next);
			setApproverId((current) => current || next[0]?.id || '');
		} catch (reason) {
			setError(errorText(reason, 'Could not load approvers'));
		}
	}, [client]);

	useEffect(() => {
		if (step === 2 && !vocab && !vocabLoading) void loadVocab();
	}, [step, vocab, vocabLoading, loadVocab]);

	useEffect(() => {
		if (step >= 3) void loadUsers();
	}, [step, loadUsers]);

	async function importSampleWorkbook() {
		setBusy('import');
		setError(null);
		try {
			const next = await client.importCompanyData('sample');
			setSession(next);
		} catch (reason) {
			setError(errorText(reason, 'Import failed'));
		} finally {
			setBusy(null);
		}
	}

	async function runAgent() {
		setBusy('agent');
		setError(null);
		setAgentSteps([]);
		setProposal(null);
		try {
			for await (const event of agentService.run('propose_company_data', {
				deltas: session?.deltas ?? [],
			})) {
				if (event.type === 'step') {
					setAgentSteps((current) => [...current, event.label]);
				} else {
					setProposal(event.proposal);
				}
			}
		} catch (reason) {
			setError(errorText(reason, 'Agent run failed'));
		} finally {
			setBusy(null);
		}
	}

	async function acceptSuggestion(id: string, kind: string) {
		setBusy(id);
		setError(null);
		try {
			const next = await client.mapTerm(id, kind);
			setVocab(next);
		} catch (reason) {
			setError(errorText(reason, 'Could not map term'));
		} finally {
			setBusy(null);
		}
	}

	async function decideLater(id: string) {
		setBusy(id);
		setError(null);
		try {
			if (client.parkTerm) {
				const next = await client.parkTerm(id, true);
				setVocab(next);
			} else if (vocab) {
				setVocab({
					...vocab,
					unmapped: vocab.unmapped.map((term) => (term.id === id ? { ...term, parked: true } : term)),
				});
			}
		} catch (reason) {
			setError(errorText(reason, 'Could not park term — try again, or map it now'));
		} finally {
			setBusy(null);
		}
	}

	async function decideNow(id: string) {
		setBusy(id);
		setError(null);
		try {
			if (client.parkTerm) {
				const next = await client.parkTerm(id, false);
				setVocab(next);
			} else if (vocab) {
				setVocab({
					...vocab,
					unmapped: vocab.unmapped.map((term) => (term.id === id ? { ...term, parked: false } : term)),
				});
			}
		} catch (reason) {
			setError(errorText(reason, 'Could not unpark term — try again'));
		} finally {
			setBusy(null);
		}
	}

	async function publishNow() {
		setBusy('publish');
		setError(null);
		try {
			const approver = users.find((user) => user.id === approverId);
			const publishNote = note.trim() || `${approver?.name ?? 'Approver'} approved company data`;
			const data = await client.publishCompanyData(publishNote);
			setPublished(data);
			onPublished?.(data);
		} catch (reason) {
			setError(errorText(reason, 'Publish failed'));
		} finally {
			setBusy(null);
		}
	}

	function toggle<T>(setter: React.Dispatch<React.SetStateAction<Set<T>>>, value: T) {
		setter((current) => {
			const next = new Set(current);
			if (next.has(value)) next.delete(value);
			else next.add(value);
			return next;
		});
	}

	function canProceed(index: number): boolean {
		switch (index) {
			case 0:
				return session !== null;
			case 1:
				return proposal !== null && FAMILIES.every((family) => reviewed.has(family.id));
			case 2:
				// Guide, don't gate: once the terms are loaded the wizard never
				// blocks on unmapped terms — park them or leave the count and
				// continue. Only the loading state waits (nothing to decide yet).
				return vocab !== null || vocabError !== null;
			case 3:
				return approverId !== '' && FAMILIES.every((family) => approved.has(family.id));
			case 4:
				return dryRunRows.every((row) => dryAccepted.has(row.id));
			default:
				return false;
		}
	}

	function next() {
		if (canProceed(step) && step < WIZARD_STEPS.length - 1) setStep((current) => current + 1);
	}

	function back() {
		if (step > 0) setStep((current) => current - 1);
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-6">
			<ol aria-label="Company data onboarding steps" className="flex flex-wrap gap-2 text-sm">
				{WIZARD_STEPS.map((label, index) => (
					<li
						key={label}
						aria-current={step === index ? 'step' : undefined}
						className={
							step === index
								? 'rounded-md border border-border bg-background px-3 py-1 text-foreground'
								: step > index
									? 'rounded-md px-3 py-1 text-foreground'
									: 'rounded-md px-3 py-1 text-text-muted'
						}
					>
						{index + 1}. {label}
					</li>
				))}
			</ol>

			{session || vocab ? (
				<p className="text-sm text-text-muted" aria-live="polite">
					{remainingCount > 0
						? `${remainingCount} left to map or park`
						: 'All terms mapped or parked — you can publish.'}
				</p>
			) : null}

			{error ? (
				<Callout variant="danger" title="Something went wrong">
					{error}
				</Callout>
			) : null}

			{step === 0 ? (
				<section aria-label="Bring what exists" className="flex flex-col gap-4">
					<p className="text-sm text-text-muted">
						Start from the workbook the company already has. Importing stages the deltas; nothing is published yet.
					</p>
					<div>
						<Button type="button" onClick={() => void importSampleWorkbook()} disabled={busy === 'import'}>
							{busy === 'import' ? 'Importing…' : 'Use sample workbook'}
						</Button>
					</div>
					{session ? (
						<ul className="flex flex-col gap-2">
							{session.deltas.map((delta) => (
								<li key={delta.id} className="flex items-center justify-between gap-3 text-sm">
									<span className="min-w-0 text-foreground">{delta.label}</span>
									<span className="shrink-0 text-text-muted">{delta.kind}</span>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-text-muted">No workbook imported yet.</p>
					)}
				</section>
			) : null}

			{step === 1 ? (
				<section aria-label="Agent proposes" className="flex flex-col gap-4">
					<div>
						<Button type="button" onClick={() => void runAgent()} disabled={busy === 'agent' || !session}>
							{busy === 'agent' ? 'Running…' : 'Run agent proposal'}
						</Button>
					</div>
					{agentSteps.length > 0 ? (
						<ul aria-label="Agent steps" className="flex flex-col gap-2">
							{agentSteps.map((label) => (
								<li key={label} className="text-sm text-text-muted">
									{label}
								</li>
							))}
						</ul>
					) : null}
					{proposal ? (
						<div className="flex flex-col gap-3">
							<p className="text-sm text-foreground">{proposal.summary}</p>
							<div className="grid gap-3 md:grid-cols-3">
								{FAMILIES.map((family) => {
									const changes = familyChanges.get(family.id) ?? [];
									const isReviewed = reviewed.has(family.id);
									return (
										<div
											key={family.id}
											className="flex flex-col gap-2 rounded-md border border-border bg-background p-3"
										>
											<span className="text-sm font-medium text-foreground">{family.label}</span>
											<ul className="flex flex-col gap-1">
												{changes.map((change) => (
													<li
														key={`${change.objectType}:${change.op}:${String(change.objectId ?? 'new')}`}
														className="text-sm text-text-muted"
													>
														{change.op} {change.objectType}
													</li>
												))}
											</ul>
											<div>
												<Button
													type="button"
													variant="outline"
													size="small"
													disabled={isReviewed}
													onClick={() => toggle(setReviewed, family.id)}
												>
													{isReviewed ? 'Reviewed' : `Review ${family.label.toLowerCase()}`}
												</Button>
											</div>
										</div>
									);
								})}
							</div>
						</div>
					) : (
						<p className="text-sm text-text-muted">No proposal yet.</p>
					)}
				</section>
			) : null}

			{step === 2 ? (
				<section aria-label="Map to kinds" className="flex flex-col gap-4">
					{remainingCount > 0 ? (
						<Callout variant="warning" title="Not finished yet">
							{remainingCount} left to map or park — you can keep going anyway. Parked terms stay usable and are listed
							under Needs attention. Map them, or choose Decide later and finish the rest in a later pass.
						</Callout>
					) : parkedTerms.length > 0 ? (
						<p className="text-sm text-text-muted">
							All terms mapped or parked. {parkedTerms.length}{' '}
							{parkedTerms.length === 1 ? 'parked term stays' : 'parked terms stay'} usable and appear under Needs
							attention.
						</p>
					) : (
						<p className="text-sm text-text-muted">All terms are mapped. You can continue.</p>
					)}
					{vocabError ? (
						<Callout variant="danger" title="Could not load vocabularies">
							{vocabError}
						</Callout>
					) : null}
					{vocabLoading || (!vocab && !vocabError) ? (
						<p className="text-sm text-text-muted">Loading unmapped terms…</p>
					) : vocab && vocab.unmapped.length === 0 ? (
						<p className="text-sm text-text-muted">No unmapped terms.</p>
					) : vocab ? (
						<ul className="flex flex-col gap-2">
							{unmapped.map((term) => (
								<li key={term.id} className="flex items-center justify-between gap-3 text-sm">
									<span className="min-w-0 truncate text-foreground">
										{term.term}
										<span className="text-text-muted"> · {term.family}</span>
										{term.suggestion ? (
											<span className="text-text-muted">
												{' '}
												· suggested {term.suggestion.kind} ({Math.round(term.suggestion.confidence * 100)}%)
											</span>
										) : null}
									</span>
									{term.parked ? (
										<span className="shrink-0 rounded-md border border-border bg-background px-2 py-1 text-xs text-text-muted">
											Parked · Needs attention
										</span>
									) : null}
									<span className="flex shrink-0 gap-2">
										{term.suggestion ? (
											<Button
												type="button"
												variant="outline"
												size="small"
												disabled={busy === term.id}
												onClick={() => void acceptSuggestion(term.id, term.suggestion?.kind ?? '')}
											>
												Accept {term.suggestion.kind}
											</Button>
										) : null}
										{term.parked ? (
											<Button
												type="button"
												variant="outline"
												size="small"
												disabled={busy === term.id}
												onClick={() => void decideNow(term.id)}
											>
												Decide now
											</Button>
										) : (
											<Button
												type="button"
												variant="outline"
												size="small"
												disabled={busy === term.id}
												onClick={() => void decideLater(term.id)}
											>
												Decide later
											</Button>
										)}
									</span>
								</li>
							))}
						</ul>
					) : null}
				</section>
			) : null}

			{step === 3 ? (
				<section aria-label="Approve in batches" className="flex flex-col gap-4">
					<label htmlFor="wizard-approver" className="flex flex-col gap-2 text-sm">
						<span className="text-foreground">Approver</span>
						<select
							id="wizard-approver"
							value={approverId}
							onChange={(event) => setApproverId(event.target.value)}
							className="rounded-md border border-border bg-background px-2 py-2 text-foreground"
						>
							<option value="">Select approver</option>
							{users.map((user) => (
								<option key={user.id} value={user.id}>
									{user.name}
								</option>
							))}
						</select>
					</label>
					<div className="flex flex-col gap-2">
						{FAMILIES.map((family) => {
							const isApproved = approved.has(family.id);
							return (
								<div
									key={family.id}
									className="flex items-center justify-between gap-3 rounded-md border border-border bg-background p-3"
								>
									<span className="text-sm text-foreground">{family.label}</span>
									<Button type="button" variant="outline" size="small" onClick={() => toggle(setApproved, family.id)}>
										{isApproved ? 'Approved' : `Approve ${family.label.toLowerCase()}`}
									</Button>
								</div>
							);
						})}
					</div>
				</section>
			) : null}

			{step === 4 ? (
				<section aria-label="Dry run and publish" className="flex flex-col gap-4">
					<table className="w-full text-left text-sm">
						<caption className="py-2 text-left text-foreground">Dry-run comparison</caption>
						<thead>
							<tr className="text-text-muted">
								<th scope="col" className="px-2 py-1">
									Change
								</th>
								<th scope="col" className="px-2 py-1">
									Before
								</th>
								<th scope="col" className="px-2 py-1">
									After
								</th>
								<th scope="col" className="px-2 py-1">
									Decision
								</th>
							</tr>
						</thead>
						<tbody>
							{dryRunRows.map((row) => {
								const accepted = dryAccepted.has(row.id);
								return (
									<tr key={row.id} className="border-t border-border">
										<td className="px-2 py-2 text-foreground">
											{row.label}
											<span className="block text-text-muted">{row.detail}</span>
										</td>
										<td className="px-2 py-2 text-text-muted">{row.before}</td>
										<td className="px-2 py-2 text-text-muted">{row.after}</td>
										<td className="px-2 py-2">
											<div className="flex gap-2">
												<Button
													type="button"
													variant="outline"
													size="small"
													disabled={accepted}
													onClick={() => toggle(setDryAccepted, row.id)}
												>
													{accepted ? 'Accepted' : 'Accept change'}
												</Button>
												<Button type="button" variant="outline" size="small" onClick={() => setStep(2)}>
													Fix
												</Button>
											</div>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
					<label htmlFor="wizard-note" className="flex flex-col gap-2 text-sm">
						<span className="text-foreground">Publish note</span>
						<input
							id="wizard-note"
							value={note}
							onChange={(event) => setNote(event.target.value)}
							placeholder="Onboarding v1"
							className="rounded-md border border-border bg-background px-2 py-2 text-foreground"
						/>
					</label>
					{canPublish && parkedTerms.length > 0 ? (
						<p className="text-sm text-text-muted">
							Publishing with {parkedTerms.length} parked {parkedTerms.length === 1 ? 'term' : 'terms'} — they stay
							usable and appear under Needs attention until you decide.
						</p>
					) : null}
					{!canPublish ? (
						<Callout variant="warning" title="Almost there">
							{remainingCount} left to map or park. Go back to Map to kinds, map them or choose Decide later, then come
							back and publish.
						</Callout>
					) : null}
					<div>
						<Button
							type="button"
							onClick={() => void publishNow()}
							disabled={busy === 'publish' || published !== null || !canProceed(4) || !canPublish}
						>
							{busy === 'publish' ? 'Publishing…' : 'Publish'}
						</Button>
					</div>
					{published ? (
						<div className="flex flex-col gap-2">
							<p className="text-sm font-medium text-foreground">Version {published.version}</p>
							<ul className="flex flex-col gap-1">
								{published.changelog.map((entry) => (
									<li key={entry.id} className="text-sm text-text-muted">
										v{entry.version} — {entry.note} (approved by {entry.approvedBy})
									</li>
								))}
							</ul>
						</div>
					) : null}
				</section>
			) : null}

			<div className="flex gap-2">
				<Button type="button" variant="outline" onClick={back} disabled={step === 0}>
					Back
				</Button>
				{step < WIZARD_STEPS.length - 1 ? (
					<Button type="button" onClick={next} disabled={!canProceed(step)} aria-disabled={!canProceed(step)}>
						Continue
					</Button>
				) : null}
			</div>
		</div>
	);
}
