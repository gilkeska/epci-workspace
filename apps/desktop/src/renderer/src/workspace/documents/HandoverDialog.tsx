import type { AgentService, Handover, RoleDef, User, WorkspaceClient } from '@epci/client';
import { createAgentService } from '@epci/client';
import {
	AdvancedSelect,
	Badge,
	Button,
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
	SegmentedControl,
	Textarea,
} from '@keska/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { errorMessage } from '../errorMessage';

const KINDS = [
	{ label: 'Continue', value: 'continue' },
	{ label: 'Review', value: 'review' },
	{ label: 'Input', value: 'input' },
	{ label: 'Other', value: 'other' },
] as const;

type HandoverKind = (typeof KINDS)[number]['value'];

const EXPECTATIONS = ['Continue the work', 'Review and comment', 'Provide input'];

type Scope = 'selection' | 'section' | 'document';

const SCOPE_LABELS: Record<Scope, string> = {
	selection: 'Current selection',
	section: 'Section',
	document: 'Document',
};

export function HandoverDialog({
	open,
	onOpenChange,
	client,
	documentId,
	sections,
	rows,
	initialSelection,
	agentService: agentServiceProp,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	client: WorkspaceClient;
	documentId: string;
	sections: { id: string; title: string }[];
	rows?: { id: string; title: string }[];
	initialSelection?: { sectionIds?: string[]; rowIds?: string[] };
	agentService?: AgentService;
	onCreated: (handover: Handover) => void;
}) {
	const [users, setUsers] = useState<User[]>([]);
	const [roles, setRoles] = useState<RoleDef[]>([]);
	const [suggestedOwnerId, setSuggestedOwnerId] = useState<string | null>(null);
	const [contextPack, setContextPack] = useState<Handover['contextPack'] | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [kind, setKind] = useState<HandoverKind>('continue');
	const [otherKind, setOtherKind] = useState('');
	const [toId, setToId] = useState('');
	const [scope, setScope] = useState<Scope>('document');
	const [scopeOpen, setScopeOpen] = useState(false);
	const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);
	const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
	const [note, setNote] = useState('');
	const [draftedByAgent, setDraftedByAgent] = useState(false);
	const [contextOpen, setContextOpen] = useState(false);
	const [expectation, setExpectation] = useState(EXPECTATIONS[0] ?? 'Continue the work');
	const [dueAt, setDueAt] = useState('');
	const [drafting, setDrafting] = useState(false);
	const [draftSteps, setDraftSteps] = useState<string[]>([]);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const defaultAgentService = useMemo(() => createAgentService({ delayMs: 0 }), []);
	const agentService = agentServiceProp ?? defaultAgentService;
	const autoDraftStarted = useRef(false);

	useEffect(() => {
		if (!open) return;
		autoDraftStarted.current = false;
		setKind('continue');
		setOtherKind('');
		setToId('');
		const initSections = initialSelection?.sectionIds ?? [];
		const initRows = initialSelection?.rowIds ?? [];
		setSelectedSectionIds(initSections);
		setSelectedRowIds(initRows);
		setScope(initSections.length > 0 || initRows.length > 0 ? 'selection' : 'document');
		setScopeOpen(false);
		setNote('');
		setDraftedByAgent(false);
		setContextOpen(false);
		setExpectation(EXPECTATIONS[0] ?? 'Continue the work');
		setDueAt('');
		setDraftSteps([]);
		setError(null);
		setLoadError(null);
		setUsers([]);
		setRoles([]);
		setSuggestedOwnerId(null);
		setContextPack(null);
		setLoading(true);
		let cancelled = false;
		void Promise.all([
			client.listEpciUsers(),
			client.buildEpciContextPack ? client.buildEpciContextPack(documentId) : Promise.resolve(null),
			typeof client.getVocabularies === 'function'
				? client
						.getVocabularies()
						.then((vocab) => vocab?.roles ?? [])
						.catch(() => [])
				: Promise.resolve([] as RoleDef[]),
			typeof client.getEpciDocument === 'function'
				? client.getEpciDocument(documentId).catch(() => null)
				: Promise.resolve(null),
		]).then(
			([nextUsers, nextContextPack, nextRoles, doc]) => {
				if (cancelled) return;
				setUsers(nextUsers);
				setRoles(nextRoles as RoleDef[]);
				setContextPack(nextContextPack as Handover['contextPack'] | null);
				const ownerId = doc?.ownerId ?? null;
				if (ownerId && nextUsers.some((user) => user.id === ownerId)) {
					setSuggestedOwnerId(ownerId);
				} else if (nextUsers.length > 0) {
					setSuggestedOwnerId(nextUsers[0]?.id ?? null);
				}
				setLoading(false);
			},
			(failure: unknown) => {
				if (cancelled) return;
				setLoadError(errorMessage(failure, 'Failed to load recipients'));
				setLoading(false);
			},
		);
		return () => {
			cancelled = true;
		};
	}, [client, documentId, open, initialSelection]);

	// Guide-don't-gate: nothing refuses. Named kinds and a blank Other
	// (falls back to 'other') are all submittable; only an empty note or
	// no recipient blocks, and a section scope needs at least one section
	// so the intent is clear (widen to Document if there is nothing to pick).
	const canSubmit =
		toId.length > 0 &&
		note.trim().length > 0 &&
		(scope !== 'section' || selectedSectionIds.length > 0) &&
		!busy &&
		!loading &&
		typeof client.createEpciHandover === 'function';

	const draftNote = useCallback(async () => {
		if (drafting || busy) return;
		setDrafting(true);
		setDraftSteps([]);
		setError(null);
		try {
			for await (const event of agentService.run('draft_handover_note', { docId: documentId })) {
				if (event.type === 'step') {
					setDraftSteps((steps) => [...steps, event.label]);
				} else {
					const patch = event.proposal.changes.find((change) => typeof change.patch?.note === 'string');
					const drafted = patch?.patch?.note;
					if (typeof drafted === 'string' && drafted.length > 0) {
						setNote(drafted);
						setDraftedByAgent(true);
					}
				}
			}
		} catch (failure: unknown) {
			setError(errorMessage(failure, 'Failed to draft the handover note'));
		} finally {
			setDrafting(false);
		}
	}, [agentService, busy, drafting, documentId]);

	// Spec (4): note is pre-drafted by the agent on open — clearly marked, editable,
	// and never sent without an explicit click (submit stays manual / Cmd+Enter).
	useEffect(() => {
		if (!open || autoDraftStarted.current || drafting || busy) return;
		if (note.trim().length > 0) return;
		autoDraftStarted.current = true;
		void draftNote();
	}, [open, drafting, busy, note, draftNote]);

	const submit = useCallback(async () => {
		if (!canSubmit || typeof client.createEpciHandover !== 'function') return;
		setBusy(true);
		setError(null);
		try {
			// Free text first: a named kind, or whatever the person typed
			// for Other (falling back to 'other' when left blank — no refusal).
			const submittedKind: string = kind === 'other' ? otherKind.trim() || 'other' : kind;
			const sectionIds = scope === 'selection' || scope === 'section' ? selectedSectionIds : [];
			const rowIds = scope === 'selection' ? selectedRowIds : [];
			const created = await client.createEpciHandover({
				documentId,
				kind: submittedKind,
				...(sectionIds.length > 0 ? { sectionIds } : {}),
				...(rowIds.length > 0 ? { rowIds } : {}),
				toId,
				note: note.trim(),
				expectation,
				...(dueAt ? { dueAt } : {}),
			});
			onCreated(created);
			onOpenChange(false);
		} catch (failure: unknown) {
			setError(errorMessage(failure, 'Failed to create the handover'));
		} finally {
			setBusy(false);
		}
	}, [
		canSubmit,
		client,
		documentId,
		kind,
		otherKind,
		scope,
		selectedSectionIds,
		selectedRowIds,
		toId,
		note,
		expectation,
		dueAt,
		onCreated,
		onOpenChange,
	]);

	// Spec (6): Cmd+Enter (Ctrl+Enter) sends.
	useEffect(() => {
		if (!open) return;
		const onKey = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey) || event.key !== 'Enter') return;
			event.preventDefault();
			void submit();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [open, submit]);

	function toggleSection(sectionId: string, checked: boolean) {
		setSelectedSectionIds((current) => (checked ? [...current, sectionId] : current.filter((id) => id !== sectionId)));
	}

	function toggleRow(rowId: string, checked: boolean) {
		setSelectedRowIds((current) => (checked ? [...current, rowId] : current.filter((id) => id !== rowId)));
	}

	const suggestedOwner = users.find((user) => user.id === suggestedOwnerId) ?? null;
	const suggestedRoleName = suggestedOwner ? roles.find((role) => role.id === suggestedOwner.roleId)?.name : null;

	// Tailored recipient preview per kind (spec 6.6 + P). Named kinds get a
	// focused slice of the context pack; Other sends the note alone.
	const contextPreview = useMemo<{ title: string; lines: string[] }>(() => {
		if (kind === 'other') {
			return {
				title: 'Recipient will see your note only — no context pack is attached.',
				lines: note.trim() ? [note.trim()] : ['(your note goes here)'],
			};
		}
		if (!contextPack) return { title: 'Nothing to preview yet.', lines: [] };
		if (kind === 'continue') {
			return {
				title: 'Continue context: state + what changed.',
				lines: [
					contextPack.state ? `State: ${contextPack.state}` : 'State: —',
					...(contextPack.changedSinceLastIssue.length > 0
						? contextPack.changedSinceLastIssue.map((item) => `Changed: ${item}`)
						: ['Changed since last issue: nothing recorded.']),
				],
			};
		}
		if (kind === 'review') {
			return {
				title: 'Review pack: open questions + policy depth.',
				lines: [
					...(contextPack.openQuestions.length > 0
						? contextPack.openQuestions.map((item) => `Open question: ${item}`)
						: ['Open questions: none — nothing is waiting for an answer.']),
					...(contextPack.sources.length > 0
						? contextPack.sources.map((item) => `Policy / source depth: ${item}`)
						: ['Policy / source depth: nothing recorded.']),
				],
			};
		}
		// input: scoped sections + what is still missing.
		const scopedTitles = sections
			.filter((section) => selectedSectionIds.includes(section.id))
			.map((section) => section.title);
		const scopedNames =
			scope === 'document'
				? ['Whole document']
				: scopedTitles.length > 0
					? scopedTitles
					: ['(no sections scoped yet — widen to Document or pick below)'];
		return {
			title: 'Input pack: scoped sections + what is missing.',
			lines: [
				...scopedNames.map((title) => `In scope: ${title}`),
				...(contextPack.openQuestions.length > 0
					? contextPack.openQuestions.map((item) => `Still missing: ${item}`)
					: ['Still missing: nothing recorded.']),
			],
		};
	}, [kind, contextPack, note, sections, selectedSectionIds, scope]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Hand over document</DialogTitle>
				</DialogHeader>
				<div className="flex flex-col gap-3 py-2">
					<div className="flex flex-col gap-1">
						<p className="text-sm font-medium text-foreground">Kind</p>
						<SegmentedControl
							ariaLabel="Handover kind"
							size="small"
							value={kind}
							options={KINDS.map((item) => ({ label: item.label, value: item.value }))}
							onChange={(next) => setKind(next as HandoverKind)}
						/>
						{kind === 'other' ? (
							<div className="flex flex-col gap-1">
								<label htmlFor="other-kind" className="text-sm font-medium text-foreground">
									Describe this handover
								</label>
								<Input
									id="other-kind"
									placeholder="Free text — your words go through as the kind."
									value={otherKind}
									onChange={(event) => setOtherKind(event.target.value)}
								/>
								<p className="text-xs text-text-secondary">
									{otherKind.trim()
										? `Will be sent as kind “${otherKind.trim()}”.`
										: 'Leave blank and it sends as “Other” — you are never blocked.'}
								</p>
							</div>
						) : null}
					</div>
					<div className="flex flex-col gap-1">
						<AdvancedSelect
							ariaLabel="Hand over to"
							loading={loading}
							options={users.map((user) => ({ label: user.name, value: user.id }))}
							placeholder="Recipient"
							size="small"
							variant="underline"
							value={toId}
							onChange={(next) => setToId(String(next))}
						/>
						{suggestedOwner ? (
							<button
								type="button"
								onClick={() => setToId(suggestedOwner.id)}
								className="flex w-fit items-center gap-2 rounded-full border border-border px-2 py-1 text-xs text-text-secondary hover:bg-surface-hover"
							>
								<Badge tone="neutral" label="Suggested owner" />
								<span className="font-medium text-foreground">{suggestedOwner.name}</span>
								{suggestedRoleName ? <span>· {suggestedRoleName}</span> : null}
							</button>
						) : null}
					</div>
					<div className="flex flex-col gap-2">
						<p className="text-sm font-medium text-foreground">Scope</p>
						<div className="flex items-center gap-2">
							<Badge
								tone="info"
								label={
									[...selectedSectionIds, ...selectedRowIds].length > 0 && scope === 'selection'
										? `${SCOPE_LABELS[scope]} · ${selectedSectionIds.length + selectedRowIds.length}`
										: SCOPE_LABELS[scope]
								}
							/>
							<p className="text-xs text-text-secondary">
								Defaults to your current selection — widen it below if needed.
							</p>
							<Button
								type="button"
								variant="outline"
								size="small"
								onClick={() => setScopeOpen((current) => !current)}
								aria-expanded={scopeOpen}
							>
								Change
							</Button>
						</div>
						<div hidden={!scopeOpen}>
							<fieldset className="flex flex-col gap-2">
								<legend className="text-sm font-medium text-foreground">Widen scope to</legend>
								<SegmentedControl
									ariaLabel="Scope"
									size="small"
									value={scope}
									options={[
										{ label: 'Current selection', value: 'selection' },
										{ label: 'Section', value: 'section' },
										{ label: 'Document', value: 'document' },
									]}
									onChange={(next) => setScope(next as Scope)}
								/>
								{scope === 'section' || scope === 'selection' ? (
									sections.length === 0 ? (
										<p className="text-sm text-text-secondary">
											This document has no sections to select — widen to Document to hand over everything.
										</p>
									) : (
										<div className="flex flex-col gap-1 pl-5">
											{sections.map((section) => (
												<label key={section.id} className="flex items-center gap-2 text-sm">
													<input
														type="checkbox"
														checked={selectedSectionIds.includes(section.id)}
														onChange={(event) => toggleSection(section.id, event.target.checked)}
													/>
													{section.title}
												</label>
											))}
										</div>
									)
								) : null}
								{scope === 'selection' ? (
									rows && rows.length > 0 ? (
										<div className="flex flex-col gap-1 pl-5">
											{rows.map((row) => (
												<label key={row.id} className="flex items-center gap-2 text-sm">
													<input
														type="checkbox"
														checked={selectedRowIds.includes(row.id)}
														onChange={(event) => toggleRow(row.id, event.target.checked)}
													/>
													{row.title}
												</label>
											))}
										</div>
									) : (
										<p className="text-sm text-text-secondary">
											No rows in your current selection — nothing will be sent for rows, and that is fine.
										</p>
									)
								) : null}
							</fieldset>
						</div>
					</div>
					<div className="flex flex-col gap-2">
						<div className="flex items-center gap-2">
							<label htmlFor="handover-note" className="text-sm font-medium text-foreground">
								Note
							</label>
							{draftedByAgent ? <Badge tone="info" label="Drafted by agent" /> : null}
						</div>
						{draftedByAgent ? (
							<p className="text-xs text-text-secondary">
								Drafted by the agent — please check and edit before sending.
							</p>
						) : null}
						<Textarea
							id="handover-note"
							placeholder="What should the recipient know?"
							value={note}
							onChange={(event) => {
								setNote(event.target.value);
							}}
							rows={4}
						/>
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="small"
								disabled={drafting || busy}
								onClick={() => void draftNote()}
							>
								{drafting ? 'Drafting…' : 'Draft with agent'}
							</Button>
							{draftSteps.length > 0 ? <span className="text-sm text-text-muted">{draftSteps.join(' · ')}</span> : null}
						</div>
					</div>
					<AdvancedSelect
						ariaLabel="Expectation"
						options={EXPECTATIONS.map((item) => ({ label: item, value: item }))}
						placeholder="Expectation"
						size="small"
						variant="underline"
						value={expectation}
						onChange={(next) => setExpectation(String(next))}
					/>
					<label className="flex flex-col gap-1 text-sm">
						Due (optional)
						<input type="date" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
					</label>
					<div className="flex flex-col gap-1 rounded-md border border-border p-3">
						<button
							type="button"
							className="flex w-full items-center justify-between text-sm font-medium text-foreground"
							onClick={() => setContextOpen((current) => !current)}
							aria-expanded={contextOpen}
						>
							<span>What the recipient will see</span>
							<span className="text-xs text-text-secondary">{contextOpen ? 'Hide' : 'Show'}</span>
						</button>
						<p className="text-sm font-medium text-foreground">{contextPreview.title}</p>
						<div hidden={!contextOpen}>
							{contextPreview.lines.length === 0 ? (
								<p className="text-sm text-text-secondary">Nothing to preview yet.</p>
							) : (
								<ul className="flex flex-col gap-1">
									{contextPreview.lines.map((line) => (
										<li key={line} className="text-sm text-text-secondary">
											{line}
										</li>
									))}
								</ul>
							)}
						</div>
						{kind === 'other' ? (
							<p className="text-xs text-text-secondary">
								Switch to Continue, Review or Input to preview a tailored context pack instead.
							</p>
						) : null}
					</div>
					{loadError ? (
						<p role="alert" className="text-sm text-destructive">
							{loadError}
						</p>
					) : null}
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
					<p className="text-xs text-text-muted">Press ⌘ + Enter to send.</p>
				</div>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" disabled={!canSubmit} onClick={() => void submit()}>
						Hand over
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
