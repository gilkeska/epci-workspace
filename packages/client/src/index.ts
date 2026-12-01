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
	type ProtoOverview,
	type ProtoThread,
	ThreadParentKind as ProtoThreadParentKind,
	type ProtoWorkItem,
	WorkModule as ProtoWorkModule,
	type ProtoWorkModuleView,
	WorkScopeKind as ProtoWorkScopeKind,
	ThreadService,
} from '@epci/proto';
import { fromProtoObject } from './fromObject';

export type {
	Attention,
	CompanyObject,
	DiaryPost,
	EstimateLine,
	LibraryObject,
	MaterialItem,
	ModuleObject,
	Requisition,
	WorkspaceObject,
} from '@epci/proto';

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
	updateWorkItemStatus: (id: string, status: string) => Promise<WorkItem>;
	getMasterPlan: (frameAgreementId: string) => Promise<PlanNode[]>;
	getProjectPlan: (scope: WorkScope) => Promise<PlanNode[]>;
	listLibraryRecords: (scope: WorkScope, kind: LibraryKindName) => Promise<LibraryRecord[]>;
	listWorkflows: () => Promise<WorkflowSummary[]>;
	getWorkflow: (id: string) => Promise<Workflow>;
	listCompanyCatalog: (kind: CompanyKindName) => Promise<CompanyRecord[]>;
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
		async updateWorkItemStatus(id, status) {
			return toWorkItem(await navigation.updateWorkItemStatus({ id, status }));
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
