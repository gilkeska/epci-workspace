import { lintDocument } from '../../../client/src/epci/documents/lintDocument';
import type { ParsedDoc } from '../../../client/src/epci/documents/parseDocumentMarkdown';
import { parseDoc, serialiseDoc } from '../../../client/src/epci/documents/parseDocumentMarkdown';
import { DISCIPLINES_V0, ROLES, STATUSES_V0, UNITS_V0, UNMAPPED_V0, USERS } from './seed/company-v0';
import { DISCIPLINES_V1, normLibraryV1, STATUSES_V1, UNITS_V1 } from './seed/company-v1';
import { SEED_DOCUMENTS } from './seed/documents';
import { DOCUMENT_TYPES } from './seed/documentTypes';
import { SEED_ESTIMATE } from './seed/estimate';
import { SEED_FINDINGS } from './seed/findings';
import { DEFAULT_POLICY, REQUISITION_SECTION_TEXTS, SEED_DELIVERABLES, SEED_TAGS, SEED_TASKS } from './seed/workData';
import { SEED_WORKFLOWS } from './seed/workflows';
import type {
	Anchor,
	Attestation,
	AuditEntry,
	Change,
	Comment,
	CompanyData,
	CompanyImportSession,
	CompanyPolicy,
	CompileRequisitionResult,
	DeliverableKind,
	DeliverablePatch,
	DocumentObj,
	DocumentRevision,
	DocumentSummary,
	DocumentTypeDef,
	EpciDeliverable,
	EpciProject,
	EpciTag,
	EpciTask,
	EpciWorkflowTemplate,
	EstimateComputation,
	EstimateLine,
	EstimateVersion,
	Finding,
	Handover,
	LintResult,
	NormLibrary,
	Proposal,
	ReleaseCheck,
	Suggestion,
	TaskPatch,
	TemplatePreview,
	UnmappedTerm,
	User,
	Vocabularies,
} from './types';
import { isInputOff, isItemIncluded, type ParsedWorkflow, parseWorkflowMarkdown } from './workflowMarkdown';

export class EpciError extends Error {
	constructor(
		readonly code: 'not_found' | 'conflict' | 'forbidden' | 'retryable' | 'invalid',
		message: string,
	) {
		super(message);
	}
}

function copy<T>(value: T): T {
	return structuredClone(value);
}

function wait(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export type ContextPack = Handover['contextPack'];

export type EpciDataService = {
	getCurrentUser(): Promise<User>;
	listUsers(): Promise<User[]>;
	switchUser(id: string): Promise<void>;
	getVocabularies(version?: 0 | 1): Promise<Vocabularies>;
	getNormLibrary(version?: number): Promise<NormLibrary>;
	listUnmappedTerms(): Promise<UnmappedTerm[]>;
	mapTerm(id: string, kind: string): Promise<void>;
	listDocuments(projectId?: string): Promise<DocumentSummary[]>;
	createDocument(projectId: string, typeId: string, title: string): Promise<DocumentObj>;
	getDocument(id: string): Promise<DocumentObj>;
	saveDocument(id: string, markdown: string, baseRevision: string): Promise<DocumentObj>;
	changeDocumentStatus(
		id: string,
		statusId: string,
		override?: { reason: string },
	): Promise<{ document: DocumentObj; warnings: LintResult[] }>;
	attestReview(
		docId: string,
		attestation: { depth: Attestation['depth']; sectionsReviewed: string[]; note?: string },
	): Promise<DocumentObj>;
	listRevisions(id: string): Promise<DocumentRevision[]>;
	lintDocument(id: string): Promise<LintResult[]>;
	listDocumentTypes(): Promise<DocumentTypeDef[]>;
	listAudit(objectId: string): Promise<AuditEntry[]>;
	listHandovers(documentId?: string): Promise<Handover[]>;
	buildContextPack(documentId: string): Promise<ContextPack>;
	createHandover(input: {
		documentId: string;
		kind: Handover['kind'];
		sectionIds?: string[];
		rowIds?: string[];
		toId: string;
		note: string;
		expectation: string;
		dueAt?: string;
	}): Promise<Handover>;
	respondHandover(handoverId: string, action: 'accept' | 'decline' | 'done'): Promise<Handover>;
	// The sender may decline their own still-open handover, moving it to `recalled`.
	promoteChecklistItem(documentId: string, itemId: string): Promise<EpciTask>;
	startChecklistRun(templateDocumentId: string): Promise<DocumentObj>;
	promoteWorksheetRow(documentId: string, rowId: string): Promise<EpciTask>;
	checkRelease(packageDocumentId: string): Promise<ReleaseCheck>;
	getEstimate(projectId: string): Promise<EstimateVersion>;
	saveEstimateLine(estimateId: string, line: EstimateLine): Promise<EstimateLine>;
	computeEstimate(estimateId: string): Promise<EstimateComputation>;
	freezeEstimate(estimateId: string): Promise<EstimateVersion>;
	listTasks(projectId?: string): Promise<EpciTask[]>;
	listMyWork(): Promise<EpciTask[]>;
	updateTask(id: string, patch: TaskPatch): Promise<EpciTask>;
	listTags(projectId?: string): Promise<EpciTag[]>;
	parkTerm(id: string, parked: boolean): Promise<Vocabularies>;
	saveVocabulary(vocabularies: Vocabularies, note: string): Promise<Vocabularies>;
	saveNormLibrary(library: NormLibrary, note: string): Promise<NormLibrary>;
	getPolicy(): Promise<CompanyPolicy>;
	savePolicy(policy: CompanyPolicy, note: string): Promise<CompanyPolicy>;
	compileRequisition(packageDocId: string): Promise<CompileRequisitionResult>;
	importCompanyData(source: string): Promise<CompanyImportSession>;
	publishCompanyData(note: string): Promise<CompanyData>;
	listWorkflowTemplates(): Promise<EpciWorkflowTemplate[]>;
	getWorkflowTemplate(templateId: string): Promise<EpciWorkflowTemplate>;
	previewTemplate(templateId: string, inputs: Record<string, string>): Promise<TemplatePreview>;
	createProjectFromTemplate(templateId: string, inputs: Record<string, string>): Promise<EpciProject>;
	listFindings(projectId?: string): Promise<Finding[]>;
	dismissFinding(id: string, reason: string): Promise<Finding>;
	getProposal(id: string): Promise<Proposal>;
	decideProposal(id: string, decision: 'accept' | 'reject'): Promise<Proposal>;
	listDeliverables(projectId?: string): Promise<EpciDeliverable[]>;
	updateDeliverable(id: string, patch: DeliverablePatch): Promise<EpciDeliverable>;
	listComments(documentId: string, options?: { includeResolved?: boolean }): Promise<Comment[]>;
	addComment(documentId: string, anchor: Anchor, body: string): Promise<Comment>;
	replyComment(commentId: string, body: string): Promise<Comment>;
	resolveComment(commentId: string): Promise<Comment>;
	/** Seed/test helper: create a pending suggestion (no proto RPC yet). */
	addSuggestion(
		input: Omit<Suggestion, 'id' | 'at' | 'state'> & { id?: string; at?: string; state?: 'pending' },
	): Promise<Suggestion>;
	listSuggestions(documentId: string, authorId?: string): Promise<Suggestion[]>;
	decideSuggestion(id: string, decision: 'accept' | 'reject'): Promise<Suggestion>;
	decideAllSuggestions(documentId: string, decision: 'accept' | 'reject', authorId?: string): Promise<Suggestion[]>;
	resetDemoData(): Promise<void>;
};

type StoredDocument = {
	id: string;
	projectId: string;
	typeId: string;
	title: string;
	revision: string;
	statusId: string;
	ownerId: string;
	markdown: string;
	revisions: DocumentRevision[];
	reviews: Attestation[];
};

const DOCUMENT_OWNERS: Record<string, string> = {
	'DOC-0042': 'u-ola',
	'DOC-0051': 'u-tor',
	'DOC-0060': 'u-kari',
	'DOC-0071': 'u-tor',
	'DOC-0007': 'u-kari',
};

function statusIdFor(status: string): string {
	const match = STATUSES_V1.find(
		(item) => item.code.toLowerCase() === status.toLowerCase() || item.label.toLowerCase() === status.toLowerCase(),
	);
	return match?.id ?? 'st-draft';
}

function seedDocuments(): { documents: StoredDocument[]; knownTags: string[] } {
	const tagIds = new Set<string>();
	const documents = SEED_DOCUMENTS.map((seed): StoredDocument => {
		const parsed = parseDoc(seed.markdown);
		for (const section of parsed.sections) {
			for (const block of section.blocks) {
				if (block.kind === 'ref' && block.targetType === 'tag') tagIds.add(block.target);
			}
		}
		const ownerId = DOCUMENT_OWNERS[seed.id] ?? 'u-ola';
		return {
			id: parsed.frontMatter.id,
			projectId: 'proj-alfa',
			typeId: parsed.frontMatter.type,
			title: parsed.frontMatter.title,
			revision: parsed.frontMatter.revision,
			statusId: statusIdFor(parsed.frontMatter.status),
			ownerId,
			markdown: seed.markdown,
			revisions: [
				{
					revision: parsed.frontMatter.revision,
					markdown: seed.markdown,
					at: '2026-05-01T08:00:00.000Z',
					byId: ownerId,
				},
			],
			reviews: [],
		};
	});
	return { documents, knownTags: [...tagIds] };
}

function nextRevision(revision: string): string {
	if (/^[A-Z]$/.test(revision)) return String.fromCharCode(revision.charCodeAt(0) + 1);
	if (/^[A-Z]+$/.test(revision)) {
		const chars = revision.split('');
		for (let i = chars.length - 1; i >= 0; i--) {
			if (chars[i] === 'Z') {
				chars[i] = 'A';
			} else {
				chars[i] = String.fromCharCode(chars[i]!.charCodeAt(0) + 1);
				return chars.join('');
			}
		}
		return `A${chars.join('')}`;
	}
	return `${revision}-2`;
}

const DELIVERABLE_KINDS: EpciDeliverable['kind'][] = [
	'drawing',
	'datasheet',
	'calculation',
	'report',
	'list',
	'model',
	'procedure',
	'other',
];

function seedFindings(): Finding[] {
	return copy(SEED_FINDINGS).map((finding) => ({
		...finding,
		proposalId: `prop-${finding.id}`,
	}));
}

function seedProposals(): Proposal[] {
	return [
		{
			id: 'prop-finding-1',
			createdBy: 'agent',
			summary: 'Move hold point c10 before spool SP-201 torque',
			findingId: 'finding-1',
			changes: [
				{
					op: 'create',
					objectType: 'task',
					patch: { title: 'Move hold point c10 before spool SP-201 torque', discipline: 'Process' },
				},
			],
			state: 'pending',
		},
		{
			id: 'prop-finding-2',
			createdBy: 'agent',
			summary: 'Create a datasheet placeholder for orphan tag 20-I-301',
			findingId: 'finding-2',
			changes: [
				{
					op: 'create',
					objectType: 'deliverable',
					patch: { kind: 'datasheet', title: 'Datasheet 20-I-301' },
				},
			],
			state: 'pending',
		},
		{
			id: 'prop-finding-3',
			createdBy: 'agent',
			summary: 'Map "Pr. Calculation report" to a unit so its lines can be priced',
			findingId: 'finding-3',
			changes: [
				{
					op: 'create',
					objectType: 'task',
					patch: { title: 'Map "Pr. Calculation report" to a unit', discipline: 'Process' },
				},
			],
			state: 'pending',
		},
	];
}

export function createEpciDataService(options?: {
	sleep?: (ms: number) => Promise<void>;
	now?: () => string;
	random?: () => number;
}): EpciDataService {
	const sleep = options?.sleep ?? ((ms: number) => wait(ms));
	const now = options?.now ?? (() => new Date().toISOString());
	const random = options?.random ?? Math.random;
	let users = copy(USERS);
	let currentUserId = 'u-ola';
	let unmapped = copy(UNMAPPED_V0);
	let audit: AuditEntry[] = [];
	let seq = 1;
	let seeded = seedDocuments();
	let documents = seeded.documents;
	let knownTags = seeded.knownTags;
	let handovers: Handover[] = [];
	let handoverSeq = 1;
	let tasks: EpciTask[] = copy(SEED_TASKS);
	let taskSeq = 100;
	let promotedRows = new Map<string, string>();
	let estimate: EstimateVersion = { ...copy(SEED_ESTIMATE), frozen: false, normLibraryVersion: 0 };
	let findings: Finding[] = seedFindings();
	let proposals: Proposal[] = seedProposals();
	let deliverables: EpciDeliverable[] = copy(SEED_DELIVERABLES);
	let deliverableSeq = 100;
	let tags: EpciTag[] = copy(SEED_TAGS);
	let savedVocabularies: Vocabularies | null = null;
	let savedNormLibrary: NormLibrary | null = null;
	let policy: CompanyPolicy = copy(DEFAULT_POLICY);
	let findingSeq = 1;
	let importSession: CompanyImportSession | null = null;
	let importSeq = 1;
	let companyDataVersion = 0;
	let companyDataNote = '';
	let companyDataApprovedBy = '';
	let companyDataAt = '';
	let changelog: CompanyData['changelog'] = [];
	let changelogSeq = 1;
	let projects: EpciProject[] = [];
	let projectSeq = 1;
	const demoThreads = (): Map<string, Comment[]> =>
		new Map([
			[
				'DOC-0042',
				[
					{
						id: 'c-battery',
						documentId: 'DOC-0042',
						anchor: { blockId: 'scope' },
						authorId: 'u-kari',
						body: 'Do we include the flare header tie-in inside the battery limits?',
						at: '2026-12-06T12:00:00.000Z',
						resolved: false,
						replies: [],
					},
				],
			],
		]);

	let commentsByDocument = demoThreads();
	let commentsSeq = 1;
	let suggestionsByDocument = new Map<string, Suggestion[]>();
	let suggestionSeq = 1;
	let attestSeq = 1;

	const latency = async () => {
		const ms = 150 + Math.floor(random() * 451);
		await sleep(ms);
	};

	const record = (objectId: string, action: string, note?: string) => {
		audit.push({
			id: `audit-${seq++}`,
			objectId,
			at: now(),
			byId: currentUserId,
			action,
			note,
		});
	};

	const recordAgent = (objectId: string, action: string, note?: string) => {
		audit.push({
			id: `audit-${seq++}`,
			objectId,
			at: now(),
			byId: currentUserId,
			byAgent: true,
			action,
			note,
		});
	};

	const findFinding = (id: string): Finding => {
		const found = findings.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing finding');
		return found;
	};

	const findProposal = (id: string): Proposal => {
		const found = proposals.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing proposal');
		return found;
	};

	const findComment = (id: string): { documentId: string; comment: Comment } => {
		for (const [documentId, list] of commentsByDocument) {
			const found = list.find((item) => item.id === id);
			if (found) return { documentId, comment: found };
		}
		throw new EpciError('not_found', 'missing comment');
	};

	const findSuggestion = (id: string): { documentId: string; suggestion: Suggestion } => {
		for (const [documentId, list] of suggestionsByDocument) {
			const found = list.find((item) => item.id === id);
			if (found) return { documentId, suggestion: found };
		}
		throw new EpciError('not_found', 'missing suggestion');
	};

	const commentsFor = (documentId: string): Comment[] => {
		let list = commentsByDocument.get(documentId);
		if (!list) {
			list = [];
			commentsByDocument.set(documentId, list);
		}
		return list;
	};

	const suggestionsFor = (documentId: string): Suggestion[] => {
		let list = suggestionsByDocument.get(documentId);
		if (!list) {
			list = [];
			suggestionsByDocument.set(documentId, list);
		}
		return list;
	};

	const str = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

	// Apply one accepted proposal change (create/update of task, deliverable or
	// finding) through the same stores and audit trail as normal writes.
	const applyChange = (proposal: Proposal, change: Change): void => {
		const linked = proposal.findingId ? findings.find((item) => item.id === proposal.findingId) : undefined;
		const patch = change.patch;
		if (change.objectType === 'task') {
			if (change.op === 'create') {
				const discipline = disciplineForRole(str(patch.discipline) ?? str(patch.role));
				const assignee = discipline ? assigneeForDiscipline(discipline) : '';
				const task: EpciTask = {
					id: str(patch.id) ?? `task-${taskSeq++}`,
					projectId: str(patch.projectId) ?? linked?.projectId ?? 'proj-alfa',
					title: str(patch.title) ?? proposal.summary,
					discipline,
					assignee,
					assigned: assignee.length > 0,
					source: { type: 'manual', id: proposal.id },
					status: str(patch.status) ?? 'open',
					createdAt: now(),
					createdBy: currentUserId,
				};
				tasks.push(task);
				recordAgent(task.id, 'create_task', proposal.id);
				return;
			}
			const id = change.objectId ?? str(patch.id);
			const task = id ? tasks.find((item) => item.id === id) : undefined;
			if (!task) throw new EpciError('not_found', 'missing task');
			if (str(patch.title)) task.title = str(patch.title)!;
			if (str(patch.status)) task.status = str(patch.status)!;
			recordAgent(task.id, 'update_task', proposal.id);
			return;
		}
		if (change.objectType === 'deliverable') {
			if (change.op === 'create') {
				const kind = str(patch.kind) ?? 'other';
				if (!DELIVERABLE_KINDS.includes(kind as EpciDeliverable['kind'])) {
					throw new EpciError('invalid', 'unknown deliverable kind');
				}
				const deliverable: EpciDeliverable = {
					id: str(patch.id) ?? `deliverable-${deliverableSeq++}`,
					projectId: str(patch.projectId) ?? linked?.projectId ?? 'proj-alfa',
					title: str(patch.title) ?? proposal.summary,
					kind: kind as EpciDeliverable['kind'],
					status: 'placeholder',
				};
				deliverables.push(deliverable);
				recordAgent(deliverable.id, 'create_deliverable', proposal.id);
				return;
			}
			const id = change.objectId ?? str(patch.id);
			const deliverable = id ? deliverables.find((item) => item.id === id) : undefined;
			if (!deliverable) throw new EpciError('not_found', 'missing deliverable');
			if (str(patch.title)) deliverable.title = str(patch.title)!;
			const kind = str(patch.kind);
			if (kind !== undefined) {
				if (!DELIVERABLE_KINDS.includes(kind as EpciDeliverable['kind'])) {
					throw new EpciError('invalid', 'unknown deliverable kind');
				}
				deliverable.kind = kind as EpciDeliverable['kind'];
			}
			recordAgent(deliverable.id, 'update_deliverable', proposal.id);
			return;
		}
		if (change.objectType === 'finding') {
			if (change.op === 'create') {
				const title = str(patch.title) ?? proposal.summary;
				const finding: Finding = {
					id: str(patch.id) ?? `finding-${findingSeq++}`,
					projectId: str(patch.projectId) ?? linked?.projectId ?? 'proj-alfa',
					monitorId: str(patch.monitorId) ?? str(patch.kind) ?? 'monitor',
					title,
					evidence: Array.isArray(patch.evidence)
						? (patch.evidence as unknown[]).filter((entry): entry is string => typeof entry === 'string')
						: [str(patch.message) ?? title],
					objectRefs: Array.isArray(patch.objectRefs)
						? (patch.objectRefs as unknown[]).filter((entry): entry is string => typeof entry === 'string')
						: str(patch.objectId)
							? [str(patch.objectId)!]
							: [],
					state: 'open',
				};
				if (findings.some((item) => item.id === finding.id)) throw new EpciError('conflict', 'finding already exists');
				findings.push(finding);
				recordAgent(finding.id, 'create_finding', proposal.id);
				return;
			}
			const id = change.objectId ?? str(patch.id);
			const finding = id ? findings.find((item) => item.id === id) : undefined;
			if (!finding) throw new EpciError('not_found', 'missing finding');
			if (str(patch.title) ?? str(patch.message)) finding.title = (str(patch.title) ?? str(patch.message))!;
			if (Array.isArray(patch.evidence)) {
				finding.evidence = (patch.evidence as unknown[]).filter((entry): entry is string => typeof entry === 'string');
			}
			if (Array.isArray(patch.objectRefs)) {
				finding.objectRefs = (patch.objectRefs as unknown[]).filter(
					(entry): entry is string => typeof entry === 'string',
				);
			}
			if (str(patch.state)) finding.state = str(patch.state)! as Finding['state'];
			recordAgent(finding.id, 'update_finding', proposal.id);
			return;
		}
		throw new EpciError('invalid', `unsupported change type ${change.objectType}`);
	};

	const findDocument = (id: string): StoredDocument => {
		const found = documents.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing document');
		return found;
	};

	const findTask = (id: string): EpciTask => {
		const found = tasks.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing task');
		return found;
	};

	const findDeliverable = (id: string): EpciDeliverable => {
		const found = deliverables.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing deliverable');
		return found;
	};

	/** Company-data writes create a new version plus a changelog entry. */
	const bumpCompanyData = (objectId: string, action: string, note: string): void => {
		companyDataVersion += 1;
		companyDataNote = note;
		companyDataApprovedBy = currentUserId;
		companyDataAt = now();
		changelog.push({
			id: `changelog-${changelogSeq++}`,
			version: companyDataVersion,
			note,
			approvedBy: currentUserId,
			at: companyDataAt,
		});
		record(objectId, action, note.length > 0 ? note : `v${companyDataVersion}`);
	};

	const lintStored = (stored: StoredDocument): LintResult[] => {
		const type = DOCUMENT_TYPES.find((item) => item.id === stored.typeId);
		if (!type) return [];
		return lintDocument(parseDoc(stored.markdown), type, knownTags);
	};

	const buildContext = (stored: StoredDocument): ContextPack => {
		const status = STATUSES_V1.find((item) => item.id === stored.statusId);
		const parsed = parseDoc(stored.markdown);
		const openQuestions: string[] = [];
		const sources = new Set<string>();
		for (const section of parsed.sections) {
			for (const block of section.blocks) {
				if (block.kind === 'open-question') openQuestions.push(block.text);
				if (block.kind === 'fact' && block.source !== undefined && block.source.length > 0) sources.add(block.source);
			}
		}
		return {
			state: status?.label ?? stored.statusId,
			openQuestions,
			changedSinceLastIssue: stored.revisions
				.slice(1)
				.map((item) => item.note)
				.filter((note): note is string => note !== undefined && note.length > 0),
			sources: [...sources],
		};
	};

	// Map a bare role string (e.g. `process`, `PIPING`, `instrument`) to a
	// discipline name, case-insensitively, against DISCIPLINES_V1. Returns ''
	// when nothing matches; callers fall back to an unassigned task.
	const disciplineForRole = (role: string | undefined): string => {
		if (!role) return '';
		const needle = role.trim().toLowerCase();
		if (!needle) return '';
		const exact = DISCIPLINES_V1.find((item) => item.name.toLowerCase() === needle);
		if (exact) return exact.name;
		const byCode = DISCIPLINES_V1.find((item) => item.code.toLowerCase() === needle);
		if (byCode) return byCode.name;
		const byPrefix = DISCIPLINES_V1.find(
			(item) =>
				item.name.toLowerCase().startsWith(needle) ||
				item.name.toLowerCase().split(/\s+/)[0] === needle ||
				needle.startsWith(item.name.toLowerCase()),
		);
		return byPrefix?.name ?? '';
	};

	// The user holding the discipline's lead role, or '' when none does.
	const assigneeForDiscipline = (discipline: string): string => {
		if (!discipline) return '';
		const first = discipline.toLowerCase().split(/\s+/)[0] ?? '';
		const role = ROLES.find(
			(item) =>
				item.name.toLowerCase().includes(discipline.toLowerCase()) ||
				(first && item.name.toLowerCase().includes(first)),
		);
		if (!role) return '';
		return users.find((item) => item.roleId === role.id)?.id ?? '';
	};

	const assertNotHandedOver = (documentId: string): void => {
		if (
			handovers.some((item) => item.documentId === documentId && item.state === 'open' && item.toId !== currentUserId)
		) {
			throw new EpciError('forbidden', 'document is handed over to another user');
		}
	};

	const findHandover = (id: string): Handover => {
		const found = handovers.find((item) => item.id === id);
		if (!found) throw new EpciError('not_found', 'missing handover');
		return found;
	};

	const findEstimate = (id: string): EstimateVersion => {
		if (estimate.id !== id) throw new EpciError('not_found', 'missing estimate');
		return estimate;
	};

	// getEstimate looks up by project; the stored version id stays `est-v1`.
	const findEstimateByProject = (projectId: string): EstimateVersion => {
		if (estimate.projectId !== projectId) throw new EpciError('not_found', 'missing estimate');
		return estimate;
	};

	const workflowObjectType = (markdown: string): string => {
		try {
			return parseWorkflowMarkdown(markdown).objectType;
		} catch {
			return '';
		}
	};

	const workflowInputs = (markdown: string): { name: string; type: string }[] => {
		try {
			return parseWorkflowMarkdown(markdown).inputs.map((input) => ({ name: input.name, type: input.type }));
		} catch {
			return [];
		}
	};

	const findTemplate = (templateId: string): ParsedWorkflow & { templateId: string } => {
		const seed = SEED_WORKFLOWS.find((item) => item.id === templateId);
		if (!seed) throw new EpciError('not_found', 'missing template');
		let parsed: ParsedWorkflow;
		try {
			parsed = parseWorkflowMarkdown(seed.markdown);
		} catch {
			throw new EpciError('invalid', 'template markdown does not follow the grammar');
		}
		return { ...parsed, templateId: seed.id };
	};

	const deliverableKindFor = (value: string): DeliverableKind =>
		(value as DeliverableKind) === 'drawing' ||
		(value as DeliverableKind) === 'datasheet' ||
		(value as DeliverableKind) === 'calculation' ||
		(value as DeliverableKind) === 'report' ||
		(value as DeliverableKind) === 'list' ||
		(value as DeliverableKind) === 'model' ||
		(value as DeliverableKind) === 'procedure'
			? (value as DeliverableKind)
			: 'other';

	const buildTemplatePreview = (templateId: string, inputs: Record<string, string>): TemplatePreview => {
		const template = findTemplate(templateId);
		const included = template.items.filter((item) => isItemIncluded(item, inputs));
		const toItem = (id: string, title: string, owner: string) => ({ id, title, owner });
		return {
			templateId: template.templateId,
			title: template.title,
			inputs: template.inputs.map((input) => ({
				name: input.name,
				type: input.type,
				included: !isInputOff(inputs[input.name]),
			})),
			deliverables: included
				.filter((item) => item.kind === 'activity' || item.creates.length > 0)
				.map((item) => toItem(item.id, item.title, item.owner)),
			tasks: included
				.filter((item) => item.kind === 'task' || item.kind === 'gate')
				.map((item) => toItem(item.id, item.title, item.owner)),
			studies: included.filter((item) => item.kind === 'study').map((item) => toItem(item.id, item.title, item.owner)),
		};
	};

	const computeEstimateLines = (current: EstimateVersion): EstimateComputation => {
		const library = normLibraryV1();
		const byId = new Map(library.activityTypes.map((item) => [item.id, item]));
		const perDiscipline: Record<string, number> = {};
		const perBlock: Record<string, number> = {};
		const hoursByLine = new Map<string, number>();
		const percentLines: { line: EstimateLine; percent: number; basis: string }[] = [];
		let deliverableBasis = 0;
		let nonPercentTotal = 0;
		for (const line of current.lines) {
			if (line.included === false) {
				hoursByLine.set(line.id, 0);
				continue;
			}
			const activity = byId.get(line.activityTypeId);
			if (activity?.percentOf) {
				percentLines.push({ line, percent: activity.percentOf.percent, basis: activity.percentOf.basis });
				continue;
			}
			let hours: number;
			if (line.quantity === undefined && line.quantityMod === undefined) {
				hours = line.normHours ?? 0;
			} else if (line.quantityMod !== undefined) {
				const normNew = activity?.normNew ?? activity?.normMod ?? line.normHours;
				const normMod = activity?.normMod ?? activity?.normNew ?? line.normHours;
				hours = (line.quantity ?? 0) * normNew + line.quantityMod * normMod;
			} else {
				const quantity = line.quantity ?? 0;
				const norm =
					(line.mode === 'new' ? (activity?.normNew ?? activity?.normMod) : (activity?.normMod ?? activity?.normNew)) ??
					line.normHours;
				hours = quantity * norm;
			}
			hoursByLine.set(line.id, hours);
			nonPercentTotal += hours;
			if (activity?.producesDeliverableKind) deliverableBasis += hours;
		}
		for (const item of percentLines) {
			const basis = item.basis === 'as_built_deliverables' ? deliverableBasis : nonPercentTotal;
			hoursByLine.set(item.line.id, (item.percent / 100) * basis);
		}
		let totalHours = 0;
		for (const line of current.lines) {
			const hours = hoursByLine.get(line.id) ?? 0;
			if (line.included === false) continue;
			totalHours += hours;
			perDiscipline[line.disciplineId] = (perDiscipline[line.disciplineId] ?? 0) + hours;
			const block = byId.get(line.activityTypeId)?.block ?? 'engineering';
			perBlock[block] = (perBlock[block] ?? 0) + hours;
		}
		return {
			estimateId: current.id,
			lines: current.lines.map((line) => ({ lineId: line.id, hours: hoursByLine.get(line.id) ?? 0 })),
			totalHours,
			perDiscipline,
			perBlock,
		};
	};

	const toDocumentObj = (stored: StoredDocument): DocumentObj => ({
		id: stored.id,
		projectId: stored.projectId,
		typeId: stored.typeId,
		title: stored.title,
		revision: stored.revision,
		statusId: stored.statusId,
		ownerId: stored.ownerId,
		markdown: stored.markdown,
		lint: lintStored(stored),
		reviews: copy(stored.reviews),
	});

	return {
		async getCurrentUser() {
			await latency();
			const user = users.find((item) => item.id === currentUserId);
			if (!user) throw new EpciError('not_found', 'missing user');
			return copy(user);
		},
		async listUsers() {
			await latency();
			return copy(users);
		},
		async switchUser(id) {
			await latency();
			if (!users.some((item) => item.id === id)) throw new EpciError('not_found', 'missing user');
			currentUserId = id;
			record('session', 'switch_user', id);
		},
		async getVocabularies(version = 0) {
			await latency();
			if (version === 1) {
				return copy({
					statuses: STATUSES_V1,
					disciplines: DISCIPLINES_V1,
					units: UNITS_V1,
					roles: ROLES,
					unmapped: [],
				});
			}
			if (savedVocabularies) return copy(savedVocabularies);
			return copy({
				statuses: STATUSES_V0,
				disciplines: DISCIPLINES_V0,
				units: UNITS_V0,
				roles: ROLES,
				unmapped,
			});
		},
		async getNormLibrary(version = 1) {
			await latency();
			const lib = normLibraryV1();
			if (version !== 1 && version !== 0) throw new EpciError('not_found', 'missing norm library');
			if (savedNormLibrary && savedNormLibrary.version === version) return copy(savedNormLibrary);
			if (version === 0)
				return copy({ ...lib, id: 'norm-v0', version: 0, activityTypes: lib.activityTypes.slice(0, 8) });
			return copy(lib);
		},
		async listUnmappedTerms() {
			await latency();
			return copy(unmapped);
		},
		async mapTerm(id, kind) {
			await latency();
			const index = unmapped.findIndex((item) => item.id === id);
			if (index < 0) throw new EpciError('not_found', 'missing term');
			unmapped = unmapped.filter((item) => item.id !== id);
			record(id, 'map_term', kind);
		},
		async parkTerm(id, parked) {
			await latency();
			const term = unmapped.find((item) => item.id === id);
			if (!term) throw new EpciError('not_found', 'missing term');
			term.parked = parked;
			record(id, parked ? 'park_term' : 'unpark_term');
			if (savedVocabularies) {
				savedVocabularies.unmapped = copy(unmapped);
				return copy(savedVocabularies);
			}
			return copy({
				statuses: STATUSES_V0,
				disciplines: DISCIPLINES_V0,
				units: UNITS_V0,
				roles: ROLES,
				unmapped,
			});
		},
		async listDocuments(projectId) {
			await latency();
			return copy(
				documents
					.filter((item) => !projectId || item.projectId === projectId)
					.map((item) => ({
						id: item.id,
						projectId: item.projectId,
						typeId: item.typeId,
						title: item.title,
						revision: item.revision,
						statusId: item.statusId,
						ownerId: item.ownerId,
					})),
			);
		},
		async createDocument(projectId, typeId, title) {
			await latency();
			const type = DOCUMENT_TYPES.find((item) => item.id === typeId);
			if (!type) throw new EpciError('invalid', 'unknown document type');
			if (title.trim().length === 0) throw new EpciError('invalid', 'document needs a title');
			const nextNumber = Math.max(0, ...documents.map((item) => Number(item.id.replace(/^DOC-0*/, '')) || 0)) + 1;
			const id = `DOC-${String(nextNumber).padStart(4, '0')}`;
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(
					DOCUMENT_TYPES.find((item) => item.id === typeId)!
						.markdownTemplate.replace('DOC-0000', id)
						.replace(/^title: .*$/m, `title: ${title}`),
				);
			} catch {
				throw new EpciError('invalid', 'document template does not follow the grammar');
			}
			parsed.frontMatter.revision = 'A';
			const markdown = serialiseDoc(parsed);
			const stored: StoredDocument = {
				id,
				projectId,
				typeId,
				title,
				revision: 'A',
				statusId: 'st-draft',
				ownerId: currentUserId,
				markdown,
				revisions: [{ revision: 'A', markdown, at: now(), byId: currentUserId }],
				reviews: [],
			};
			documents.push(stored);
			record(id, 'create_document', typeId);
			return copy(toDocumentObj(stored));
		},
		async getDocument(id) {
			await latency();
			return copy(toDocumentObj(findDocument(id)));
		},
		async saveDocument(id, markdown, baseRevision) {
			await latency();
			const stored = findDocument(id);
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			if (parsed.frontMatter.id !== id) throw new EpciError('invalid', 'document id mismatch');
			if (stored.revision !== baseRevision) throw new EpciError('conflict', 'document changed since load');
			const revision = nextRevision(stored.revision);
			parsed.frontMatter.revision = revision;
			const canonical = serialiseDoc(parsed);
			stored.markdown = canonical;
			stored.revision = revision;
			stored.title = parsed.frontMatter.title;
			stored.revisions.push({ revision, markdown: canonical, at: now(), byId: currentUserId });
			record(id, 'save_document', `revision ${revision}`);
			const result = copy(toDocumentObj(stored));
			// Guide, don't gate: ownership and handovers are advisory. The
			// save always succeeds; the editor is recorded on the revision
			// (byId) and an optional notice names the way past.
			const openOutbound = handovers.find(
				(item) => item.documentId === id && item.state === 'open' && item.toId !== currentUserId,
			);
			if (openOutbound) {
				const holder = users.find((item) => item.id === openOutbound.toId)?.name ?? openOutbound.toId;
				result.notice = `This document is handed over to ${holder}. You can keep editing here; the handover stays open for them.`;
			} else if (stored.ownerId !== currentUserId) {
				const owner = users.find((item) => item.id === stored.ownerId)?.name ?? stored.ownerId;
				result.notice = `You are not the owner of this document (owner: ${owner}). Your edit is saved and recorded as yours; share it with the owner if you want them to take it from here.`;
			}
			return result;
		},
		async changeDocumentStatus(id, statusId, override) {
			await latency();
			const stored = findDocument(id);
			if (!statusId || statusId.trim().length === 0) throw new EpciError('invalid', 'unknown document status');
			const status =
				STATUSES_V1.find((item) => item.id === statusId) ??
				STATUSES_V1.find(
					(item) =>
						item.code.toLowerCase() === statusId.toLowerCase() || item.label.toLowerCase() === statusId.toLowerCase(),
				);
			if (!status) throw new EpciError('invalid', 'unknown document status');
			// Lint never blocks: warnings are returned, not thrown.
			const warnings = lintStored(stored);
			const reason = override?.reason?.trim() ?? '';
			if ((status.kind === 'issued' || status.kind === 'approved') && warnings.length > 0 && reason.length === 0) {
				throw new EpciError(
					'invalid',
					`issuing to ${status.label} with ${warnings.length} lint warning(s) needs a reason; retry with override:{reason} explaining why. The warnings are returned with the change.`,
				);
			}
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(stored.markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			const revision = nextRevision(stored.revision);
			parsed.frontMatter.status = status.label;
			parsed.frontMatter.revision = revision;
			const canonical = serialiseDoc(parsed);
			stored.markdown = canonical;
			stored.revision = revision;
			stored.statusId = status.id;
			stored.revisions.push({
				revision,
				markdown: canonical,
				at: now(),
				byId: currentUserId,
				...(reason.length > 0 ? { note: reason } : {}),
			});
			record(id, 'change_document_status', reason.length > 0 ? reason : `status ${status.label}`);
			return { document: copy(toDocumentObj(stored)), warnings: copy(warnings) };
		},
		async attestReview(docId, attestation) {
			await latency();
			const stored = findDocument(docId);
			if (attestation.depth !== 'skim' && attestation.depth !== 'full') {
				throw new EpciError('invalid', 'unknown review depth');
			}
			const sections = attestation.sectionsReviewed ?? [];
			if (!Array.isArray(sections)) throw new EpciError('invalid', 'sectionsReviewed must be an array');
			const note = attestation.note?.trim() ?? '';
			const entry: Attestation = {
				id: `attestation-${attestSeq++}`,
				byId: currentUserId,
				at: now(),
				depth: attestation.depth,
				sectionsReviewed: copy(sections),
				...(note.length > 0 ? { note } : {}),
			};
			stored.reviews.push(entry);
			record(docId, 'attest_review', note.length > 0 ? note : entry.depth);
			return copy(toDocumentObj(stored));
		},
		async listRevisions(id) {
			await latency();
			return copy(findDocument(id).revisions);
		},
		async lintDocument(id) {
			await latency();
			return lintStored(findDocument(id));
		},
		async listDocumentTypes() {
			await latency();
			return copy(DOCUMENT_TYPES);
		},
		async listAudit(objectId) {
			await latency();
			return copy(audit.filter((entry) => entry.objectId === objectId));
		},
		async listHandovers(documentId) {
			await latency();
			return copy(handovers.filter((item) => !documentId || item.documentId === documentId));
		},
		async buildContextPack(documentId) {
			await latency();
			return copy(buildContext(findDocument(documentId)));
		},
		async createHandover(input) {
			await latency();
			const stored = findDocument(input.documentId);
			// Handover kind is free text (guide, don't gate): 'continue',
			// 'review' and 'input' are the named kinds, 'other' or any text
			// is allowed. Only an empty kind is invalid.
			if (!input.kind || input.kind.trim().length === 0) {
				throw new EpciError('invalid', 'handover kind required');
			}
			if (!users.some((item) => item.id === input.toId)) {
				throw new EpciError('invalid', 'missing handover recipient');
			}
			const handover: Handover = {
				id: `handover-${handoverSeq++}`,
				projectId: stored.projectId,
				kind: input.kind,
				documentId: input.documentId,
				...(input.sectionIds !== undefined && input.sectionIds.length > 0
					? { sectionIds: copy(input.sectionIds) }
					: {}),
				...(input.rowIds !== undefined && input.rowIds.length > 0 ? { rowIds: copy(input.rowIds) } : {}),
				fromId: currentUserId,
				toId: input.toId,
				note: input.note,
				expectation: input.expectation,
				contextPack: buildContext(stored),
				state: 'open',
				createdAt: now(),
				...(input.dueAt !== undefined && input.dueAt.length > 0 ? { dueAt: input.dueAt } : {}),
			};
			handovers.push(handover);
			record(handover.id, 'create_handover', input.documentId);
			return copy(handover);
		},
		async respondHandover(handoverId, action) {
			await latency();
			const handover = findHandover(handoverId);
			if (action !== 'accept' && action !== 'decline' && action !== 'done') {
				throw new EpciError('invalid', 'unknown handover action');
			}
			if (handover.state !== 'open') {
				throw new EpciError('invalid', 'handover is not open');
			}
			// The sender may decline their own still-open handover (a recall).
			if (handover.fromId === currentUserId && action === 'decline') {
				handover.state = 'recalled';
				record(handover.id, 'recall_handover', action);
				return copy(handover);
			}
			if (handover.toId !== currentUserId) {
				throw new EpciError('forbidden', 'handover belongs to another user');
			}
			const wholeDocument = (handover.sectionIds ?? []).length === 0 && (handover.rowIds ?? []).length === 0;
			handover.state = action === 'accept' ? 'accepted' : action === 'done' ? 'done' : 'declined';
			record(handover.id, 'respond_handover', action);
			if (action === 'accept' && wholeDocument) {
				const stored = findDocument(handover.documentId);
				stored.ownerId = currentUserId;
				record(handover.documentId, 'accept_handover', handover.id);
			}
			return copy(handover);
		},
		async promoteChecklistItem(documentId, itemId) {
			await latency();
			const stored = findDocument(documentId);
			assertNotHandedOver(documentId);
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(stored.markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			let item: ParsedDoc['sections'][number]['blocks'][number] | undefined;
			for (const section of parsed.sections) {
				for (const block of section.blocks) {
					if (block.kind === 'item' && block.id === itemId) item = block;
				}
			}
			if (item?.kind !== 'item') throw new EpciError('not_found', 'missing checklist item');
			if (item.task) throw new EpciError('conflict', 'checklist item already promoted');
			const discipline = disciplineForRole(item.role);
			const assignee = discipline ? assigneeForDiscipline(discipline) : '';
			const task: EpciTask = {
				id: `task-${taskSeq++}`,
				projectId: stored.projectId,
				title: item.text || stored.title,
				discipline,
				assignee,
				assigned: assignee.length > 0,
				source: { type: 'checklist_item', id: `${documentId}#${itemId}` },
				status: 'open',
				createdAt: now(),
				createdBy: currentUserId,
			};
			tasks.push(task);
			item.task = task.id;
			const revision = nextRevision(stored.revision);
			parsed.frontMatter.revision = revision;
			const canonical = serialiseDoc(parsed);
			stored.markdown = canonical;
			stored.revision = revision;
			stored.revisions.push({ revision, markdown: canonical, at: now(), byId: currentUserId });
			record(documentId, 'promote_checklist_item', task.id);
			record(task.id, 'create_task', 'checklist_item');
			return copy(task);
		},
		async startChecklistRun(templateDocumentId) {
			await latency();
			const template = findDocument(templateDocumentId);
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(template.markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			if (parsed.kind !== 'checklist') throw new EpciError('invalid', 'template is not a checklist');
			const nextNumber = Math.max(0, ...documents.map((item) => Number(item.id.replace(/^DOC-0*/, '')) || 0)) + 1;
			const id = `DOC-${String(nextNumber).padStart(4, '0')}`;
			parsed.frontMatter.id = id;
			parsed.frontMatter.revision = 'A';
			parsed.frontMatter.status = 'draft';
			parsed.frontMatter.owner = currentUserId;
			const markdown = serialiseDoc(parsed);
			const stored: StoredDocument = {
				id,
				projectId: template.projectId,
				typeId: template.typeId,
				title: template.title,
				revision: 'A',
				statusId: 'st-draft',
				ownerId: currentUserId,
				markdown,
				revisions: [{ revision: 'A', markdown, at: now(), byId: currentUserId }],
				reviews: [],
			};
			documents.push(stored);
			record(id, 'start_checklist_run', templateDocumentId);
			return copy(toDocumentObj(stored));
		},
		async promoteWorksheetRow(documentId, rowId) {
			await latency();
			const stored = findDocument(documentId);
			assertNotHandedOver(documentId);
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(stored.markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			if (parsed.kind !== 'worksheet' || !parsed.worksheet) {
				throw new EpciError('invalid', 'document is not a worksheet');
			}
			const columns = parsed.frontMatter.columns ?? [];
			if (columns.some((column) => column.promotes === 'estimate_line')) {
				throw new EpciError(
					'invalid',
					'row promotes estimate_line, but estimate promotion is not available yet; estimate RPCs are a later wave',
				);
			}
			const row = parsed.worksheet.rows.find((item) => item.id === rowId);
			if (!row) throw new EpciError('not_found', 'missing worksheet row');
			const key = `${documentId}:${rowId}`;
			if (promotedRows.has(key)) throw new EpciError('conflict', 'worksheet row already promoted');
			const recommendation = (row.cells.recommendation ?? '').trim();
			const title = recommendation.length > 0 ? recommendation : `Recommendation ${rowId}`;
			const ownerColumn = columns.find((column) => column.type === 'role')?.id ?? 'owner';
			const ownerValue = (row.cells[ownerColumn] ?? '').trim();
			const discipline = disciplineForRole(ownerValue);
			let assignee = discipline ? assigneeForDiscipline(discipline) : '';
			if (!assignee && ownerValue) {
				assignee =
					users.find((item) => item.id === ownerValue)?.id ??
					users.find((item) => item.name.toLowerCase() === ownerValue.toLowerCase())?.id ??
					'';
			}
			const task: EpciTask = {
				id: `task-${taskSeq++}`,
				projectId: stored.projectId,
				title,
				discipline,
				assignee,
				assigned: assignee.length > 0,
				source: { type: 'worksheet_row', id: `${documentId}#${rowId}` },
				status: 'open',
				createdAt: now(),
				createdBy: currentUserId,
			};
			tasks.push(task);
			promotedRows.set(key, task.id);
			record(documentId, 'promote_worksheet_row', task.id);
			record(task.id, 'create_task', 'worksheet_row');
			return copy(task);
		},
		async checkRelease(packageDocumentId) {
			await latency();
			const stored = findDocument(packageDocumentId);
			let parsed: ParsedDoc;
			try {
				parsed = parseDoc(stored.markdown);
			} catch {
				throw new EpciError('invalid', 'document markdown does not follow the grammar');
			}
			const lint = lintStored(stored);
			// Section readiness travels as a `state=` section flag
			// (`## Title {#id state=ready}`); a section is ready only when
			// its flag reads exactly `ready`. Lint must also be clean.
			const conditions: ReleaseCheck['conditions'] = parsed.sections.map((section) => ({
				id: `section:${section.id}`,
				label: `Section ${section.title}`,
				satisfied: section.flags.state === 'ready',
				message:
					section.flags.state === 'ready'
						? 'section state is ready'
						: `section state is ${section.flags.state ?? 'not_started'}`,
			}));
			conditions.push({
				id: 'lint-clean',
				label: 'Lint clean',
				satisfied: lint.length === 0,
				message: lint.length === 0 ? 'lint is clean' : `${lint.length} lint finding(s)`,
			});
			const ready = conditions.every((condition) => condition.satisfied);
			record(packageDocumentId, 'check_release', ready ? 'ready' : 'not ready');
			return { ready, conditions, lint: copy(lint) };
		},
		async getEstimate(projectId) {
			await latency();
			return copy(findEstimateByProject(projectId));
		},
		async saveEstimateLine(estimateId, line) {
			await latency();
			const current = findEstimate(estimateId);
			if (current.frozen) throw new EpciError('conflict', 'estimate is frozen');
			if (!line.id || line.id.trim().length === 0) throw new EpciError('invalid', 'estimate line needs an id');
			if (!line.activityTypeId || line.activityTypeId.trim().length === 0) {
				throw new EpciError('invalid', 'estimate line needs an activity type');
			}
			if (line.mode !== 'new' && line.mode !== 'modification') {
				throw new EpciError('invalid', 'unknown estimate line mode');
			}
			const library = normLibraryV1();
			if (!library.activityTypes.some((item) => item.id === line.activityTypeId)) {
				throw new EpciError('invalid', 'unknown activity type');
			}
			const stored: EstimateLine = copy(line);
			if (stored.projectId === undefined || stored.projectId === '') stored.projectId = current.projectId;
			const index = current.lines.findIndex((item) => item.id === stored.id);
			if (index >= 0) current.lines[index] = stored;
			else current.lines.push(stored);
			record(current.id, 'save_estimate_line', stored.id);
			return copy(stored);
		},
		async computeEstimate(estimateId) {
			await latency();
			return computeEstimateLines(findEstimate(estimateId));
		},
		async freezeEstimate(estimateId) {
			await latency();
			const current = findEstimate(estimateId);
			if (current.frozen) throw new EpciError('conflict', 'estimate already frozen');
			const computation = computeEstimateLines(current);
			const library = normLibraryV1();
			const byId = new Map(library.activityTypes.map((item) => [item.id, item]));
			const hoursByLine = new Map(computation.lines.map((item) => [item.lineId, item.hours]));
			current.frozen = true;
			current.normLibraryVersion = library.version;
			record(current.id, 'freeze_estimate', `norm v${library.version}`);
			for (const line of current.lines) {
				if (line.included === false) continue;
				const hours = hoursByLine.get(line.id) ?? 0;
				const disciplineDef = DISCIPLINES_V1.find((item) => item.id === line.disciplineId);
				const discipline = disciplineDef?.name ?? line.disciplineId;
				const existing = tasks.find(
					(item) => item.source.type === 'estimate_line' && item.source.id === `${current.id}#${line.id}`,
				);
				if (existing) {
					existing.budgetHours = hours;
					record(existing.id, 'update_task', 'budget_hours');
					continue;
				}
				const assignee = assigneeForDiscipline(discipline);
				const task: EpciTask = {
					id: `task-${taskSeq++}`,
					projectId: current.projectId,
					title: byId.get(line.activityTypeId)?.name ?? line.activityTypeId,
					discipline,
					assignee,
					assigned: assignee.length > 0,
					source: { type: 'estimate_line', id: `${current.id}#${line.id}` },
					status: 'open',
					createdAt: now(),
					createdBy: currentUserId,
					budgetHours: hours,
				};
				tasks.push(task);
				record(task.id, 'create_task', 'estimate_line');
			}
			return copy(current);
		},
		async listTasks(projectId) {
			await latency();
			return copy(tasks.filter((item) => !projectId || item.projectId === projectId));
		},
		async listMyWork() {
			await latency();
			const mine = tasks.filter((item) => item.assignee === currentUserId);
			const handoverRows: EpciTask[] = handovers
				.filter((item) => item.toId === currentUserId && item.state === 'open')
				.map((item) => ({
					id: item.id,
					projectId: item.projectId,
					title: item.note.length > 0 ? item.note : `Handover: ${item.documentId}`,
					discipline: '',
					assignee: item.toId,
					assigned: true,
					source: { type: 'handover', id: item.id },
					status: item.state,
					createdAt: item.createdAt,
					createdBy: item.fromId,
				}));
			return copy([...mine, ...handoverRows]);
		},
		async updateTask(id, patch) {
			await latency();
			const task = findTask(id);
			if (patch.title !== undefined) {
				if (patch.title.trim().length === 0) throw new EpciError('invalid', 'task title required');
				task.title = patch.title;
			}
			if (patch.status !== undefined) task.status = patch.status;
			if (patch.discipline !== undefined) task.discipline = patch.discipline;
			if (patch.assignee !== undefined) {
				task.assignee = patch.assignee;
				task.assigned = patch.assignee.length > 0;
			}
			record(task.id, 'update_task');
			return copy(task);
		},
		async listTags(projectId) {
			await latency();
			return copy(tags.filter((item) => !projectId || item.projectId === projectId));
		},
		async saveVocabulary(vocabularies, note) {
			await latency();
			if (!vocabularies || !Array.isArray(vocabularies.statuses) || !Array.isArray(vocabularies.disciplines)) {
				throw new EpciError('invalid', 'vocabulary required; save the current vocabularies with a note');
			}
			savedVocabularies = copy(vocabularies);
			unmapped = copy(vocabularies.unmapped ?? []);
			bumpCompanyData('vocabulary', 'save_vocabulary', note ?? '');
			return copy(savedVocabularies);
		},
		async saveNormLibrary(library, note) {
			await latency();
			if (!library || !library.id || library.id.trim().length === 0) {
				throw new EpciError('invalid', 'norm library needs an id');
			}
			if (!Array.isArray(library.activityTypes)) {
				throw new EpciError('invalid', 'norm library needs activity types');
			}
			savedNormLibrary = copy(library);
			bumpCompanyData(library.id, 'save_norm_library', note ?? '');
			return copy(savedNormLibrary);
		},
		async getPolicy() {
			await latency();
			return copy(policy);
		},
		async savePolicy(next, note) {
			await latency();
			if (!next || (next.reviewDefaultDepth !== 'skim' && next.reviewDefaultDepth !== 'full')) {
				throw new EpciError('invalid', 'review depth must be skim or full; anything else stays as a note');
			}
			policy = copy(next);
			if (!policy.id || policy.id.trim().length === 0) policy.id = 'company-policy';
			bumpCompanyData(policy.id, 'save_policy', note ?? '');
			return copy(policy);
		},
		async compileRequisition(packageDocId) {
			await latency();
			findDocument(packageDocId);
			record(packageDocId, 'compile_requisition');
			return {
				packageDocId,
				sections: copy(REQUISITION_SECTION_TEXTS),
			};
		},
		async importCompanyData(source) {
			await latency();
			if (source !== 'sample') throw new EpciError('invalid', 'unknown import source');
			const deltas: CompanyImportSession['deltas'] = [
				{
					id: 'delta-statuses',
					kind: 'vocabulary',
					label: `Statuses ${STATUSES_V0.length} -> ${STATUSES_V1.length}`,
					detail: 'Staged v0 statuses are replaced by the v1 status set.',
				},
				{
					id: 'delta-disciplines',
					kind: 'vocabulary',
					label: `Disciplines ${DISCIPLINES_V0.length} -> ${DISCIPLINES_V1.length}`,
					detail: 'Duplicate KZ code is resolved: Completion becomes KY.',
				},
				{
					id: 'delta-units',
					kind: 'vocabulary',
					label: `Units ${UNITS_V0.length} -> ${UNITS_V1.length}`,
					detail: 'Staged v0 units are replaced by the v1 unit set.',
				},
				{
					id: 'delta-terms',
					kind: 'vocabulary',
					label: `${unmapped.length} unmapped terms`,
					detail: 'Each term must be mapped before publish.',
				},
				{
					id: 'delta-norms',
					kind: 'norm-library',
					label: `Norm library v0 -> v1 (${normLibraryV1().activityTypes.length} activity types)`,
					detail: 'Staged v0 norm library is replaced by the v1 library.',
				},
				{
					id: 'delta-workflows',
					kind: 'workflow',
					label: `${SEED_WORKFLOWS.length} workflow templates`,
					detail: 'Seed workflow templates are staged for project creation.',
				},
			];
			importSession = {
				id: `import-${importSeq++}`,
				source,
				state: 'imported',
				deltas,
				unmappedCount: unmapped.length,
				version: companyDataVersion,
				parkedIds: unmapped.filter((item) => item.parked).map((item) => item.id),
			};
			record(importSession.id, 'import_company_data', source);
			return copy(importSession);
		},
		async publishCompanyData(note) {
			await latency();
			// Guide, don't gate: parked unmapped terms publish with a warning
			// in the changelog note; only unparked unmapped terms block.
			const blocking = unmapped.filter((item) => !item.parked);
			if (blocking.length > 0) {
				throw new EpciError(
					'invalid',
					`${blocking.length} unmapped terms remain; map them, or park them (parked terms publish with a note) and publish again`,
				);
			}
			const user = users.find((item) => item.id === currentUserId);
			const role = user ? ROLES.find((item) => item.id === user.roleId) : undefined;
			if (!role?.rights.includes('approve_company_data')) {
				throw new EpciError('forbidden', 'approver role required to publish company data');
			}
			const parkedIds = unmapped.filter((item) => item.parked).map((item) => item.id);
			const publishNote =
				parkedIds.length > 0
					? `${note} (published with ${parkedIds.length} parked unmapped term(s): ${parkedIds.join(', ')}; map or park the rest later)`
					: note;
			companyDataVersion += 1;
			companyDataNote = publishNote;
			companyDataApprovedBy = currentUserId;
			companyDataAt = now();
			const entry = {
				id: `changelog-${changelogSeq++}`,
				version: companyDataVersion,
				note: publishNote,
				approvedBy: currentUserId,
				at: companyDataAt,
			};
			changelog.push(entry);
			if (importSession) {
				importSession.state = 'published';
				importSession.parkedIds = parkedIds;
			}
			record('company-data', 'publish_company_data', `v${companyDataVersion}`);
			return copy({
				version: companyDataVersion,
				note: companyDataNote,
				approvedBy: companyDataApprovedBy,
				at: companyDataAt,
				changelog,
			});
		},
		async listWorkflowTemplates() {
			await latency();
			return copy(
				SEED_WORKFLOWS.map((seed) => ({
					id: seed.id,
					title: seed.title,
					markdown: seed.markdown,
					objectType: workflowObjectType(seed.markdown),
					inputs: workflowInputs(seed.markdown),
				})),
			);
		},
		async getWorkflowTemplate(templateId) {
			await latency();
			const template = findTemplate(templateId);
			const seed = SEED_WORKFLOWS.find((item) => item.id === templateId);
			if (!seed) throw new EpciError('not_found', 'missing workflow template');
			return copy({
				id: seed.id,
				title: seed.title,
				markdown: seed.markdown,
				objectType: template.objectType,
				inputs: template.inputs.map((input) => ({ name: input.name, type: input.type })),
			});
		},
		async previewTemplate(templateId, inputs) {
			await latency();
			return copy(buildTemplatePreview(templateId, inputs ?? {}));
		},
		async createProjectFromTemplate(templateId, inputs) {
			await latency();
			const template = findTemplate(templateId);
			const preview = buildTemplatePreview(templateId, inputs ?? {});
			const projectId = `proj-${templateId}-${projectSeq++}`;
			const title = inputs?.['Project name'] || template.title;
			const projectTasks: EpciTask[] = preview.tasks.map((item) => {
				const discipline = disciplineForRole(item.owner);
				const assignee = discipline ? assigneeForDiscipline(discipline) : '';
				return {
					id: `task-${taskSeq++}`,
					projectId,
					title: item.title,
					discipline,
					assignee,
					assigned: assignee.length > 0,
					source: { type: 'manual', id: `${templateId}#${item.id}` },
					status: 'open',
					createdAt: now(),
					createdBy: currentUserId,
				};
			});
			tasks.push(...projectTasks);
			const projectDeliverables: EpciDeliverable[] = preview.deliverables.map((item) => ({
				id: `deliverable-${deliverableSeq++}`,
				projectId,
				title: item.title,
				kind: 'other',
				status: 'placeholder',
			}));
			deliverables.push(...projectDeliverables);
			const rawTags = inputs?.['Tags'] ?? '';
			const tags = rawTags
				.split(',')
				.map((tag) => tag.trim())
				.filter((tag) => tag.length > 0);
			const project: EpciProject = {
				id: projectId,
				title,
				templateId: templateId,
				companyDataVersion,
				inputs: copy(inputs ?? {}),
				tasks: copy(projectTasks),
				deliverables: copy(projectDeliverables),
				tags,
			};
			projects.push(project);
			record(projectId, 'create_project_from_template', templateId);
			return copy(project);
		},
		async listFindings(projectId) {
			await latency();
			return copy(findings.filter((item) => !projectId || item.projectId === projectId));
		},
		async dismissFinding(id, reason) {
			await latency();
			const finding = findFinding(id);
			if (reason.trim().length === 0) throw new EpciError('invalid', 'dismiss reason required');
			if (finding.state !== 'open') throw new EpciError('invalid', 'finding is not open');
			finding.state = 'dismissed';
			record(finding.id, 'dismiss_finding', reason);
			return copy(finding);
		},
		async getProposal(id) {
			await latency();
			return copy(findProposal(id));
		},
		async decideProposal(id, decision) {
			await latency();
			const proposal = findProposal(id);
			if (proposal.state !== 'pending') throw new EpciError('invalid', 'proposal is not pending');
			if (decision !== 'accept' && decision !== 'reject') {
				throw new EpciError('invalid', 'unknown proposal decision');
			}
			if (decision === 'reject') {
				proposal.state = 'rejected';
				record(proposal.id, 'reject_proposal');
				return copy(proposal);
			}
			for (const change of proposal.changes) applyChange(proposal, change);
			proposal.state = 'accepted';
			record(proposal.id, 'accept_proposal');
			if (proposal.findingId) {
				const linked = findings.find((item) => item.id === proposal.findingId);
				if (linked) {
					linked.state = 'resolved';
					recordAgent(linked.id, 'resolve_finding', proposal.id);
				}
			}
			return copy(proposal);
		},
		async listDeliverables(projectId) {
			await latency();
			return copy(deliverables.filter((item) => !projectId || item.projectId === projectId));
		},
		async updateDeliverable(id, patch) {
			await latency();
			const deliverable = findDeliverable(id);
			if (patch.title !== undefined) {
				if (patch.title.trim().length === 0) throw new EpciError('invalid', 'deliverable title required');
				deliverable.title = patch.title;
			}
			if (patch.status !== undefined) {
				if (patch.status.trim().length === 0) throw new EpciError('invalid', 'deliverable status required');
				deliverable.status = patch.status as EpciDeliverable['status'];
			}
			if (patch.kind !== undefined) {
				if (!DELIVERABLE_KINDS.includes(patch.kind as EpciDeliverable['kind'])) {
					throw new EpciError(
						'invalid',
						`unknown deliverable kind ${patch.kind}; use one of ${DELIVERABLE_KINDS.join(', ')} (or Other / Add as note)`,
					);
				}
				deliverable.kind = patch.kind as EpciDeliverable['kind'];
			}
			record(deliverable.id, 'update_deliverable');
			return copy(deliverable);
		},
		async listComments(documentId, options) {
			await latency();
			findDocument(documentId);
			const includeResolved = options?.includeResolved ?? false;
			return copy(commentsFor(documentId).filter((item) => includeResolved || !item.resolved));
		},
		async addComment(documentId, anchor, body) {
			await latency();
			findDocument(documentId);
			if (!body || body.trim().length === 0) throw new EpciError('invalid', 'comment body required');
			if (!anchor?.blockId || anchor.blockId.trim().length === 0)
				throw new EpciError('invalid', 'anchor block required');
			const comment: Comment = {
				id: `comment-${commentsSeq++}`,
				documentId,
				anchor: copy(anchor),
				authorId: currentUserId,
				body,
				at: now(),
				resolved: false,
				replies: [],
			};
			commentsFor(documentId).push(comment);
			record(comment.id, 'add_comment', documentId);
			return copy(comment);
		},
		async replyComment(commentId, body) {
			await latency();
			const { comment } = findComment(commentId);
			if (!body || body.trim().length === 0) throw new EpciError('invalid', 'comment body required');
			comment.replies.push({
				id: `reply-${comment.id}-${comment.replies.length + 1}`,
				authorId: currentUserId,
				body,
				at: now(),
			});
			record(comment.id, 'reply_comment', commentId);
			return copy(comment);
		},
		async resolveComment(commentId) {
			await latency();
			const { comment } = findComment(commentId);
			comment.resolved = !comment.resolved;
			record(comment.id, comment.resolved ? 'resolve_comment' : 'reopen_comment', commentId);
			return copy(comment);
		},
		async addSuggestion(input) {
			await latency();
			findDocument(input.documentId);
			if (!input.anchor?.blockId || input.anchor.blockId.trim().length === 0) {
				throw new EpciError('invalid', 'anchor block required');
			}
			if (input.kind !== 'insert' && input.kind !== 'delete' && input.kind !== 'replace') {
				throw new EpciError('invalid', 'unknown suggestion kind');
			}
			const suggestion: Suggestion = {
				...copy(input),
				id: input.id ?? `suggestion-${suggestionSeq++}`,
				at: input.at ?? now(),
				state: 'pending',
			};
			suggestionsFor(input.documentId).push(suggestion);
			record(suggestion.id, 'add_suggestion', input.documentId);
			return copy(suggestion);
		},
		async listSuggestions(documentId, authorId) {
			await latency();
			findDocument(documentId);
			return copy(suggestionsFor(documentId).filter((item) => !authorId || item.authorId === authorId));
		},
		async decideSuggestion(id, decision) {
			await latency();
			const { suggestion } = findSuggestion(id);
			if (suggestion.state !== 'pending') throw new EpciError('invalid', 'suggestion is not pending');
			if (decision !== 'accept' && decision !== 'reject') {
				throw new EpciError('invalid', 'unknown suggestion decision');
			}
			const next = decision === 'accept' ? 'accepted' : 'rejected';
			suggestion.state = next;
			record(suggestion.id, decision === 'accept' ? 'accept_suggestion' : 'reject_suggestion', id);
			return copy(suggestion);
		},
		async decideAllSuggestions(documentId, decision, authorId) {
			await latency();
			findDocument(documentId);
			if (decision !== 'accept' && decision !== 'reject') {
				throw new EpciError('invalid', 'unknown suggestion decision');
			}
			const next = decision === 'accept' ? 'accepted' : 'rejected';
			const decided: Suggestion[] = [];
			for (const suggestion of suggestionsFor(documentId)) {
				if (suggestion.state !== 'pending') continue;
				if (authorId && suggestion.authorId !== authorId) continue;
				suggestion.state = next;
				record(suggestion.id, decision === 'accept' ? 'accept_suggestion' : 'reject_suggestion', documentId);
				decided.push(copy(suggestion));
			}
			return decided;
		},
		async resetDemoData() {
			await latency();
			users = copy(USERS);
			currentUserId = 'u-ola';
			unmapped = copy(UNMAPPED_V0);
			audit = [];
			handovers = [];
			handoverSeq = 1;
			tasks = copy(SEED_TASKS);
			taskSeq = 100;
			promotedRows = new Map<string, string>();
			estimate = { ...copy(SEED_ESTIMATE), frozen: false, normLibraryVersion: 0 };
			findings = seedFindings();
			proposals = seedProposals();
			deliverables = copy(SEED_DELIVERABLES);
			deliverableSeq = 100;
			tags = copy(SEED_TAGS);
			savedVocabularies = null;
			savedNormLibrary = null;
			policy = copy(DEFAULT_POLICY);
			findingSeq = 1;
			importSession = null;
			importSeq = 1;
			companyDataVersion = 0;
			companyDataNote = '';
			companyDataApprovedBy = '';
			companyDataAt = '';
			changelog = [];
			changelogSeq = 1;
			projects = [];
			projectSeq = 1;
			seeded = seedDocuments();
			documents = seeded.documents;
			knownTags = seeded.knownTags;
			commentsByDocument = demoThreads();
			commentsSeq = 1;
			suggestionsByDocument = new Map<string, Suggestion[]>();
			suggestionSeq = 1;
			attestSeq = 1;
			record('demo', 'reset');
		},
	};
}
