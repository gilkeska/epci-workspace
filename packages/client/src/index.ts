import type { Interceptor } from '@connectrpc/connect';
import { createClient } from '@connectrpc/connect';
import { createConnectTransport } from '@connectrpc/connect-web';
import {
	ChatRole,
	CompanyCatalogKind,
	type CompanyObject,
	type CompanyObjectType,
	DocumentService,
	LibraryKind,
	type LibraryObject,
	type LibraryObjectType,
	MessageService,
	type ModuleObject,
	NavigationService,
	OverviewKind,
	PlanNodeKind,
	type ProtoChatMessage,
	type ProtoDocument,
	type ProtoEpciAnchor,
	type ProtoEpciChange,
	type ProtoEpciComment,
	type ProtoEpciContextPack,
	type ProtoEpciDocument,
	type ProtoEpciEstimate,
	type ProtoEpciEstimateLine,
	type ProtoEpciFinding,
	type ProtoEpciHandover,
	type ProtoEpciLintResult,
	type ProtoEpciProposal,
	type ProtoEpciSuggestion,
	type ProtoEpciTag,
	type ProtoEpciTask,
	type ProtoEpciWorkflowInput,
	type ProtoEpciWorkflowTemplate,
	type ProtoEstimateComputation,
	type ProtoOverview,
	type ProtoThread,
	ThreadParentKind as ProtoThreadParentKind,
	type ProtoWorkItem,
	WorkModule as ProtoWorkModule,
	type ProtoWorkModuleView,
	WorkScopeKind as ProtoWorkScopeKind,
	ThreadService,
} from '@epci/proto';
import { throwEpciError } from './epci/errors';
import type {
	Anchor,
	Attestation,
	AuditEntry,
	Comment,
	CompanyData,
	CompanyImportSession,
	CompanyPolicy,
	CompileRequisitionResult,
	DeliverablePatch,
	DocumentObj,
	DocumentRevision,
	DocumentSummary,
	DocumentTypeSummary,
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
	User,
	Vocabularies,
} from './epci/types';
import { fromProtoObject } from './fromObject';

export type {
	Attention,
	CompanyObject,
	DiaryPost,
	LibraryObject,
	MaterialItem,
	ModuleObject,
	Requisition,
	WorkspaceObject,
} from '@epci/proto';
export type { AgentRunEvent, AgentService, AgentSkill } from './epci/agent';
export { createAgentService } from './epci/agent';
export { lintDocument } from './epci/documents/lintDocument';
export type {
	ChecklistItemBlock,
	ColumnDef,
	DecisionBlock,
	DocBlock,
	DocKind,
	DocParseError,
	DocSection,
	FactBlock,
	FrontMatter,
	NoteBlock,
	OpenQuestionBlock,
	ParsedDoc,
	RefBlock,
	TableBlock,
	TextBlock,
	WorksheetRow,
	WorksheetTable,
} from './epci/documents/parseDocumentMarkdown';
export {
	parseDoc,
	repairSectionHeadingMarkdown,
	sectionDisplayTitle,
	serialiseDoc,
} from './epci/documents/parseDocumentMarkdown';
export { EpciConflictError, EpciForbiddenError, EpciNotFoundError, EpciValidationError } from './epci/errors';
export type {
	ActivityKind,
	ActivityType,
	Anchor,
	Attestation,
	AuditEntry,
	Change,
	Comment,
	CommentReply,
	CompanyData,
	CompanyImportSession,
	CompanyPolicy,
	CompileRequisitionResult,
	DeliverableKind,
	DeliverablePatch,
	DisciplineDef,
	DocumentObj,
	DocumentRevision,
	DocumentSummary,
	DocumentTypeDef,
	DocumentTypeSummary,
	EditorKind,
	EpciDeliverable,
	EpciProject,
	EpciTag,
	EpciTask,
	EpciWorkflowTemplate,
	EstimateComputation,
	EstimateLine,
	EstimateLineHours,
	EstimateVersion,
	Finding,
	FindingState,
	Handover,
	LintResult,
	LintRule,
	MonitorConfig,
	NormLibrary,
	Proposal,
	ReleaseCheck,
	ReleaseCondition,
	RequisitionSection,
	RoleDef,
	StateKind,
	StatusDef,
	Suggestion,
	TagKind,
	TaskPatch,
	TaskSource,
	TaskSourceKind,
	TemplatePreview,
	UnitDef,
	UnitKind,
	UnmappedTerm,
	User,
	Vocabularies,
} from './epci/types';
export { HANDOVER_KINDS } from './epci/types';

export type ThreadParentKind = 'unspecified' | 'project' | 'phase';

export type Thread = {
	id: string;
	title: string;
	updatedAtUnixMs: number;
	documentIds: string[];
	parentKind: ThreadParentKind;
	parentId: string;
	archivedAtUnixMs: number;
};

export type GlobalScreen = {
	id: string;
	title: string;
};

export type Project = {
	id: string;
	title: string;
	frameAgreementId: string;
};

export type Phase = {
	id: string;
	projectId: string;
	title: string;
	sortOrder: number;
};

export type Overview = {
	id: string;
	title: string;
	body: string;
};

export type WorkModuleId = 'overview' | 'plan' | 'library' | 'diary' | 'procurement' | 'estimation';

export type WorkScope = { kind: 'project' | 'phase'; id: string };

export type WorkModuleMetric = {
	label: string;
	value: string;
	hint: string;
};

export type WorkModuleRow = {
	id: string;
	title: string;
	detail: string;
	status: string;
};

export type WorkItem = {
	id: string;
	title: string;
	projectTitle: string;
	priority: string;
	status: string;
	startDate: string;
	endDate: string;
	createdBy: string;
	assignee: string;
	assigned: boolean;
	following: boolean;
};

export type WorkModuleView = {
	module: WorkModuleId;
	description: string;
	metrics: WorkModuleMetric[];
	rows: WorkModuleRow[];
	objects: ModuleObject[];
};

export type OverviewTarget =
	| { kind: 'global'; id: string }
	| { kind: 'project'; id: string }
	| { kind: 'phase'; id: string };

export type CreateThreadParent = { kind: Exclude<ThreadParentKind, 'unspecified'>; id: string };

export type ChatMessage = {
	id: string;
	threadId: string;
	role: 'user' | 'assistant';
	body: string;
	createdAtUnixMs: number;
};

export type Document = {
	id: string;
	title: string;
	body: string;
	updatedAtUnixMs: number;
};

export type WorkspaceClient = {
	listThreads: (options?: { includeArchived?: boolean }) => Promise<Thread[]>;
	getThread: (id: string) => Promise<Thread>;
	createThread: (title: string, parent: CreateThreadParent) => Promise<Thread>;
	archiveThread: (id: string) => Promise<Thread>;
	renameThread: (id: string, title: string) => Promise<Thread>;
	listMessages: (threadId: string) => Promise<ChatMessage[]>;
	sendMessage: (threadId: string, body: string) => Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>;
	listDocuments: () => Promise<Document[]>;
	getDocument: (id: string) => Promise<Document>;
	updateDocument: (id: string, body: string) => Promise<Document>;
	listGlobalScreens: () => Promise<GlobalScreen[]>;
	listProjects: () => Promise<Project[]>;
	listPhases: (projectId: string) => Promise<Phase[]>;
	getOverview: (target: OverviewTarget) => Promise<Overview>;
	getWorkModule: (scope: WorkScope, module: WorkModuleId) => Promise<WorkModuleView>;
	listWorkItems: () => Promise<WorkItem[]>;
	createWorkItem: (input: {
		title: string;
		projectTitle: string;
		assignee: string;
		startDate?: string;
		endDate?: string;
	}) => Promise<WorkItem>;
	updateWorkItemStatus: (id: string, status: string) => Promise<WorkItem>;
	updateWorkItem: (input: {
		id: string;
		title?: string;
		status?: string;
		priority?: string;
		startDate?: string;
		endDate?: string;
	}) => Promise<WorkItem>;
	getMasterPlan: (frameAgreementId: string) => Promise<PlanNode[]>;
	getProjectPlan: (scope: WorkScope) => Promise<PlanNode[]>;
	listLibraryRecords: (scope: WorkScope, kind: LibraryKindName) => Promise<LibraryRecord[]>;
	listWorkflows: () => Promise<WorkflowSummary[]>;
	getWorkflow: (id: string) => Promise<Workflow>;
	listCompanyCatalog: (kind: CompanyKindName) => Promise<CompanyRecord[]>;
	getVocabularies: (version?: 0 | 1) => Promise<Vocabularies>;
	getNormLibrary: (version?: number) => Promise<NormLibrary>;
	mapTerm: (id: string, kind: string) => Promise<Vocabularies>;
	getEpciSession: () => Promise<User>;
	listEpciUsers: () => Promise<User[]>;
	switchEpciSession: (id: string) => Promise<User>;
	listEpciDocuments: (projectId?: string) => Promise<DocumentSummary[]>;
	listEpciDocumentTypes: () => Promise<DocumentTypeSummary[]>;
	listEpciWorkflowTemplates: () => Promise<EpciWorkflowTemplate[]>;
	getEpciWorkflowTemplate: (id: string) => Promise<EpciWorkflowTemplate>;
	createEpciDocument: (projectId: string, typeId: string, title: string) => Promise<EpciDocument>;
	getEpciDocument: (id: string) => Promise<EpciDocument>;
	saveEpciDocument: (id: string, markdown: string, baseRevision: string) => Promise<EpciDocument>;
	changeEpciDocumentStatus?: (
		id: string,
		statusId: string,
		override?: { reason: string },
	) => Promise<{ document: EpciDocument; warnings: LintResult[] }>;
	attestEpciReview?: (
		docId: string,
		attestation: { depth: Attestation['depth']; sectionsReviewed: string[]; note?: string },
	) => Promise<EpciDocument>;
	listEpciRevisions: (id: string) => Promise<DocumentRevision[]>;
	lintEpciDocument: (id: string) => Promise<LintResult[]>;
	listEpciAudit: (objectId: string) => Promise<AuditEntry[]>;
	buildEpciContextPack?: (documentId: string) => Promise<Handover['contextPack']>;
	createEpciHandover?: (input: {
		documentId: string;
		kind: Handover['kind'];
		sectionIds?: string[];
		rowIds?: string[];
		toId: string;
		note: string;
		expectation: string;
		dueAt?: string;
	}) => Promise<Handover>;
	respondEpciHandover?: (handoverId: string, action: 'accept' | 'decline' | 'done') => Promise<Handover>;
	listEpciHandovers?: (documentId?: string) => Promise<Handover[]>;
	promoteChecklistItem?: (documentId: string, itemId: string) => Promise<EpciTask>;
	startChecklistRun?: (templateDocumentId: string) => Promise<EpciDocument>;
	promoteWorksheetRow?: (documentId: string, rowId: string) => Promise<EpciTask>;
	checkRelease?: (packageDocumentId: string) => Promise<ReleaseCheck>;
	getEstimate?: (projectId: string) => Promise<EstimateVersion>;
	saveEstimateLine?: (estimateId: string, line: EstimateLine) => Promise<EstimateLine>;
	computeEstimate?: (estimateId: string) => Promise<EstimateComputation>;
	freezeEstimate?: (estimateId: string) => Promise<EstimateVersion>;
	listFindings?: (projectId?: string) => Promise<Finding[]>;
	dismissFinding?: (id: string, reason: string) => Promise<Finding>;
	getProposal?: (id: string) => Promise<Proposal>;
	decideProposal?: (id: string, decision: 'accept' | 'reject') => Promise<{ proposal: Proposal; finding?: Finding }>;
	importCompanyData?: (source: string) => Promise<CompanyImportSession>;
	publishCompanyData?: (note: string) => Promise<CompanyData>;
	previewTemplate?: (templateId: string, inputs: Record<string, string>) => Promise<TemplatePreview>;
	createProjectFromTemplate?: (templateId: string, inputs: Record<string, string>) => Promise<EpciProject>;
	listComments?: (documentId: string, options?: { includeResolved?: boolean }) => Promise<Comment[]>;
	addComment?: (documentId: string, anchor: Anchor, body: string) => Promise<Comment>;
	replyComment?: (commentId: string, body: string) => Promise<Comment>;
	resolveComment?: (commentId: string) => Promise<Comment>;
	listSuggestions?: (documentId: string, authorId?: string) => Promise<Suggestion[]>;
	decideSuggestion?: (id: string, decision: 'accept' | 'reject') => Promise<Suggestion>;
	decideAllSuggestions?: (
		documentId: string,
		decision: 'accept' | 'reject',
		authorId?: string,
	) => Promise<Suggestion[]>;
	listTasks?: (projectId?: string) => Promise<EpciTask[]>;
	listMyWork?: () => Promise<EpciTask[]>;
	updateTask?: (id: string, patch: TaskPatch) => Promise<EpciTask>;
	listDeliverables?: (projectId?: string) => Promise<EpciDeliverable[]>;
	updateDeliverable?: (id: string, patch: DeliverablePatch) => Promise<EpciDeliverable>;
	listTags?: (projectId?: string) => Promise<EpciTag[]>;
	parkTerm?: (id: string, parked: boolean) => Promise<Vocabularies>;
	saveVocabulary?: (vocabularies: Vocabularies, note: string) => Promise<Vocabularies>;
	saveNormLibrary?: (library: NormLibrary, note: string) => Promise<NormLibrary>;
	getPolicy?: () => Promise<CompanyPolicy>;
	savePolicy?: (policy: CompanyPolicy, note: string) => Promise<CompanyPolicy>;
	compileRequisition?: (packageDocId: string) => Promise<CompileRequisitionResult>;
};

export type PlanNodeKindName = 'project' | 'phase' | 'activity-group' | 'activity' | 'task' | 'milestone';

export type PlanNode = {
	id: string;
	parentId: string;
	kind: PlanNodeKindName;
	title: string;
	discipline: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	actualHours: number;
	earnedHours: number;
	plannedPercent: number;
	actualPercent: number;
	projectId: string;
	phaseId: string;
};

export type LibraryKindName = LibraryObjectType;
export type LibraryRecord = LibraryObject;

export type WorkflowSummary = { id: string; title: string; objectType: string };
export type WorkflowField = { name: string; type: string; usedBy: number };
export type WorkflowStep = {
	id: string;
	parentId: string;
	title: string;
	type: string;
	owner: string;
	repeatForEach: string;
	includeWhen: string;
	deps: string;
};
export type Workflow = WorkflowSummary & {
	description: string;
	markdown: string;
	inputs: WorkflowField[];
	conditions: WorkflowField[];
	steps: WorkflowStep[];
};

export type CompanyKindName = CompanyObjectType;
export type CompanyRecord = CompanyObject;

export type EpciDocument = DocumentObj & { updatedAt: string; updatedBy: string; notice?: string };

function toEpciDocumentSummary(item: {
	id: string;
	projectId: string;
	typeId: string;
	title: string;
	revision: string;
	statusId: string;
	ownerId: string;
}): DocumentSummary {
	return {
		id: item.id,
		projectId: item.projectId,
		typeId: item.typeId,
		title: item.title,
		revision: item.revision,
		statusId: item.statusId,
		ownerId: item.ownerId,
	};
}

function toEpciDocument(item: ProtoEpciDocument): EpciDocument {
	return {
		...toEpciDocumentSummary(item),
		markdown: item.markdown,
		lint: [],
		reviews: [],
		updatedAt: item.updatedAt,
		updatedBy: item.updatedBy,
		...(item.notice ? { notice: item.notice } : {}),
	};
}

function toLintResult(item: ProtoEpciLintResult): LintResult {
	return {
		ruleId: item.ruleId,
		severity: item.severity as LintResult['severity'],
		message: item.message,
		...(item.sectionId ? { sectionId: item.sectionId } : {}),
		...(item.rowId ? { rowId: item.rowId } : {}),
	};
}

function toContextPack(item: ProtoEpciContextPack | undefined): Handover['contextPack'] {
	return {
		state: item?.state ?? '',
		openQuestions: [...(item?.openQuestions ?? [])],
		changedSinceLastIssue: [...(item?.changedSinceLastIssue ?? [])],
		sources: [...(item?.sources ?? [])],
	};
}

function toEpciDeliverable(item: {
	id: string;
	projectId: string;
	title: string;
	kind: string;
	status: string;
}): EpciDeliverable {
	return {
		id: item.id,
		projectId: item.projectId,
		title: item.title,
		kind: item.kind as EpciDeliverable['kind'],
		status: item.status as EpciDeliverable['status'],
	};
}

function toEpciTag(item: ProtoEpciTag): EpciTag {
	return {
		id: item.id,
		projectId: item.projectId,
		code: item.code,
		kind: item.kind,
		...(item.description ? { description: item.description } : {}),
		relations: [...item.relations],
	};
}

function toCompanyPolicy(item: {
	id: string;
	reviewDefaultDepth: string;
	safetyTypesFullReview: boolean;
	monitors: { id: string; name: string; enabled: boolean; threshold?: number; autonomy: string }[];
}): CompanyPolicy {
	return {
		id: item.id,
		reviewDefaultDepth: item.reviewDefaultDepth as CompanyPolicy['reviewDefaultDepth'],
		safetyTypesFullReview: item.safetyTypesFullReview,
		monitors: item.monitors.map((monitor) => ({
			id: monitor.id,
			name: monitor.name,
			enabled: monitor.enabled,
			...(monitor.threshold !== undefined ? { threshold: monitor.threshold } : {}),
			autonomy: monitor.autonomy as CompanyPolicy['monitors'][number]['autonomy'],
		})),
	};
}

function toEpciTask(item: ProtoEpciTask): EpciTask {
	return {
		id: item.id,
		projectId: item.projectId,
		title: item.title,
		discipline: item.discipline,
		assignee: item.assignee,
		assigned: item.assigned,
		source: {
			type: (item.source?.type ?? '') as EpciTask['source']['type'],
			id: item.source?.id ?? '',
		},
		status: item.status,
		createdAt: item.createdAt,
		createdBy: item.createdBy,
	};
}

function toEstimateLine(item: ProtoEpciEstimateLine): EstimateLine {
	return {
		id: item.id,
		projectId: item.projectId,
		activityTypeId: item.activityTypeId,
		disciplineId: item.disciplineId,
		unitId: item.unitId,
		...(item.quantity !== undefined ? { quantity: item.quantity } : {}),
		...(item.quantityMod !== undefined ? { quantityMod: item.quantityMod } : {}),
		normHours: item.normHours,
		mode: item.mode as EstimateLine['mode'],
		...(item.included !== undefined ? { included: item.included } : {}),
	};
}

function toEstimate(item: ProtoEpciEstimate): EstimateVersion {
	return {
		id: item.id,
		projectId: item.projectId,
		mode: item.mode as EstimateVersion['mode'],
		lines: item.lines.map(toEstimateLine),
		frozen: item.frozen,
		normLibraryVersion: item.normLibraryVersion,
	};
}

function toEstimateComputation(item: ProtoEstimateComputation): EstimateComputation {
	return {
		estimateId: item.estimateId,
		lines: item.lines.map((line) => ({ lineId: line.lineId, hours: line.hours })),
		totalHours: item.totalHours,
		perDiscipline: { ...item.perDiscipline },
		perBlock: { ...item.perBlock },
	};
}

function toEpciWorkflowInput(item: ProtoEpciWorkflowInput): { name: string; type: string } {
	return { name: item.name, type: item.type };
}

function toEpciWorkflowTemplate(item: ProtoEpciWorkflowTemplate): EpciWorkflowTemplate {
	return {
		id: item.id,
		title: item.title,
		markdown: item.markdown,
		objectType: item.objectType,
		inputs: item.inputs.map(toEpciWorkflowInput),
	};
}

function toHandover(item: ProtoEpciHandover): Handover {
	return {
		id: item.id,
		projectId: item.projectId,
		kind: item.kind as Handover['kind'],
		documentId: item.documentId,
		...(item.sectionIds.length > 0 ? { sectionIds: [...item.sectionIds] } : {}),
		...(item.rowIds.length > 0 ? { rowIds: [...item.rowIds] } : {}),
		fromId: item.fromId,
		toId: item.toId,
		note: item.note,
		expectation: item.expectation,
		contextPack: toContextPack(item.contextPack),
		state: item.state as Handover['state'],
		createdAt: item.createdAt,
		...(item.dueAt ? { dueAt: item.dueAt } : {}),
	};
}

function toFinding(item: ProtoEpciFinding): Finding {
	return {
		id: item.id,
		projectId: item.projectId,
		monitorId: item.monitorId,
		title: item.title,
		evidence: [...item.evidence],
		objectRefs: [...item.objectRefs],
		state: item.state as Finding['state'],
		...(item.proposalId ? { proposalId: item.proposalId } : {}),
	};
}

function toChange(item: ProtoEpciChange): Proposal['changes'][number] {
	let patch: Record<string, unknown> = {};
	try {
		patch = item.patchJson ? (JSON.parse(item.patchJson) as Record<string, unknown>) : {};
	} catch {
		patch = {};
	}
	return {
		op: item.op as Proposal['changes'][number]['op'],
		objectType: item.objectType,
		...(item.objectId ? { objectId: item.objectId } : {}),
		patch,
	};
}

function toAnchor(item: ProtoEpciAnchor | undefined): Anchor {
	return {
		blockId: item?.blockId ?? '',
		...(item?.from !== undefined ? { from: item.from } : {}),
		...(item?.to !== undefined ? { to: item.to } : {}),
		...(item?.cell ? { cell: { rowId: item.cell.rowId, colId: item.cell.colId } } : {}),
	};
}

function toComment(item: ProtoEpciComment): Comment {
	return {
		id: item.id,
		documentId: item.documentId,
		anchor: toAnchor(item.anchor),
		authorId: item.authorId,
		body: item.body,
		at: item.at,
		resolved: item.resolved,
		replies: item.replies.map((reply) => ({
			id: reply.id,
			authorId: reply.authorId,
			body: reply.body,
			at: reply.at,
		})),
	};
}

function toSuggestion(item: ProtoEpciSuggestion): Suggestion {
	return {
		id: item.id,
		documentId: item.documentId,
		anchor: toAnchor(item.anchor),
		authorId: item.authorId,
		...(item.byAgent ? { byAgent: item.byAgent } : {}),
		kind: item.kind as Suggestion['kind'],
		...(item.text !== undefined ? { text: item.text } : {}),
		...(item.replacement !== undefined ? { replacement: item.replacement } : {}),
		state: item.state as Suggestion['state'],
		at: item.at,
		...(item.runId !== undefined ? { runId: item.runId } : {}),
		...(item.incomplete ? { incomplete: item.incomplete } : {}),
	};
}

function toProtoAnchor(anchor: Anchor): ProtoEpciAnchor {
	return {
		blockId: anchor.blockId,
		...(anchor.from !== undefined ? { from: anchor.from } : {}),
		...(anchor.to !== undefined ? { to: anchor.to } : {}),
		...(anchor.cell ? { cell: { rowId: anchor.cell.rowId, colId: anchor.cell.colId } } : {}),
	} as ProtoEpciAnchor;
}

function toProposal(item: ProtoEpciProposal): Proposal {
	return {
		id: item.id,
		createdBy: 'agent',
		summary: item.summary,
		changes: item.changes.map(toChange),
		state: item.state as Proposal['state'],
		...(item.findingId ? { findingId: item.findingId } : {}),
	};
}

export function createWorkspaceClient(options: {
	baseUrl: string;
	getAccessToken: () => string | null;
	fetch?: typeof globalThis.fetch;
}): WorkspaceClient {
	const authorization: Interceptor = (next) => async (request) => {
		const token = options.getAccessToken();
		if (token) request.header.set('Authorization', `Bearer ${token}`);
		return next(request);
	};
	const transport = createConnectTransport({
		baseUrl: options.baseUrl,
		fetch: options.fetch,
		interceptors: [authorization],
	});
	const threads = createClient(ThreadService, transport);
	const messages = createClient(MessageService, transport);
	const documents = createClient(DocumentService, transport);
	const navigation = createClient(NavigationService, transport);

	return {
		async listThreads(options) {
			const response = await threads.listThreads({ includeArchived: options?.includeArchived ?? false });
			return response.threads.map(toThread);
		},
		async getThread(id) {
			return toThread(await threads.getThread({ id }));
		},
		async createThread(title, parent) {
			return toThread(
				await threads.createThread({
					title,
					parentId: parent.id,
					parentKind:
						parent.kind === 'project'
							? ProtoThreadParentKind.THREAD_PARENT_PROJECT
							: ProtoThreadParentKind.THREAD_PARENT_PHASE,
				}),
			);
		},
		async archiveThread(id) {
			return toThread(await threads.archiveThread({ id }));
		},
		async renameThread(id, title) {
			return toThread(await threads.renameThread({ id, title }));
		},
		async listMessages(threadId) {
			const response = await messages.listMessages({ threadId });
			return response.messages.map(toMessage);
		},
		async sendMessage(threadId, body) {
			const response = await messages.sendMessage({ threadId, body });
			if (!response.userMessage || !response.assistantMessage) {
				throw new Error('sendMessage response was incomplete');
			}
			return {
				userMessage: toMessage(response.userMessage),
				assistantMessage: toMessage(response.assistantMessage),
			};
		},
		async listDocuments() {
			const response = await documents.listDocuments({});
			return response.documents.map(toDocument);
		},
		async getDocument(id) {
			return toDocument(await documents.getDocument({ id }));
		},
		async updateDocument(id, body) {
			return toDocument(await documents.updateDocument({ id, body }));
		},
		async listGlobalScreens() {
			const response = await navigation.listGlobalScreens({});
			return response.screens.map((screen) => ({ id: screen.id, title: screen.title }));
		},
		async listProjects() {
			const response = await navigation.listProjects({});
			return response.projects.map((project) => ({
				id: project.id,
				title: project.title,
				frameAgreementId: project.frameAgreementId,
			}));
		},
		async listPhases(projectId) {
			const response = await navigation.listPhases({ projectId });
			return response.phases.map((phase) => ({
				id: phase.id,
				projectId: phase.projectId,
				title: phase.title,
				sortOrder: phase.sortOrder,
			}));
		},
		async getOverview(target) {
			const kind =
				target.kind === 'global'
					? OverviewKind.OVERVIEW_GLOBAL
					: target.kind === 'project'
						? OverviewKind.OVERVIEW_PROJECT
						: OverviewKind.OVERVIEW_PHASE;
			return toOverview(await navigation.getOverview({ kind, id: target.id }));
		},
		async listWorkItems() {
			const response = await navigation.listWorkItems({});
			return response.items.map(toWorkItem);
		},
		async createWorkItem(input) {
			return toWorkItem(
				await navigation.createWorkItem({
					title: input.title,
					projectTitle: input.projectTitle,
					assignee: input.assignee,
					startDate: input.startDate ?? '',
					endDate: input.endDate ?? '',
				}),
			);
		},
		async updateWorkItemStatus(id, status) {
			return toWorkItem(await navigation.updateWorkItemStatus({ id, status }));
		},
		async updateWorkItem(input) {
			return toWorkItem(
				await navigation.updateWorkItem({
					id: input.id,
					title: input.title,
					status: input.status,
					priority: input.priority,
					startDate: input.startDate,
					endDate: input.endDate,
				}),
			);
		},
		async getMasterPlan(frameAgreementId) {
			const response = await navigation.getMasterPlan({ frameAgreementId });
			return response.nodes.map(toPlanNode);
		},
		async getProjectPlan(scope) {
			const response = await navigation.getProjectPlan({
				scopeKind:
					scope.kind === 'project' ? ProtoWorkScopeKind.WORK_SCOPE_PROJECT : ProtoWorkScopeKind.WORK_SCOPE_PHASE,
				id: scope.id,
			});
			return response.nodes.map(toPlanNode);
		},
		async listLibraryRecords(scope, kind) {
			const response = await navigation.listLibraryRecords({
				scopeKind:
					scope.kind === 'project' ? ProtoWorkScopeKind.WORK_SCOPE_PROJECT : ProtoWorkScopeKind.WORK_SCOPE_PHASE,
				id: scope.id,
				kind: toProtoLibraryKind(kind),
			});
			return response.objects.map(fromProtoObject) as LibraryRecord[];
		},
		async listWorkflows() {
			const response = await navigation.listWorkflows({});
			return response.workflows.map((workflow) => ({
				id: workflow.id,
				title: workflow.title,
				objectType: workflow.objectType,
			}));
		},
		async getWorkflow(id) {
			const workflow = await navigation.getWorkflow({ id });
			return {
				id: workflow.id,
				title: workflow.title,
				objectType: workflow.objectType,
				description: workflow.description,
				markdown: workflow.markdown,
				inputs: workflow.inputs.map((field) => ({ name: field.name, type: field.type, usedBy: field.usedBy })),
				conditions: workflow.conditions.map((field) => ({ name: field.name, type: field.type, usedBy: field.usedBy })),
				steps: workflow.steps.map((step) => ({
					id: step.id,
					parentId: step.parentId,
					title: step.title,
					type: step.type,
					owner: step.owner,
					repeatForEach: step.repeatForEach,
					includeWhen: step.includeWhen,
					deps: step.deps,
				})),
			};
		},
		async getVocabularies(version = 0) {
			const response = await navigation.getVocabularies({ version });
			return {
				statuses: response.statuses.map((item) => ({
					id: item.id,
					code: item.code,
					label: item.label,
					kind: item.kind as Vocabularies['statuses'][number]['kind'],
					order: item.order,
				})),
				disciplines: response.disciplines.map((item) => ({
					id: item.id,
					code: item.code,
					name: item.name,
					...(item.family ? { family: item.family } : {}),
				})),
				units: response.units.map((item) => ({
					id: item.id,
					label: item.label,
					unitKind: item.unitKind as Vocabularies['units'][number]['unitKind'],
					...(item.deliverableKind
						? { deliverableKind: item.deliverableKind as Vocabularies['units'][number]['deliverableKind'] }
						: {}),
				})),
				roles: response.roles.map((item) => ({ id: item.id, name: item.name, rights: [...item.rights] })),
				unmapped: response.unmapped.map((item) => ({
					id: item.id,
					term: item.term,
					family: item.family as Vocabularies['unmapped'][number]['family'],
					...(item.suggestion
						? { suggestion: { kind: item.suggestion.kind, confidence: item.suggestion.confidence } }
						: {}),
					...(item.parked ? { parked: true } : {}),
				})),
			};
		},
		async getNormLibrary(version = 1) {
			const library = await navigation.getNormLibrary({ version });
			return {
				id: library.id,
				version: library.version,
				effectiveFrom: library.effectiveFrom,
				activityTypes: library.activityTypes.map((item) => ({
					id: item.id,
					name: item.name,
					disciplineId: item.disciplineId,
					block: item.block as NormLibrary['activityTypes'][number]['block'],
					activityKind: item.activityKind as NormLibrary['activityTypes'][number]['activityKind'],
					unitId: item.unitId,
					...(item.normNew !== undefined ? { normNew: item.normNew } : {}),
					...(item.normMod !== undefined ? { normMod: item.normMod } : {}),
					...(item.percentOf
						? {
								percentOf: {
									basis: item.percentOf.basis as NonNullable<
										NormLibrary['activityTypes'][number]['percentOf']
									>['basis'],
									percent: item.percentOf.percent,
								},
							}
						: {}),
					...(item.producesDeliverableKind
						? {
								producesDeliverableKind:
									item.producesDeliverableKind as NormLibrary['activityTypes'][number]['producesDeliverableKind'],
							}
						: {}),
				})),
			};
		},
		async mapTerm(id, kind) {
			await navigation.mapTerm({ id, kind });
			return this.getVocabularies(0);
		},
		async getEpciSession() {
			try {
				const user = await navigation.getEpciSession({});
				return { id: user.id, name: user.name, roleId: user.roleId };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listEpciUsers() {
			const response = await navigation.listEpciUsers({});
			return response.users.map((user) => ({ id: user.id, name: user.name, roleId: user.roleId }));
		},
		async switchEpciSession(id) {
			try {
				const user = await navigation.switchEpciSession({ id });
				return { id: user.id, name: user.name, roleId: user.roleId };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listEpciDocuments(projectId) {
			const response = await navigation.listEpciDocuments({ projectId: projectId ?? '' });
			return response.documents.map(toEpciDocumentSummary);
		},
		async listEpciDocumentTypes() {
			const response = await navigation.listEpciDocumentTypes({});
			return response.types.map((item) => ({
				id: item.id,
				name: item.name,
				editor: item.editor as DocumentTypeSummary['editor'],
			}));
		},
		async listEpciWorkflowTemplates() {
			const response = await navigation.listEpciWorkflowTemplates({});
			return response.templates.map(toEpciWorkflowTemplate);
		},
		async getEpciWorkflowTemplate(id) {
			try {
				return toEpciWorkflowTemplate(await navigation.getEpciWorkflowTemplate({ id }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async createEpciDocument(projectId, typeId, title) {
			try {
				const item = toEpciDocument(await navigation.createEpciDocument({ projectId, typeId, title }));
				const lint = await navigation.lintEpciDocument({ id: item.id });
				return { ...item, lint: lint.results.map(toLintResult) };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async getEpciDocument(id) {
			try {
				const [item, lint] = await Promise.all([
					navigation.getEpciDocument({ id }),
					navigation.lintEpciDocument({ id }),
				]);
				return { ...toEpciDocument(item), lint: lint.results.map(toLintResult) };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async saveEpciDocument(id, markdown, baseRevision) {
			try {
				const item = toEpciDocument(await navigation.saveEpciDocument({ id, markdown, baseRevision }));
				const lint = await navigation.lintEpciDocument({ id });
				return { ...item, lint: lint.results.map(toLintResult) };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listEpciRevisions(id) {
			try {
				const response = await navigation.listEpciRevisions({ id });
				return response.revisions.map((item) => ({
					revision: item.revision,
					markdown: item.markdown,
					at: item.updatedAt,
					byId: item.updatedBy,
					...(item.note ? { note: item.note } : {}),
				}));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async lintEpciDocument(id) {
			try {
				const response = await navigation.lintEpciDocument({ id });
				return response.results.map(toLintResult);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async changeEpciDocumentStatus(id, statusId, override) {
			try {
				const response = await navigation.changeEpciDocumentStatus({
					documentId: id,
					statusId,
					reason: override?.reason ?? '',
				});
				if (!response.document) throw new Error('changeEpciDocumentStatus response was incomplete');
				const item = toEpciDocument(response.document);
				const lint = await navigation.lintEpciDocument({ id: item.id });
				return {
					document: { ...item, lint: lint.results.map(toLintResult) },
					warnings: response.warnings.map(toLintResult),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async attestEpciReview(docId, attestation) {
			try {
				const item = toEpciDocument(
					await navigation.attestEpciReview({
						documentId: docId,
						depth: attestation.depth,
						sectionsReviewed: attestation.sectionsReviewed,
						note: attestation.note ?? '',
					}),
				);
				const lint = await navigation.lintEpciDocument({ id: item.id });
				return { ...item, lint: lint.results.map(toLintResult) };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listEpciAudit(objectId) {
			const response = await navigation.listEpciAudit({ objectId });
			return response.entries.map((item) => ({
				id: item.id,
				objectId: item.objectId,
				at: item.at,
				byId: item.byId,
				...(item.byAgent ? { byAgent: item.byAgent } : {}),
				action: item.action,
				...(item.note ? { note: item.note } : {}),
			}));
		},
		async buildEpciContextPack(documentId) {
			try {
				return toContextPack(await navigation.buildContextPack({ documentId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async createEpciHandover(input) {
			try {
				return toHandover(
					await navigation.createHandover({
						documentId: input.documentId,
						kind: input.kind,
						sectionIds: input.sectionIds ?? [],
						rowIds: input.rowIds ?? [],
						toId: input.toId,
						note: input.note,
						expectation: input.expectation,
						dueAt: input.dueAt ?? '',
					}),
				);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async respondEpciHandover(handoverId, action) {
			try {
				return toHandover(await navigation.respondHandover({ handoverId, action }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listEpciHandovers(documentId) {
			const response = await navigation.listHandovers({ documentId: documentId ?? '' });
			return response.handovers.map(toHandover);
		},
		async promoteChecklistItem(documentId, itemId) {
			try {
				return toEpciTask(await navigation.promoteChecklistItem({ documentId, itemId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async startChecklistRun(templateDocumentId) {
			try {
				const item = toEpciDocument(await navigation.startChecklistRun({ templateDocumentId }));
				const lint = await navigation.lintEpciDocument({ id: item.id });
				return { ...item, lint: lint.results.map(toLintResult) };
			} catch (error) {
				throwEpciError(error);
			}
		},
		async promoteWorksheetRow(documentId, rowId) {
			try {
				return toEpciTask(await navigation.promoteWorksheetRow({ documentId, rowId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async checkRelease(packageDocumentId) {
			try {
				const response = await navigation.checkRelease({ packageDocumentId });
				return {
					ready: response.ready,
					conditions: response.conditions.map((condition) => ({
						id: condition.id,
						label: condition.label,
						satisfied: condition.satisfied,
						message: condition.message,
					})),
					lint: response.lint.map(toLintResult),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async getEstimate(projectId) {
			try {
				return toEstimate(await navigation.getEstimate({ projectId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async saveEstimateLine(estimateId, line) {
			try {
				return toEstimateLine(
					await navigation.saveEstimateLine({
						estimateId,
						line: {
							id: line.id,
							projectId: line.projectId,
							activityTypeId: line.activityTypeId,
							disciplineId: line.disciplineId,
							unitId: line.unitId,
							...(line.quantity !== undefined ? { quantity: line.quantity } : {}),
							...(line.quantityMod !== undefined ? { quantityMod: line.quantityMod } : {}),
							normHours: line.normHours,
							mode: line.mode,
							...(line.included !== undefined ? { included: line.included } : {}),
						},
					}),
				);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async computeEstimate(estimateId) {
			try {
				return toEstimateComputation(await navigation.computeEstimate({ estimateId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async freezeEstimate(estimateId) {
			try {
				return toEstimate(await navigation.freezeEstimate({ estimateId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listFindings(projectId) {
			const response = await navigation.listFindings({ projectId: projectId ?? '' });
			return response.findings.map(toFinding);
		},
		async dismissFinding(id, reason) {
			try {
				return toFinding(await navigation.dismissFinding({ id, reason }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async getProposal(id) {
			try {
				return toProposal(await navigation.getProposal({ id }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async decideProposal(id, decision) {
			try {
				const response = await navigation.decideProposal({ id, decision });
				if (!response.proposal) throw new Error('decideProposal response was incomplete');
				return {
					proposal: toProposal(response.proposal),
					...(response.finding ? { finding: toFinding(response.finding) } : {}),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async importCompanyData(source) {
			try {
				const item = await navigation.importCompanyData({ source });
				return {
					id: item.id,
					source: item.source,
					state: item.state as CompanyImportSession['state'],
					deltas: item.deltas.map((delta) => ({
						id: delta.id,
						kind: delta.kind as CompanyImportSession['deltas'][number]['kind'],
						label: delta.label,
						detail: delta.detail,
					})),
					unmappedCount: item.unmappedCount,
					version: item.version,
					parkedIds: [...item.parkedIds],
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listTasks(projectId) {
			try {
				const response = await navigation.listTasks({ projectId: projectId ?? '' });
				return response.tasks.map(toEpciTask);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listMyWork() {
			try {
				const response = await navigation.listMyWork({});
				return response.items.map(toEpciTask);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async updateTask(id, patch) {
			try {
				return toEpciTask(
					await navigation.updateTask({
						id,
						...(patch.title !== undefined ? { title: patch.title } : {}),
						...(patch.status !== undefined ? { status: patch.status } : {}),
						...(patch.discipline !== undefined ? { discipline: patch.discipline } : {}),
						...(patch.assignee !== undefined ? { assignee: patch.assignee } : {}),
					}),
				);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listDeliverables(projectId) {
			try {
				const response = await navigation.listDeliverables({ projectId: projectId ?? '' });
				return response.deliverables.map(toEpciDeliverable);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async updateDeliverable(id, patch) {
			try {
				return toEpciDeliverable(
					await navigation.updateDeliverable({
						id,
						...(patch.title !== undefined ? { title: patch.title } : {}),
						...(patch.status !== undefined ? { status: patch.status } : {}),
						...(patch.kind !== undefined ? { kind: patch.kind } : {}),
					}),
				);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listTags(projectId) {
			try {
				const response = await navigation.listTags({ projectId: projectId ?? '' });
				return response.tags.map(toEpciTag);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async parkTerm(id, parked) {
			try {
				const response = await navigation.parkTerm({ id, parked });
				return {
					statuses: response.statuses.map((item) => ({
						id: item.id,
						code: item.code,
						label: item.label,
						kind: item.kind as Vocabularies['statuses'][number]['kind'],
						order: item.order,
					})),
					disciplines: response.disciplines.map((item) => ({
						id: item.id,
						code: item.code,
						name: item.name,
						...(item.family ? { family: item.family } : {}),
					})),
					units: response.units.map((item) => ({
						id: item.id,
						label: item.label,
						unitKind: item.unitKind as Vocabularies['units'][number]['unitKind'],
						...(item.deliverableKind
							? { deliverableKind: item.deliverableKind as Vocabularies['units'][number]['deliverableKind'] }
							: {}),
					})),
					roles: response.roles.map((item) => ({ id: item.id, name: item.name, rights: [...item.rights] })),
					unmapped: response.unmapped.map((item) => ({
						id: item.id,
						term: item.term,
						family: item.family as Vocabularies['unmapped'][number]['family'],
						...(item.suggestion
							? { suggestion: { kind: item.suggestion.kind, confidence: item.suggestion.confidence } }
							: {}),
						...(item.parked ? { parked: true } : {}),
					})),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async saveVocabulary(vocabularies, note) {
			try {
				const response = await navigation.saveVocabulary({ vocabularies, note });
				return {
					statuses: response.statuses.map((item) => ({
						id: item.id,
						code: item.code,
						label: item.label,
						kind: item.kind as Vocabularies['statuses'][number]['kind'],
						order: item.order,
					})),
					disciplines: response.disciplines.map((item) => ({
						id: item.id,
						code: item.code,
						name: item.name,
						...(item.family ? { family: item.family } : {}),
					})),
					units: response.units.map((item) => ({
						id: item.id,
						label: item.label,
						unitKind: item.unitKind as Vocabularies['units'][number]['unitKind'],
						...(item.deliverableKind
							? { deliverableKind: item.deliverableKind as Vocabularies['units'][number]['deliverableKind'] }
							: {}),
					})),
					roles: response.roles.map((item) => ({ id: item.id, name: item.name, rights: [...item.rights] })),
					unmapped: response.unmapped.map((item) => ({
						id: item.id,
						term: item.term,
						family: item.family as Vocabularies['unmapped'][number]['family'],
						...(item.suggestion
							? { suggestion: { kind: item.suggestion.kind, confidence: item.suggestion.confidence } }
							: {}),
						...(item.parked ? { parked: true } : {}),
					})),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async saveNormLibrary(library, note) {
			try {
				const response = await navigation.saveNormLibrary({ library, note });
				return {
					id: response.id,
					version: response.version,
					effectiveFrom: response.effectiveFrom,
					activityTypes: response.activityTypes.map((item) => ({
						id: item.id,
						name: item.name,
						disciplineId: item.disciplineId,
						block: item.block as NormLibrary['activityTypes'][number]['block'],
						activityKind: item.activityKind as NormLibrary['activityTypes'][number]['activityKind'],
						unitId: item.unitId,
						...(item.normNew !== undefined ? { normNew: item.normNew } : {}),
						...(item.normMod !== undefined ? { normMod: item.normMod } : {}),
						...(item.percentOf
							? {
									percentOf: {
										basis: item.percentOf.basis as NonNullable<
											NormLibrary['activityTypes'][number]['percentOf']
										>['basis'],
										percent: item.percentOf.percent,
									},
								}
							: {}),
						...(item.producesDeliverableKind
							? {
									producesDeliverableKind:
										item.producesDeliverableKind as NormLibrary['activityTypes'][number]['producesDeliverableKind'],
								}
							: {}),
					})),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async getPolicy() {
			try {
				return toCompanyPolicy(await navigation.getPolicy({}));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async savePolicy(policy, note) {
			try {
				return toCompanyPolicy(await navigation.savePolicy({ policy, note }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async compileRequisition(packageDocId) {
			try {
				const response = await navigation.compileRequisition({ packageDocId });
				return {
					packageDocId: response.packageDocId,
					sections: response.sections.map((section) => ({
						sectionId: section.sectionId,
						title: section.title,
						text: section.text,
					})),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async publishCompanyData(note) {
			try {
				const item = await navigation.publishCompanyData({ note });
				return {
					version: item.version,
					note: item.note,
					approvedBy: item.approvedBy,
					at: item.at,
					changelog: item.changelog.map((entry) => ({
						id: entry.id,
						version: entry.version,
						note: entry.note,
						approvedBy: entry.approvedBy,
						at: entry.at,
					})),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async previewTemplate(templateId, inputs) {
			try {
				const item = await navigation.previewTemplate({
					templateId,
					inputs: Object.entries(inputs).map(([name, value]) => ({ name, value })),
				});
				return {
					templateId: item.templateId,
					title: item.title,
					inputs: item.inputs.map((input) => ({ name: input.name, type: input.type, included: input.included })),
					deliverables: item.deliverables.map((entry) => ({ id: entry.id, title: entry.title, owner: entry.owner })),
					tasks: item.tasks.map((entry) => ({ id: entry.id, title: entry.title, owner: entry.owner })),
					studies: item.studies.map((entry) => ({ id: entry.id, title: entry.title, owner: entry.owner })),
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async createProjectFromTemplate(templateId, inputs) {
			try {
				const item = await navigation.createProjectFromTemplate({
					templateId,
					inputs: Object.entries(inputs).map(([name, value]) => ({ name, value })),
				});
				return {
					id: item.id,
					title: item.title,
					templateId: item.templateId,
					companyDataVersion: item.companyDataVersion,
					inputs: Object.fromEntries(item.inputs.map((entry) => [entry.name, entry.value])),
					tasks: item.tasks.map(toEpciTask),
					deliverables: item.deliverables.map((deliverable) => ({
						id: deliverable.id,
						projectId: deliverable.projectId,
						title: deliverable.title,
						kind: deliverable.kind as EpciDeliverable['kind'],
						status: deliverable.status as EpciDeliverable['status'],
					})),
					tags: [...item.tags],
				};
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listComments(documentId, options) {
			try {
				const response = await navigation.listComments({
					documentId,
					includeResolved: options?.includeResolved ?? false,
				});
				return response.comments.map(toComment);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async addComment(documentId, anchor, body) {
			try {
				return toComment(await navigation.addComment({ documentId, anchor: toProtoAnchor(anchor), body }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async replyComment(commentId, body) {
			try {
				return toComment(await navigation.replyComment({ commentId, body }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async resolveComment(commentId) {
			try {
				return toComment(await navigation.resolveComment({ commentId }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listSuggestions(documentId, authorId) {
			try {
				const response = await navigation.listSuggestions({ documentId, authorId: authorId ?? '' });
				return response.suggestions.map(toSuggestion);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async decideSuggestion(id, decision) {
			try {
				return toSuggestion(await navigation.decideSuggestion({ id, decision }));
			} catch (error) {
				throwEpciError(error);
			}
		},
		async decideAllSuggestions(documentId, decision, authorId) {
			try {
				const response = await navigation.decideAllSuggestions({
					documentId,
					decision,
					authorId: authorId ?? '',
				});
				return response.decided.map(toSuggestion);
			} catch (error) {
				throwEpciError(error);
			}
		},
		async listCompanyCatalog(kind) {
			const response = await navigation.listCompanyCatalog({ kind: toProtoCompanyKind(kind) });
			return response.objects.map(fromProtoObject) as CompanyRecord[];
		},
		async getWorkModule(scope, module) {
			return toWorkModule(
				await navigation.getWorkModule({
					scopeKind:
						scope.kind === 'project' ? ProtoWorkScopeKind.WORK_SCOPE_PROJECT : ProtoWorkScopeKind.WORK_SCOPE_PHASE,
					id: scope.id,
					module: toProtoWorkModule(module),
				}),
			);
		},
	};
}

function toProtoWorkModule(module: WorkModuleId): ProtoWorkModule {
	switch (module) {
		case 'overview':
			return ProtoWorkModule.OVERVIEW;
		case 'plan':
			return ProtoWorkModule.PLAN;
		case 'library':
			return ProtoWorkModule.LIBRARY;
		case 'diary':
			return ProtoWorkModule.DIARY;
		case 'procurement':
			return ProtoWorkModule.PROCUREMENT;
		case 'estimation':
			return ProtoWorkModule.ESTIMATION;
	}
}

function fromProtoWorkModule(module: ProtoWorkModule): WorkModuleId {
	switch (module) {
		case ProtoWorkModule.OVERVIEW:
			return 'overview';
		case ProtoWorkModule.PLAN:
			return 'plan';
		case ProtoWorkModule.LIBRARY:
			return 'library';
		case ProtoWorkModule.DIARY:
			return 'diary';
		case ProtoWorkModule.PROCUREMENT:
			return 'procurement';
		case ProtoWorkModule.ESTIMATION:
			return 'estimation';
		default:
			throw new Error(`unexpected work module ${module}`);
	}
}

function toWorkItem(item: ProtoWorkItem): WorkItem {
	return {
		id: item.id,
		title: item.title,
		projectTitle: item.projectTitle,
		priority: item.priority,
		status: item.status,
		startDate: item.startDate,
		endDate: item.endDate,
		createdBy: item.createdBy,
		assignee: item.assignee,
		assigned: item.assigned,
		following: item.following,
	};
}

function toPlanNode(node: {
	id: string;
	parentId: string;
	kind: PlanNodeKind;
	title: string;
	discipline: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	actualHours: number;
	earnedHours: number;
	plannedPercent: number;
	actualPercent: number;
	projectId: string;
	phaseId: string;
}): PlanNode {
	return {
		id: node.id,
		parentId: node.parentId,
		kind: fromPlanKind(node.kind),
		title: node.title,
		discipline: node.discipline,
		assignee: node.assignee,
		startDate: node.startDate,
		endDate: node.endDate,
		plannedHours: node.plannedHours,
		actualHours: node.actualHours,
		earnedHours: node.earnedHours,
		plannedPercent: node.plannedPercent,
		actualPercent: node.actualPercent,
		projectId: node.projectId,
		phaseId: node.phaseId,
	};
}

function fromPlanKind(kind: PlanNodeKind): PlanNodeKindName {
	switch (kind) {
		case PlanNodeKind.PLAN_NODE_PHASE:
			return 'phase';
		case PlanNodeKind.PLAN_NODE_ACTIVITY_GROUP:
			return 'activity-group';
		case PlanNodeKind.PLAN_NODE_ACTIVITY:
			return 'activity';
		case PlanNodeKind.PLAN_NODE_TASK:
			return 'task';
		case PlanNodeKind.PLAN_NODE_MILESTONE:
			return 'milestone';
		default:
			return 'project';
	}
}

function toProtoLibraryKind(kind: LibraryKindName): LibraryKind {
	switch (kind) {
		case 'phase':
			return LibraryKind.PHASE;
		case 'activity-group':
			return LibraryKind.ACTIVITY_GROUP;
		case 'activity':
			return LibraryKind.ACTIVITY;
		case 'task':
			return LibraryKind.TASK;
		case 'workorder':
			return LibraryKind.WORKORDER;
		case 'deliverable':
			return LibraryKind.DELIVERABLE;
		case 'milestone':
			return LibraryKind.MILESTONE;
		case 'document':
			return LibraryKind.DOCUMENT;
		case 'purchase-order':
			return LibraryKind.PURCHASE_ORDER;
		case 'purchase-order-item':
			return LibraryKind.PURCHASE_ORDER_ITEM;
	}
}

function toProtoCompanyKind(kind: CompanyKindName): CompanyCatalogKind {
	switch (kind) {
		case 'storage':
			return CompanyCatalogKind.COMPANY_CATALOG_STORAGE;
		case 'plant':
			return CompanyCatalogKind.COMPANY_CATALOG_PLANT;
		case 'frame':
			return CompanyCatalogKind.COMPANY_CATALOG_FRAME;
		case 'asset':
			return CompanyCatalogKind.COMPANY_CATALOG_ASSET;
		case 'norm-library':
			return CompanyCatalogKind.COMPANY_CATALOG_NORM_LIBRARY;
		case 'norm':
			return CompanyCatalogKind.COMPANY_CATALOG_NORM;
		case 'work-pattern':
			return CompanyCatalogKind.COMPANY_CATALOG_WORK_PATTERN;
	}
}

function toWorkModule(view: ProtoWorkModuleView): WorkModuleView {
	return {
		module: fromProtoWorkModule(view.module),
		description: view.description,
		metrics: view.metrics.map((metric) => ({ label: metric.label, value: metric.value, hint: metric.hint })),
		rows: view.rows.map((row) => ({ id: row.id, title: row.title, detail: row.detail, status: row.status })),
		objects: view.objects.map(fromProtoObject) as ModuleObject[],
	};
}

function unixMs(value: bigint): number {
	const asNumber = Number(value);
	if (!Number.isSafeInteger(asNumber)) throw new Error('timestamp is outside the safe integer range');
	return asNumber;
}

function fromProtoThreadParentKind(parentKind: ProtoThreadParentKind): ThreadParentKind {
	if (parentKind === ProtoThreadParentKind.THREAD_PARENT_PROJECT) return 'project';
	if (parentKind === ProtoThreadParentKind.THREAD_PARENT_PHASE) return 'phase';
	return 'unspecified';
}

function toThread(thread: ProtoThread): Thread {
	return {
		id: thread.id,
		title: thread.title,
		updatedAtUnixMs: unixMs(thread.updatedAtUnixMs),
		documentIds: [...thread.documentIds],
		parentKind: fromProtoThreadParentKind(thread.parentKind),
		parentId: thread.parentId,
		archivedAtUnixMs: unixMs(thread.archivedAtUnixMs),
	};
}

function toOverview(overview: ProtoOverview): Overview {
	return {
		id: overview.id,
		title: overview.title,
		body: overview.body,
	};
}

function toRole(role: ChatRole): ChatMessage['role'] {
	if (role === ChatRole.USER) return 'user';
	if (role === ChatRole.ASSISTANT) return 'assistant';
	throw new Error(`unexpected chat role ${role}`);
}

function toMessage(message: ProtoChatMessage): ChatMessage {
	return {
		id: message.id,
		threadId: message.threadId,
		role: toRole(message.role),
		body: message.body,
		createdAtUnixMs: unixMs(message.createdAtUnixMs),
	};
}

function toDocument(document: ProtoDocument): Document {
	return {
		id: document.id,
		title: document.title,
		body: document.body,
		updatedAtUnixMs: unixMs(document.updatedAtUnixMs),
	};
}
