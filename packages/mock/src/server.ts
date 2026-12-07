import { createServer, type Server } from 'node:http';
import { create } from '@bufbuild/protobuf';
import type { ServiceImpl } from '@connectrpc/connect';
import { Code, ConnectError, type ConnectRouter, type HandlerContext } from '@connectrpc/connect';
import { connectNodeAdapter } from '@connectrpc/connect-node';
import {
	ActivityTypeSchema,
	ChatMessageSchema,
	ChatRole,
	CompanyCatalogKind,
	CompanyDataChangelogEntrySchema,
	CompanyDataSchema,
	CompanyDeltaSchema,
	CompanyImportSessionSchema,
	CompanyPolicySchema,
	CompileRequisitionResponseSchema,
	DisciplineDefSchema,
	DocumentSchema,
	DocumentService,
	EpciAnchorCellSchema,
	EpciAnchorSchema,
	EpciAuditEntrySchema,
	EpciChangeSchema,
	EpciCommentReplySchema,
	EpciCommentSchema,
	EpciContextPackSchema,
	EpciDeliverableSchema,
	EpciDocumentSchema,
	EpciDocumentSummarySchema,
	EpciDocumentTypeSummarySchema,
	EpciEstimateLineSchema,
	EpciEstimateSchema,
	EpciFindingSchema,
	EpciHandoverSchema,
	EpciLintResultSchema,
	EpciProjectSchema,
	EpciProposalSchema,
	EpciRevisionSchema,
	EpciSuggestionSchema,
	EpciTagSchema,
	EpciTaskSchema,
	EpciTaskSourceSchema,
	EpciUserSchema,
	EpciWorkflowTemplateSchema,
	EstimateComputationSchema,
	EstimateLineHoursSchema,
	GlobalScreenSchema,
	LibraryKind,
	MessageService,
	MonitorConfigSchema,
	NavigationService,
	NormLibrarySchema,
	OverviewKind,
	OverviewSchema,
	PercentOfSchema,
	PhaseSchema,
	PlanNodeKind,
	PlanNodeSchema,
	PlanScheduleSchema,
	ProjectSchema,
	RequisitionSectionSchema,
	RoleDefSchema,
	StatusDefSchema,
	TemplateInputEntrySchema,
	TemplatePreviewInputSchema,
	TemplatePreviewItemSchema,
	TemplatePreviewSchema,
	ThreadParentKind,
	ThreadSchema,
	ThreadService,
	UnitDefSchema,
	UnmappedTermSchema,
	VocabulariesSchema,
	WorkflowFieldSchema,
	WorkflowSchema,
	WorkflowStepSchema,
	WorkflowSummarySchema,
	WorkItemSchema,
	WorkModule,
	WorkModuleMetricSchema,
	WorkModuleRowSchema,
	WorkModuleViewSchema,
	WorkScopeKind,
} from '@epci/proto';
import { createEpciDataService, EpciError } from './epci/dataService';
import {
	type ChatRoleName,
	type CompanyKindName,
	createWorkspaceStore,
	type DocumentRecord,
	type LibraryKindName,
	type MessageRecord,
	type PlanNodeKindName,
	type ThreadRecord,
	type WorkModuleName,
	type WorkScopeName,
	type WorkspaceStore,
} from './store';
import { toProtoObject } from './wire';

export type { PlanNodeKindName };

function requireBearer(context: HandlerContext): void {
	const header = context.requestHeader.get('authorization') ?? '';
	if (!/^Bearer\s+\S+/i.test(header)) {
		throw new ConnectError('Sign in required', Code.Unauthenticated);
	}
}

function toProtoRole(role: ChatRoleName): ChatRole {
	return role === 'user' ? ChatRole.USER : ChatRole.ASSISTANT;
}

function toThreadParentKind(kind: ThreadRecord['parentKind']): ThreadParentKind {
	if (kind === 'project') return ThreadParentKind.THREAD_PARENT_PROJECT;
	if (kind === 'phase') return ThreadParentKind.THREAD_PARENT_PHASE;
	return ThreadParentKind.THREAD_PARENT_UNSPECIFIED;
}

function toThread(thread: ThreadRecord) {
	return create(ThreadSchema, {
		id: thread.id,
		title: thread.title,
		updatedAtUnixMs: BigInt(thread.updatedAtUnixMs),
		documentIds: thread.documentIds,
		parentKind: toThreadParentKind(thread.parentKind),
		parentId: thread.parentId,
		archivedAtUnixMs: BigInt(thread.archivedAtUnixMs),
	});
}

function toMessage(message: MessageRecord) {
	return create(ChatMessageSchema, {
		id: message.id,
		threadId: message.threadId,
		role: toProtoRole(message.role),
		body: message.body,
		createdAtUnixMs: BigInt(message.createdAtUnixMs),
	});
}

function toDocument(document: DocumentRecord) {
	return create(DocumentSchema, {
		id: document.id,
		title: document.title,
		body: document.body,
		updatedAtUnixMs: BigInt(document.updatedAtUnixMs),
	});
}

function fromProtoScope(kind: WorkScopeKind): WorkScopeName | null {
	if (kind === WorkScopeKind.WORK_SCOPE_PROJECT) return 'project';
	if (kind === WorkScopeKind.WORK_SCOPE_PHASE) return 'phase';
	return null;
}

function fromProtoModule(module: WorkModule): WorkModuleName | null {
	switch (module) {
		case WorkModule.OVERVIEW:
			return 'overview';
		case WorkModule.PLAN:
			return 'plan';
		case WorkModule.LIBRARY:
			return 'library';
		case WorkModule.DIARY:
			return 'diary';
		case WorkModule.PROCUREMENT:
			return 'procurement';
		case WorkModule.ESTIMATION:
			return 'estimation';
		default:
			return null;
	}
}

function toProtoModule(module: WorkModuleName): WorkModule {
	switch (module) {
		case 'overview':
			return WorkModule.OVERVIEW;
		case 'plan':
			return WorkModule.PLAN;
		case 'library':
			return WorkModule.LIBRARY;
		case 'diary':
			return WorkModule.DIARY;
		case 'procurement':
			return WorkModule.PROCUREMENT;
		case 'estimation':
			return WorkModule.ESTIMATION;
	}
}

function schedule(nodes: ReturnType<WorkspaceStore['getMasterPlan']>) {
	return create(PlanScheduleSchema, {
		nodes: nodes.map((node) =>
			create(PlanNodeSchema, {
				id: node.id,
				parentId: node.parentId,
				kind: toPlanKind(node.kind),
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
			}),
		),
	});
}

function toPlanKind(kind: PlanNodeKindName): PlanNodeKind {
	switch (kind) {
		case 'project':
			return PlanNodeKind.PLAN_NODE_PROJECT;
		case 'phase':
			return PlanNodeKind.PLAN_NODE_PHASE;
		case 'activity-group':
			return PlanNodeKind.PLAN_NODE_ACTIVITY_GROUP;
		case 'activity':
			return PlanNodeKind.PLAN_NODE_ACTIVITY;
		case 'task':
			return PlanNodeKind.PLAN_NODE_TASK;
		case 'milestone':
			return PlanNodeKind.PLAN_NODE_MILESTONE;
		default:
			return PlanNodeKind.PLAN_NODE_UNSPECIFIED;
	}
}

function fromLibraryKind(kind: LibraryKind): LibraryKindName | null {
	switch (kind) {
		case LibraryKind.PHASE:
			return 'phase';
		case LibraryKind.ACTIVITY_GROUP:
			return 'activity-group';
		case LibraryKind.ACTIVITY:
			return 'activity';
		case LibraryKind.TASK:
			return 'task';
		case LibraryKind.WORKORDER:
			return 'workorder';
		case LibraryKind.DELIVERABLE:
			return 'deliverable';
		case LibraryKind.MILESTONE:
			return 'milestone';
		case LibraryKind.DOCUMENT:
			return 'document';
		case LibraryKind.PURCHASE_ORDER:
			return 'purchase-order';
		case LibraryKind.PURCHASE_ORDER_ITEM:
			return 'purchase-order-item';
		default:
			return null;
	}
}

function fromCompanyKind(kind: CompanyCatalogKind): CompanyKindName | null {
	switch (kind) {
		case CompanyCatalogKind.COMPANY_CATALOG_STORAGE:
			return 'storage';
		case CompanyCatalogKind.COMPANY_CATALOG_PLANT:
			return 'plant';
		case CompanyCatalogKind.COMPANY_CATALOG_FRAME:
			return 'frame';
		case CompanyCatalogKind.COMPANY_CATALOG_ASSET:
			return 'asset';
		case CompanyCatalogKind.COMPANY_CATALOG_NORM_LIBRARY:
			return 'norm-library';
		case CompanyCatalogKind.COMPANY_CATALOG_NORM:
			return 'norm';
		case CompanyCatalogKind.COMPANY_CATALOG_WORK_PATTERN:
			return 'work-pattern';
		default:
			return null;
	}
}

function toWorkModule(record: ReturnType<WorkspaceStore['getWorkModule']>) {
	return create(WorkModuleViewSchema, {
		module: toProtoModule(record.module),
		description: record.description,
		metrics: record.metrics.map((metric) => create(WorkModuleMetricSchema, metric)),
		rows: record.rows.map((row) => create(WorkModuleRowSchema, row)),
		objects: record.objects.map((object) => toProtoObject(object)),
	});
}

function toEpciAnchor(anchor: {
	blockId: string;
	from?: number;
	to?: number;
	cell?: { rowId: string; colId: string };
}) {
	return create(EpciAnchorSchema, {
		blockId: anchor.blockId,
		...(anchor.from !== undefined ? { from: anchor.from } : {}),
		...(anchor.to !== undefined ? { to: anchor.to } : {}),
		...(anchor.cell
			? {
					cell: create(EpciAnchorCellSchema, { rowId: anchor.cell.rowId, colId: anchor.cell.colId }),
				}
			: {}),
	});
}

function toEpciComment(item: Awaited<ReturnType<EpciService['addComment']>>) {
	return create(EpciCommentSchema, {
		id: item.id,
		documentId: item.documentId,
		anchor: toEpciAnchor(item.anchor),
		authorId: item.authorId,
		body: item.body,
		at: item.at,
		resolved: item.resolved,
		replies: item.replies.map((reply) =>
			create(EpciCommentReplySchema, {
				id: reply.id,
				authorId: reply.authorId,
				body: reply.body,
				at: reply.at,
			}),
		),
	});
}

function toEpciSuggestion(item: Awaited<ReturnType<EpciService['addSuggestion']>>) {
	return create(EpciSuggestionSchema, {
		id: item.id,
		documentId: item.documentId,
		anchor: toEpciAnchor(item.anchor),
		authorId: item.authorId,
		byAgent: item.byAgent ?? false,
		kind: item.kind,
		...(item.text !== undefined ? { text: item.text } : {}),
		...(item.replacement !== undefined ? { replacement: item.replacement } : {}),
		state: item.state,
		at: item.at,
		...(item.runId !== undefined ? { runId: item.runId } : {}),
		incomplete: item.incomplete ?? false,
	});
}

function asConnectError(error: unknown): never {
	if (error instanceof EpciError) {
		if (error.code === 'not_found') throw new ConnectError(error.message, Code.NotFound);
		if (error.code === 'forbidden') throw new ConnectError(error.message, Code.PermissionDenied);
		if (error.code === 'conflict') throw new ConnectError(error.message, Code.FailedPrecondition);
		if (error.code === 'invalid') throw new ConnectError(error.message, Code.InvalidArgument);
	}
	const message = error instanceof Error ? error.message : 'workspace request failed';
	if (
		message.startsWith('missing thread') ||
		message.startsWith('missing project') ||
		message.startsWith('missing phase') ||
		message.startsWith('missing work item') ||
		message.startsWith('missing document') ||
		message.startsWith('missing handover') ||
		message.startsWith('missing finding') ||
		message.startsWith('missing proposal') ||
		message.startsWith('missing estimate') ||
		message.startsWith('missing user') ||
		message.startsWith('missing term') ||
		message.startsWith('missing norm library') ||
		message.startsWith('missing comment') ||
		message.startsWith('missing suggestion') ||
		message.startsWith('missing task') ||
		message.startsWith('missing deliverable') ||
		message.startsWith('missing template')
	) {
		throw new ConnectError(message, Code.NotFound);
	}
	if (message === 'document changed since load') {
		throw new ConnectError(message, Code.FailedPrecondition);
	}
	if (
		message === 'document markdown does not follow the grammar' ||
		message === 'document id mismatch' ||
		message === 'unknown document type' ||
		message === 'document needs a title' ||
		message === 'document template does not follow the grammar' ||
		message === 'estimate is frozen' ||
		message === 'estimate already frozen' ||
		message.startsWith('estimate line needs') ||
		message === 'unknown estimate line mode' ||
		message === 'unknown activity type' ||
		message === 'estimate line required' ||
		message.startsWith('unknown handover') ||
		message.startsWith('handover is not open') ||
		message.startsWith('dismiss reason') ||
		message.startsWith('finding is not open') ||
		message.startsWith('proposal is not pending') ||
		message.startsWith('unknown proposal decision') ||
		message.startsWith('unknown deliverable kind') ||
		message.startsWith('deliverable title required') ||
		message.startsWith('deliverable status required') ||
		message.startsWith('task title required') ||
		message.startsWith('norm library needs') ||
		message.startsWith('vocabulary required') ||
		message.startsWith('review depth must be') ||
		message.startsWith('unsupported change type') ||
		message.startsWith('missing handover recipient') ||
		message.startsWith('unmapped terms remain') ||
		message.startsWith('unknown import source') ||
		message.startsWith('comment body') ||
		message.startsWith('anchor block') ||
		message.startsWith('unknown suggestion') ||
		message.startsWith('suggestion is not pending') ||
		message.startsWith('template markdown does not follow')
	) {
		throw new ConnectError(message, Code.InvalidArgument);
	}
	if (
		message.startsWith('approver role required') ||
		message.startsWith('handover belongs to another user') ||
		message.startsWith('document is handed over')
	) {
		throw new ConnectError(message, Code.PermissionDenied);
	}
	if (
		message === 'empty message' ||
		message === 'empty title' ||
		message === 'diary is project only' ||
		message.startsWith('missing module') ||
		message.startsWith('missing workflow') ||
		message.startsWith('missing term') ||
		message.startsWith('missing user') ||
		message.startsWith('missing norm library') ||
		message.startsWith('invalid work status')
	) {
		throw new ConnectError(message, Code.InvalidArgument);
	}
	throw error;
}

function toVocabularies(vocab: Awaited<ReturnType<ReturnType<typeof createEpciDataService>['getVocabularies']>>) {
	return create(VocabulariesSchema, {
		statuses: vocab.statuses.map((item) => create(StatusDefSchema, item)),
		disciplines: vocab.disciplines.map((item) =>
			create(DisciplineDefSchema, { id: item.id, code: item.code, name: item.name, family: item.family ?? '' }),
		),
		units: vocab.units.map((item) =>
			create(UnitDefSchema, {
				id: item.id,
				label: item.label,
				unitKind: item.unitKind,
				deliverableKind: item.deliverableKind ?? '',
			}),
		),
		roles: vocab.roles.map((item) => create(RoleDefSchema, item)),
		unmapped: vocab.unmapped.map((item) =>
			create(UnmappedTermSchema, {
				id: item.id,
				term: item.term,
				family: item.family,
				...(item.suggestion ? { suggestion: item.suggestion } : {}),
				parked: item.parked ?? false,
			}),
		),
	});
}

type EpciService = ReturnType<typeof createEpciDataService>;

function toEpciUser(user: Awaited<ReturnType<EpciService['getCurrentUser']>>) {
	return create(EpciUserSchema, { id: user.id, name: user.name, roleId: user.roleId });
}

function toEpciDocumentSummary(item: Awaited<ReturnType<EpciService['listDocuments']>>[number]) {
	return create(EpciDocumentSummarySchema, {
		id: item.id,
		projectId: item.projectId,
		typeId: item.typeId,
		title: item.title,
		revision: item.revision,
		statusId: item.statusId,
		ownerId: item.ownerId,
	});
}

function toEpciDocument(item: Awaited<ReturnType<EpciService['getDocument']>>, updatedAt: string, updatedBy: string) {
	return create(EpciDocumentSchema, {
		id: item.id,
		projectId: item.projectId,
		typeId: item.typeId,
		title: item.title,
		revision: item.revision,
		statusId: item.statusId,
		ownerId: item.ownerId,
		markdown: item.markdown,
		updatedAt,
		updatedBy,
		notice: item.notice ?? '',
	});
}

function toEpciContextPack(item: Awaited<ReturnType<EpciService['buildContextPack']>>) {
	return create(EpciContextPackSchema, {
		state: item.state,
		openQuestions: item.openQuestions,
		changedSinceLastIssue: item.changedSinceLastIssue,
		sources: item.sources,
	});
}

function toEpciWorkflowTemplate(item: Awaited<ReturnType<EpciService['getWorkflowTemplate']>>) {
	return create(EpciWorkflowTemplateSchema, {
		id: item.id,
		title: item.title,
		markdown: item.markdown,
		objectType: item.objectType,
		inputs: item.inputs.map((input) => ({ name: input.name, type: input.type })),
	});
}

function toEpciHandover(item: Awaited<ReturnType<EpciService['createHandover']>>) {
	return create(EpciHandoverSchema, {
		id: item.id,
		projectId: item.projectId,
		kind: item.kind,
		documentId: item.documentId,
		sectionIds: item.sectionIds ?? [],
		rowIds: item.rowIds ?? [],
		fromId: item.fromId,
		toId: item.toId,
		note: item.note,
		expectation: item.expectation,
		contextPack: toEpciContextPack(item.contextPack),
		state: item.state,
		createdAt: item.createdAt,
		dueAt: item.dueAt ?? '',
	});
}

function toEpciTask(item: Awaited<ReturnType<EpciService['promoteChecklistItem']>>) {
	return create(EpciTaskSchema, {
		id: item.id,
		projectId: item.projectId,
		title: item.title,
		discipline: item.discipline,
		assignee: item.assignee,
		assigned: item.assigned,
		source: create(EpciTaskSourceSchema, { type: item.source.type, id: item.source.id }),
		status: item.status,
		createdAt: item.createdAt,
		createdBy: item.createdBy,
	});
}

function toEpciLintResults(results: Awaited<ReturnType<EpciService['lintDocument']>>) {
	return results.map((item) =>
		create(EpciLintResultSchema, {
			ruleId: item.ruleId,
			severity: item.severity,
			message: item.message,
			sectionId: item.sectionId ?? '',
			rowId: item.rowId ?? '',
		}),
	);
}

function toEpciEstimateLine(item: Awaited<ReturnType<EpciService['saveEstimateLine']>>) {
	return create(EpciEstimateLineSchema, {
		id: item.id,
		projectId: item.projectId,
		activityTypeId: item.activityTypeId,
		disciplineId: item.disciplineId,
		unitId: item.unitId,
		...(item.quantity !== undefined ? { quantity: item.quantity } : {}),
		...(item.quantityMod !== undefined ? { quantityMod: item.quantityMod } : {}),
		normHours: item.normHours,
		mode: item.mode,
		...(item.included !== undefined ? { included: item.included } : {}),
	});
}

function toEpciEstimate(item: Awaited<ReturnType<EpciService['getEstimate']>>) {
	return create(EpciEstimateSchema, {
		id: item.id,
		projectId: item.projectId,
		mode: item.mode,
		lines: item.lines.map((line) => toEpciEstimateLine(line)),
		frozen: item.frozen ?? false,
		normLibraryVersion: item.normLibraryVersion ?? 0,
	});
}

function toEstimateComputation(item: Awaited<ReturnType<EpciService['computeEstimate']>>) {
	return create(EstimateComputationSchema, {
		estimateId: item.estimateId,
		lines: item.lines.map((line) => create(EstimateLineHoursSchema, line)),
		totalHours: item.totalHours,
		perDiscipline: item.perDiscipline,
		perBlock: item.perBlock,
	});
}

function toEpciFinding(item: Awaited<ReturnType<EpciService['listFindings']>>[number]) {
	return create(EpciFindingSchema, {
		id: item.id,
		projectId: item.projectId,
		monitorId: item.monitorId,
		title: item.title,
		evidence: item.evidence,
		objectRefs: item.objectRefs,
		state: item.state,
		proposalId: item.proposalId ?? '',
	});
}

function toEpciProposal(item: Awaited<ReturnType<EpciService['getProposal']>>) {
	return create(EpciProposalSchema, {
		id: item.id,
		createdBy: item.createdBy,
		summary: item.summary,
		changes: item.changes.map((change) =>
			create(EpciChangeSchema, {
				op: change.op,
				objectType: change.objectType,
				objectId: change.objectId ?? '',
				patchJson: JSON.stringify(change.patch),
			}),
		),
		state: item.state,
		findingId: item.findingId ?? '',
	});
}

function toCompanyImportSession(item: Awaited<ReturnType<EpciService['importCompanyData']>>) {
	return create(CompanyImportSessionSchema, {
		id: item.id,
		source: item.source,
		state: item.state,
		deltas: item.deltas.map((delta) => create(CompanyDeltaSchema, delta)),
		unmappedCount: item.unmappedCount,
		version: item.version,
		parkedIds: item.parkedIds ?? [],
	});
}

function toEpciDeliverable(item: Awaited<ReturnType<EpciService['updateDeliverable']>>) {
	return create(EpciDeliverableSchema, {
		id: item.id,
		projectId: item.projectId,
		title: item.title,
		kind: item.kind,
		status: item.status,
	});
}

function toEpciTag(item: Awaited<ReturnType<EpciService['listTags']>>[number]) {
	return create(EpciTagSchema, {
		id: item.id,
		projectId: item.projectId,
		code: item.code,
		kind: item.kind,
		description: item.description ?? '',
		relations: item.relations,
	});
}

function toCompanyPolicy(item: Awaited<ReturnType<EpciService['getPolicy']>>) {
	return create(CompanyPolicySchema, {
		id: item.id,
		reviewDefaultDepth: item.reviewDefaultDepth,
		safetyTypesFullReview: item.safetyTypesFullReview,
		monitors: item.monitors.map((monitor) =>
			create(MonitorConfigSchema, {
				id: monitor.id,
				name: monitor.name,
				enabled: monitor.enabled,
				...(monitor.threshold !== undefined ? { threshold: monitor.threshold } : {}),
				autonomy: monitor.autonomy,
			}),
		),
	});
}

function toCompileRequisition(item: Awaited<ReturnType<EpciService['compileRequisition']>>) {
	return create(CompileRequisitionResponseSchema, {
		packageDocId: item.packageDocId,
		sections: item.sections.map((section) => create(RequisitionSectionSchema, section)),
	});
}

function toCompanyData(item: Awaited<ReturnType<EpciService['publishCompanyData']>>) {
	return create(CompanyDataSchema, {
		version: item.version,
		note: item.note,
		approvedBy: item.approvedBy,
		at: item.at,
		changelog: item.changelog.map((entry) => create(CompanyDataChangelogEntrySchema, entry)),
	});
}

function toTemplatePreview(item: Awaited<ReturnType<EpciService['previewTemplate']>>) {
	return create(TemplatePreviewSchema, {
		templateId: item.templateId,
		title: item.title,
		inputs: item.inputs.map((input) => create(TemplatePreviewInputSchema, input)),
		deliverables: item.deliverables.map((entry) => create(TemplatePreviewItemSchema, entry)),
		tasks: item.tasks.map((entry) => create(TemplatePreviewItemSchema, entry)),
		studies: item.studies.map((entry) => create(TemplatePreviewItemSchema, entry)),
	});
}

function toEpciProject(item: Awaited<ReturnType<EpciService['createProjectFromTemplate']>>) {
	return create(EpciProjectSchema, {
		id: item.id,
		title: item.title,
		templateId: item.templateId,
		companyDataVersion: item.companyDataVersion,
		inputs: Object.entries(item.inputs).map(([name, value]) => create(TemplateInputEntrySchema, { name, value })),
		tasks: item.tasks.map((task) => toEpciTask(task as Awaited<ReturnType<EpciService['promoteChecklistItem']>>)),
		deliverables: item.deliverables.map((deliverable) =>
			create(EpciDeliverableSchema, {
				id: deliverable.id,
				projectId: deliverable.projectId,
				title: deliverable.title,
				kind: deliverable.kind,
				status: deliverable.status,
			}),
		),
		tags: item.tags,
	});
}

function toNormLibrary(library: Awaited<ReturnType<ReturnType<typeof createEpciDataService>['getNormLibrary']>>) {
	return create(NormLibrarySchema, {
		id: library.id,
		version: library.version,
		effectiveFrom: library.effectiveFrom,
		activityTypes: library.activityTypes.map((item) =>
			create(ActivityTypeSchema, {
				id: item.id,
				name: item.name,
				disciplineId: item.disciplineId,
				block: item.block,
				activityKind: item.activityKind,
				unitId: item.unitId,
				...(item.normNew != null ? { normNew: item.normNew } : {}),
				...(item.normMod != null ? { normMod: item.normMod } : {}),
				...(item.percentOf ? { percentOf: create(PercentOfSchema, item.percentOf) } : {}),
				producesDeliverableKind: item.producesDeliverableKind ?? '',
			}),
		),
	});
}

export function registerWorkspaceRoutes(router: ConnectRouter, store: WorkspaceStore): void {
	const epci = createEpciDataService();
	const threads: ServiceImpl<typeof ThreadService> = {
		listThreads(request, context) {
			requireBearer(context);
			return {
				threads: store.listThreads({ includeArchived: request.includeArchived }).map(toThread),
			};
		},
		getThread(request, context) {
			requireBearer(context);
			const thread = store.getThread(request.id);
			if (!thread) throw new ConnectError('thread not found', Code.NotFound);
			return toThread(thread);
		},
		createThread(request, context) {
			requireBearer(context);
			const parentKind =
				request.parentKind === ThreadParentKind.THREAD_PARENT_PROJECT
					? 'project'
					: request.parentKind === ThreadParentKind.THREAD_PARENT_PHASE
						? 'phase'
						: null;
			if (!parentKind || request.parentId.trim().length === 0) {
				throw new ConnectError('parent scope required', Code.InvalidArgument);
			}
			try {
				return toThread(store.createThread(request.title, { kind: parentKind, id: request.parentId }));
			} catch (error) {
				asConnectError(error);
			}
		},
		archiveThread(request, context) {
			requireBearer(context);
			try {
				return toThread(store.archiveThread(request.id));
			} catch (error) {
				asConnectError(error);
			}
		},
		renameThread(request, context) {
			requireBearer(context);
			try {
				return toThread(store.renameThread(request.id, request.title));
			} catch (error) {
				asConnectError(error);
			}
		},
	};
	const navigation: ServiceImpl<typeof NavigationService> = {
		listGlobalScreens(_request, context) {
			requireBearer(context);
			return {
				screens: store.listGlobalScreens().map((screen) =>
					create(GlobalScreenSchema, {
						id: screen.id,
						title: screen.title,
					}),
				),
			};
		},
		listProjects(_request, context) {
			requireBearer(context);
			return {
				projects: store.listProjects().map((project) =>
					create(ProjectSchema, {
						id: project.id,
						title: project.title,
						frameAgreementId: project.frameAgreementId,
					}),
				),
			};
		},
		listPhases(request, context) {
			requireBearer(context);
			return {
				phases: store.listPhases(request.projectId).map((phase) =>
					create(PhaseSchema, {
						id: phase.id,
						projectId: phase.projectId,
						title: phase.title,
						sortOrder: phase.sortOrder,
					}),
				),
			};
		},
		getOverview(request, context) {
			requireBearer(context);
			if (request.kind === OverviewKind.OVERVIEW_GLOBAL) {
				const screen = store.getGlobalScreen(request.id);
				if (!screen) throw new ConnectError('overview not found', Code.NotFound);
				return create(OverviewSchema, { id: screen.id, title: screen.title, body: screen.body });
			}
			if (request.kind === OverviewKind.OVERVIEW_PROJECT) {
				const project = store.getProject(request.id);
				if (!project) throw new ConnectError('overview not found', Code.NotFound);
				return create(OverviewSchema, { id: project.id, title: project.title, body: project.body });
			}
			if (request.kind === OverviewKind.OVERVIEW_PHASE) {
				const phase = store.getPhase(request.id);
				if (!phase) throw new ConnectError('overview not found', Code.NotFound);
				return create(OverviewSchema, { id: phase.id, title: phase.title, body: phase.body });
			}
			throw new ConnectError('overview kind required', Code.InvalidArgument);
		},
		getWorkModule(request, context) {
			requireBearer(context);
			const scopeKind = fromProtoScope(request.scopeKind);
			const moduleName = fromProtoModule(request.module);
			if (!scopeKind || !moduleName || request.id.trim().length === 0) {
				throw new ConnectError('work module scope required', Code.InvalidArgument);
			}
			try {
				return toWorkModule(store.getWorkModule(scopeKind, request.id, moduleName));
			} catch (error) {
				asConnectError(error);
			}
		},
		listWorkItems(_request, context) {
			requireBearer(context);
			return {
				items: store.listWorkItems().map((item) => create(WorkItemSchema, item)),
			};
		},
		updateWorkItemStatus(request, context) {
			requireBearer(context);
			if (request.id.trim().length === 0 || request.status.trim().length === 0) {
				throw new ConnectError('work item required', Code.InvalidArgument);
			}
			try {
				return create(WorkItemSchema, store.updateWorkItemStatus(request.id, request.status));
			} catch (error) {
				asConnectError(error);
			}
		},
		updateWorkItem(request, context) {
			requireBearer(context);
			if (request.id.trim().length === 0) {
				throw new ConnectError('work item required', Code.InvalidArgument);
			}
			try {
				return create(
					WorkItemSchema,
					store.updateWorkItem(request.id, {
						...(request.title !== undefined ? { title: request.title } : {}),
						...(request.status !== undefined ? { status: request.status } : {}),
						...(request.priority !== undefined ? { priority: request.priority } : {}),
						...(request.startDate !== undefined ? { startDate: request.startDate } : {}),
						...(request.endDate !== undefined ? { endDate: request.endDate } : {}),
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		createWorkItem(request, context) {
			requireBearer(context);
			try {
				return create(
					WorkItemSchema,
					store.createWorkItem({
						title: request.title,
						projectTitle: request.projectTitle,
						assignee: request.assignee,
						startDate: request.startDate,
						endDate: request.endDate,
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		getMasterPlan(request, context) {
			requireBearer(context);
			return schedule(store.getMasterPlan(request.frameAgreementId));
		},
		getProjectPlan(request, context) {
			requireBearer(context);
			const scopeKind = fromProtoScope(request.scopeKind);
			if (!scopeKind || request.id.trim().length === 0) {
				throw new ConnectError('work module scope required', Code.InvalidArgument);
			}
			try {
				return schedule(store.getProjectPlan(scopeKind, request.id));
			} catch (error) {
				asConnectError(error);
			}
		},
		listLibraryRecords(request, context) {
			requireBearer(context);
			const scopeKind = fromProtoScope(request.scopeKind);
			const kind = fromLibraryKind(request.kind);
			if (!scopeKind || !kind || request.id.trim().length === 0) {
				throw new ConnectError('library scope required', Code.InvalidArgument);
			}
			try {
				return {
					objects: store.listLibraryRecords(scopeKind, request.id, kind).map((record) => toProtoObject(record)),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
		listWorkflows(_request, context) {
			requireBearer(context);
			return {
				workflows: store
					.listWorkflows()
					.map((workflow) =>
						create(WorkflowSummarySchema, { id: workflow.id, title: workflow.title, objectType: workflow.objectType }),
					),
			};
		},
		getWorkflow(request, context) {
			requireBearer(context);
			try {
				const workflow = store.getWorkflow(request.id);
				return create(WorkflowSchema, {
					id: workflow.id,
					title: workflow.title,
					description: workflow.description,
					objectType: workflow.objectType,
					markdown: workflow.markdown,
					inputs: workflow.inputs.map((field) => create(WorkflowFieldSchema, field)),
					conditions: workflow.conditions.map((field) => create(WorkflowFieldSchema, field)),
					steps: workflow.steps.map((step) => create(WorkflowStepSchema, step)),
				});
			} catch (error) {
				asConnectError(error);
			}
		},
		listCompanyCatalog(request, context) {
			requireBearer(context);
			const kind = fromCompanyKind(request.kind);
			if (!kind) throw new ConnectError('company catalog required', Code.InvalidArgument);
			return {
				objects: store.listCompanyCatalog(kind).map((record) => toProtoObject(record)),
			};
		},
		async getVocabularies(request, context) {
			requireBearer(context);
			const version = request.version === 1 ? 1 : 0;
			return toVocabularies(await epci.getVocabularies(version));
		},
		async getNormLibrary(request, context) {
			requireBearer(context);
			try {
				return toNormLibrary(await epci.getNormLibrary(request.version || 1));
			} catch (error) {
				asConnectError(error);
			}
		},
		async mapTerm(request, context) {
			requireBearer(context);
			try {
				await epci.mapTerm(request.id, request.kind);
				return toVocabularies(await epci.getVocabularies(0));
			} catch (error) {
				asConnectError(error);
			}
		},
		async listEpciUsers(_request, context) {
			requireBearer(context);
			return { users: (await epci.listUsers()).map(toEpciUser) };
		},
		async getEpciSession(_request, context) {
			requireBearer(context);
			try {
				return toEpciUser(await epci.getCurrentUser());
			} catch (error) {
				asConnectError(error);
			}
		},
		async switchEpciSession(request, context) {
			requireBearer(context);
			try {
				await epci.switchUser(request.id);
				return toEpciUser(await epci.getCurrentUser());
			} catch (error) {
				asConnectError(error);
			}
		},
		async listEpciDocuments(request, context) {
			requireBearer(context);
			const items = await epci.listDocuments(request.projectId || undefined);
			return { documents: items.map(toEpciDocumentSummary) };
		},
		async getEpciDocument(request, context) {
			requireBearer(context);
			try {
				const item = await epci.getDocument(request.id);
				const revisions = await epci.listRevisions(request.id);
				const last = revisions[revisions.length - 1];
				return toEpciDocument(item, last?.at ?? '', last?.byId ?? item.ownerId);
			} catch (error) {
				asConnectError(error);
			}
		},
		async saveEpciDocument(request, context) {
			requireBearer(context);
			try {
				const item = await epci.saveDocument(request.id, request.markdown, request.baseRevision);
				const revisions = await epci.listRevisions(request.id);
				const last = revisions[revisions.length - 1];
				return toEpciDocument(item, last?.at ?? '', last?.byId ?? item.ownerId);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listEpciRevisions(request, context) {
			requireBearer(context);
			try {
				const revisions = await epci.listRevisions(request.id);
				return {
					revisions: revisions.map((item) =>
						create(EpciRevisionSchema, {
							revision: item.revision,
							markdown: item.markdown,
							updatedAt: item.at,
							updatedBy: item.byId,
							note: item.note ?? '',
						}),
					),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
		async lintEpciDocument(request, context) {
			requireBearer(context);
			try {
				return { results: toEpciLintResults(await epci.lintDocument(request.id)) };
			} catch (error) {
				asConnectError(error);
			}
		},
		async changeEpciDocumentStatus(request, context) {
			requireBearer(context);
			try {
				const { document, warnings } = await epci.changeDocumentStatus(
					request.documentId,
					request.statusId,
					request.reason ? { reason: request.reason } : undefined,
				);
				const revisions = await epci.listRevisions(document.id);
				const last = revisions[revisions.length - 1];
				return {
					document: toEpciDocument(document, last?.at ?? '', last?.byId ?? document.ownerId),
					warnings: toEpciLintResults(warnings),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
		async attestEpciReview(request, context) {
			requireBearer(context);
			try {
				const item = await epci.attestReview(request.documentId, {
					depth: request.depth as 'skim' | 'full',
					sectionsReviewed: [...request.sectionsReviewed],
					...(request.note ? { note: request.note } : {}),
				});
				const revisions = await epci.listRevisions(item.id);
				const last = revisions[revisions.length - 1];
				return toEpciDocument(item, last?.at ?? '', last?.byId ?? item.ownerId);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listEpciDocumentTypes(_request, context) {
			requireBearer(context);
			return {
				types: (await epci.listDocumentTypes()).map((item) =>
					create(EpciDocumentTypeSummarySchema, { id: item.id, name: item.name, editor: item.editor }),
				),
			};
		},
		async listEpciWorkflowTemplates(_request, context) {
			requireBearer(context);
			return {
				templates: (await epci.listWorkflowTemplates()).map(toEpciWorkflowTemplate),
			};
		},
		async getEpciWorkflowTemplate(request, context) {
			requireBearer(context);
			try {
				return toEpciWorkflowTemplate(await epci.getWorkflowTemplate(request.id));
			} catch (error) {
				asConnectError(error);
			}
		},
		async createEpciDocument(request, context) {
			requireBearer(context);
			try {
				const item = await epci.createDocument(request.projectId || 'proj-alfa', request.typeId, request.title);
				const revisions = await epci.listRevisions(item.id);
				const last = revisions[revisions.length - 1];
				return toEpciDocument(item, last?.at ?? '', last?.byId ?? item.ownerId);
			} catch (error) {
				asConnectError(error);
			}
		},
		async buildContextPack(request, context) {
			requireBearer(context);
			try {
				return toEpciContextPack(await epci.buildContextPack(request.documentId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async createHandover(request, context) {
			requireBearer(context);
			try {
				return toEpciHandover(
					await epci.createHandover({
						documentId: request.documentId,
						kind: request.kind as 'continue' | 'review' | 'input',
						sectionIds: request.sectionIds,
						rowIds: request.rowIds,
						toId: request.toId,
						note: request.note,
						expectation: request.expectation,
						dueAt: request.dueAt || undefined,
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async respondHandover(request, context) {
			requireBearer(context);
			try {
				return toEpciHandover(
					await epci.respondHandover(request.handoverId, request.action as 'accept' | 'decline' | 'done'),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listHandovers(request, context) {
			requireBearer(context);
			return { handovers: (await epci.listHandovers(request.documentId || undefined)).map(toEpciHandover) };
		},
		async promoteChecklistItem(request, context) {
			requireBearer(context);
			try {
				return toEpciTask(await epci.promoteChecklistItem(request.documentId, request.itemId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async startChecklistRun(request, context) {
			requireBearer(context);
			try {
				const item = await epci.startChecklistRun(request.templateDocumentId);
				const revisions = await epci.listRevisions(item.id);
				const last = revisions[revisions.length - 1];
				return toEpciDocument(item, last?.at ?? '', last?.byId ?? item.ownerId);
			} catch (error) {
				asConnectError(error);
			}
		},
		async promoteWorksheetRow(request, context) {
			requireBearer(context);
			try {
				return toEpciTask(await epci.promoteWorksheetRow(request.documentId, request.rowId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async getEstimate(request, context) {
			requireBearer(context);
			try {
				return toEpciEstimate(await epci.getEstimate(request.projectId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async saveEstimateLine(request, context) {
			requireBearer(context);
			try {
				const line = request.line;
				if (!line) throw new ConnectError('estimate line required', Code.InvalidArgument);
				return toEpciEstimateLine(
					await epci.saveEstimateLine(request.estimateId, {
						id: line.id,
						projectId: line.projectId,
						activityTypeId: line.activityTypeId,
						disciplineId: line.disciplineId,
						unitId: line.unitId,
						...(line.quantity !== undefined ? { quantity: line.quantity } : {}),
						...(line.quantityMod !== undefined ? { quantityMod: line.quantityMod } : {}),
						normHours: line.normHours,
						mode: line.mode as 'new' | 'modification',
						...(line.included !== undefined ? { included: line.included } : {}),
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async computeEstimate(request, context) {
			requireBearer(context);
			try {
				return toEstimateComputation(await epci.computeEstimate(request.estimateId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async freezeEstimate(request, context) {
			requireBearer(context);
			try {
				return toEpciEstimate(await epci.freezeEstimate(request.estimateId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async checkRelease(request, context) {
			requireBearer(context);
			try {
				const check = await epci.checkRelease(request.packageDocumentId);
				return {
					ready: check.ready,
					conditions: check.conditions.map((condition) => ({
						id: condition.id,
						label: condition.label,
						satisfied: condition.satisfied,
						message: condition.message,
					})),
					lint: toEpciLintResults(check.lint),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
		async listFindings(request, context) {
			requireBearer(context);
			return {
				findings: (await epci.listFindings(request.projectId || undefined)).map(toEpciFinding),
			};
		},
		async dismissFinding(request, context) {
			requireBearer(context);
			try {
				return toEpciFinding(await epci.dismissFinding(request.id, request.reason));
			} catch (error) {
				asConnectError(error);
			}
		},
		async getProposal(request, context) {
			requireBearer(context);
			try {
				return toEpciProposal(await epci.getProposal(request.id));
			} catch (error) {
				asConnectError(error);
			}
		},
		async decideProposal(request, context) {
			requireBearer(context);
			try {
				const proposal = await epci.decideProposal(request.id, request.decision as 'accept' | 'reject');
				const finding = proposal.findingId
					? (await epci.listFindings()).find((item) => item.id === proposal.findingId)
					: undefined;
				return {
					proposal: toEpciProposal(proposal),
					...(finding ? { finding: toEpciFinding(finding) } : {}),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
		async importCompanyData(request, context) {
			requireBearer(context);
			try {
				return toCompanyImportSession(await epci.importCompanyData(request.source));
			} catch (error) {
				asConnectError(error);
			}
		},
		async publishCompanyData(request, context) {
			requireBearer(context);
			try {
				return toCompanyData(await epci.publishCompanyData(request.note));
			} catch (error) {
				asConnectError(error);
			}
		},
		async previewTemplate(request, context) {
			requireBearer(context);
			try {
				return toTemplatePreview(
					await epci.previewTemplate(
						request.templateId,
						Object.fromEntries(request.inputs.map((item) => [item.name, item.value])),
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async createProjectFromTemplate(request, context) {
			requireBearer(context);
			try {
				return toEpciProject(
					await epci.createProjectFromTemplate(
						request.templateId,
						Object.fromEntries(request.inputs.map((item) => [item.name, item.value])),
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listEpciAudit(request, context) {
			requireBearer(context);
			return {
				entries: (await epci.listAudit(request.objectId)).map((item) =>
					create(EpciAuditEntrySchema, {
						id: item.id,
						objectId: item.objectId,
						at: item.at,
						byId: item.byId,
						byAgent: item.byAgent ?? false,
						action: item.action,
						note: item.note ?? '',
					}),
				),
			};
		},
		async listComments(request, context) {
			requireBearer(context);
			try {
				const comments = await epci.listComments(request.documentId, {
					includeResolved: request.includeResolved,
				});
				return { comments: comments.map(toEpciComment) };
			} catch (error) {
				asConnectError(error);
			}
		},
		async addComment(request, context) {
			requireBearer(context);
			try {
				const anchor = request.anchor;
				if (!anchor) throw new ConnectError('anchor block required', Code.InvalidArgument);
				return toEpciComment(
					await epci.addComment(
						request.documentId,
						{
							blockId: anchor.blockId,
							...(anchor.from !== undefined ? { from: anchor.from } : {}),
							...(anchor.to !== undefined ? { to: anchor.to } : {}),
							...(anchor.cell ? { cell: { rowId: anchor.cell.rowId, colId: anchor.cell.colId } } : {}),
						},
						request.body,
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async replyComment(request, context) {
			requireBearer(context);
			try {
				return toEpciComment(await epci.replyComment(request.commentId, request.body));
			} catch (error) {
				asConnectError(error);
			}
		},
		async resolveComment(request, context) {
			requireBearer(context);
			try {
				return toEpciComment(await epci.resolveComment(request.commentId));
			} catch (error) {
				asConnectError(error);
			}
		},
		async listSuggestions(request, context) {
			requireBearer(context);
			try {
				const suggestions = await epci.listSuggestions(request.documentId, request.authorId || undefined);
				return { suggestions: suggestions.map(toEpciSuggestion) };
			} catch (error) {
				asConnectError(error);
			}
		},
		async decideSuggestion(request, context) {
			requireBearer(context);
			try {
				return toEpciSuggestion(await epci.decideSuggestion(request.id, request.decision as 'accept' | 'reject'));
			} catch (error) {
				asConnectError(error);
			}
		},
		async decideAllSuggestions(request, context) {
			requireBearer(context);
			try {
				const decided = await epci.decideAllSuggestions(
					request.documentId,
					request.decision as 'accept' | 'reject',
					request.authorId || undefined,
				);
				return { decided: decided.map(toEpciSuggestion) };
			} catch (error) {
				asConnectError(error);
			}
		},
		async listTasks(request, context) {
			requireBearer(context);
			return {
				tasks: (await epci.listTasks(request.projectId || undefined)).map(toEpciTask),
			};
		},
		async listMyWork(_request, context) {
			requireBearer(context);
			return {
				items: (await epci.listMyWork()).map(toEpciTask),
			};
		},
		async updateTask(request, context) {
			requireBearer(context);
			try {
				return toEpciTask(
					await epci.updateTask(request.id, {
						...(request.title !== undefined ? { title: request.title } : {}),
						...(request.status !== undefined ? { status: request.status } : {}),
						...(request.discipline !== undefined ? { discipline: request.discipline } : {}),
						...(request.assignee !== undefined ? { assignee: request.assignee } : {}),
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listDeliverables(request, context) {
			requireBearer(context);
			return {
				deliverables: (await epci.listDeliverables(request.projectId || undefined)).map(toEpciDeliverable),
			};
		},
		async updateDeliverable(request, context) {
			requireBearer(context);
			try {
				return toEpciDeliverable(
					await epci.updateDeliverable(request.id, {
						...(request.title !== undefined ? { title: request.title } : {}),
						...(request.status !== undefined ? { status: request.status as 'placeholder' } : {}),
						...(request.kind !== undefined ? { kind: request.kind as 'drawing' } : {}),
					}),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async listTags(request, context) {
			requireBearer(context);
			return {
				tags: (await epci.listTags(request.projectId || undefined)).map(toEpciTag),
			};
		},
		async parkTerm(request, context) {
			requireBearer(context);
			try {
				return toVocabularies(await epci.parkTerm(request.id, request.parked));
			} catch (error) {
				asConnectError(error);
			}
		},
		async saveVocabulary(request, context) {
			requireBearer(context);
			try {
				const vocabularies = request.vocabularies;
				if (!vocabularies) throw new ConnectError('vocabulary required', Code.InvalidArgument);
				return toVocabularies(
					await epci.saveVocabulary(
						{
							statuses: vocabularies.statuses.map((item) => ({
								id: item.id,
								code: item.code,
								label: item.label,
								kind: item.kind as 'draft',
								order: item.order,
							})),
							disciplines: vocabularies.disciplines.map((item) => ({
								id: item.id,
								code: item.code,
								name: item.name,
								...(item.family ? { family: item.family } : {}),
							})),
							units: vocabularies.units.map((item) => ({
								id: item.id,
								label: item.label,
								unitKind: item.unitKind as 'per_day',
								...(item.deliverableKind ? { deliverableKind: item.deliverableKind as 'drawing' } : {}),
							})),
							roles: vocabularies.roles.map((item) => ({
								id: item.id,
								name: item.name,
								rights: [...item.rights],
							})),
							unmapped: vocabularies.unmapped.map((item) => ({
								id: item.id,
								term: item.term,
								family: item.family as 'unit',
								...(item.suggestion
									? { suggestion: { kind: item.suggestion.kind, confidence: item.suggestion.confidence } }
									: {}),
								parked: item.parked,
							})),
						},
						request.note,
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async saveNormLibrary(request, context) {
			requireBearer(context);
			try {
				const library = request.library;
				if (!library) throw new ConnectError('norm library needs an id', Code.InvalidArgument);
				return toNormLibrary(
					await epci.saveNormLibrary(
						{
							id: library.id,
							version: library.version,
							effectiveFrom: library.effectiveFrom,
							activityTypes: library.activityTypes.map((item) => ({
								id: item.id,
								name: item.name,
								disciplineId: item.disciplineId,
								block: item.block as 'engineering',
								activityKind: item.activityKind as 'produce',
								unitId: item.unitId,
								...(item.normNew !== undefined ? { normNew: item.normNew } : {}),
								...(item.normMod !== undefined ? { normMod: item.normMod } : {}),
								...(item.percentOf
									? {
											percentOf: {
												basis: item.percentOf.basis as 'total_engineering_hours',
												percent: item.percentOf.percent,
											},
										}
									: {}),
								...(item.producesDeliverableKind
									? { producesDeliverableKind: item.producesDeliverableKind as 'drawing' }
									: {}),
							})),
						},
						request.note,
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async getPolicy(_request, context) {
			requireBearer(context);
			return toCompanyPolicy(await epci.getPolicy());
		},
		async savePolicy(request, context) {
			requireBearer(context);
			try {
				const next = request.policy;
				if (!next) throw new ConnectError('review depth must be skim or full', Code.InvalidArgument);
				return toCompanyPolicy(
					await epci.savePolicy(
						{
							id: next.id,
							reviewDefaultDepth: next.reviewDefaultDepth as 'skim',
							safetyTypesFullReview: next.safetyTypesFullReview,
							monitors: next.monitors.map((monitor) => ({
								id: monitor.id,
								name: monitor.name,
								enabled: monitor.enabled,
								...(monitor.threshold !== undefined ? { threshold: monitor.threshold } : {}),
								autonomy: monitor.autonomy as 'observe',
							})),
						},
						request.note,
					),
				);
			} catch (error) {
				asConnectError(error);
			}
		},
		async compileRequisition(request, context) {
			requireBearer(context);
			try {
				return toCompileRequisition(await epci.compileRequisition(request.packageDocId));
			} catch (error) {
				asConnectError(error);
			}
		},
	};
	const messages: ServiceImpl<typeof MessageService> = {
		listMessages(request, context) {
			requireBearer(context);
			if (!store.getThread(request.threadId)) throw new ConnectError('thread not found', Code.NotFound);
			return { messages: store.listMessages(request.threadId).map(toMessage) };
		},
		sendMessage(request, context) {
			requireBearer(context);
			try {
				const sent = store.sendMessage(request.threadId, request.body);
				return {
					userMessage: toMessage(sent.userMessage),
					assistantMessage: toMessage(sent.assistantMessage),
				};
			} catch (error) {
				asConnectError(error);
			}
		},
	};
	const documents: ServiceImpl<typeof DocumentService> = {
		listDocuments(_request, context) {
			requireBearer(context);
			return { documents: store.listDocuments().map(toDocument) };
		},
		getDocument(request, context) {
			requireBearer(context);
			const document = store.getDocument(request.id);
			if (!document) throw new ConnectError('document not found', Code.NotFound);
			return toDocument(document);
		},
		updateDocument(request, context) {
			requireBearer(context);
			const document = store.updateDocument(request.id, request.body);
			if (!document) throw new ConnectError('document not found', Code.NotFound);
			return toDocument(document);
		},
	};
	router.service(ThreadService, threads);
	router.service(MessageService, messages);
	router.service(DocumentService, documents);
	router.service(NavigationService, navigation);
}

export function startWorkspaceServer(options?: {
	port?: number;
	host?: string;
	store?: WorkspaceStore;
}): Promise<Server> {
	const store = options?.store ?? createWorkspaceStore();
	const connect = connectNodeAdapter({
		routes: (router) => registerWorkspaceRoutes(router, store),
	});
	const server = createServer((request, response) => {
		const path = (request.url ?? '/').split('?')[0] ?? '/';
		if (request.method === 'GET' && path === '/healthz') {
			response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
			response.end('ok');
			return;
		}
		try {
			connect(request, response);
		} catch (error) {
			if (!response.headersSent) response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
			response.end(error instanceof Error ? error.message : 'server error');
		}
	});
	const port = options?.port ?? 0;
	const host = options?.host ?? '127.0.0.1';
	return new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(port, host, () => resolve(server));
	});
}
