import { createServer, type Server } from 'node:http';
import { create } from '@bufbuild/protobuf';
import type { ServiceImpl } from '@connectrpc/connect';
import { Code, ConnectError, type ConnectRouter, type HandlerContext } from '@connectrpc/connect';
import { connectNodeAdapter } from '@connectrpc/connect-node';
import {
	ChatMessageSchema,
	ChatRole,
	CompanyCatalogKind,
	DocumentSchema,
	DocumentService,
	GlobalScreenSchema,
	LibraryKind,
	MessageService,
	NavigationService,
	OverviewKind,
	OverviewSchema,
	PhaseSchema,
	PlanNodeKind,
	PlanNodeSchema,
	PlanScheduleSchema,
	ProjectSchema,
	ThreadParentKind,
	ThreadSchema,
	ThreadService,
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

function asConnectError(error: unknown): never {
	const message = error instanceof Error ? error.message : 'workspace request failed';
	if (
		message.startsWith('missing thread') ||
		message.startsWith('missing project') ||
		message.startsWith('missing phase') ||
		message.startsWith('missing work item')
	) {
		throw new ConnectError(message, Code.NotFound);
	}
	if (
		message === 'empty message' ||
		message === 'empty title' ||
		message === 'diary is project only' ||
		message.startsWith('missing module') ||
		message.startsWith('missing workflow') ||
		message.startsWith('invalid work status')
	) {
		throw new ConnectError(message, Code.InvalidArgument);
	}
	throw error;
}

export function registerWorkspaceRoutes(router: ConnectRouter, store: WorkspaceStore): void {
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
