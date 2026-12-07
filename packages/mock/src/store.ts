import {
	type CompanyKindName,
	type CompanyRecord,
	FRAME_INSPECTION,
	FRAME_PROCESS,
	FRAME_REFINING,
	type LibraryKindName,
	type LibraryRecord,
	type PlanNodeKindName,
	type PlanNodeRecord,
	seedCompany,
	seedLibrary,
	seedPlanNodes,
	seedWorkflows,
	type WorkflowRecord,
} from './catalogSeed';
import { seedWorkModules, type WorkModuleName, type WorkModuleRecord, type WorkScopeName } from './workModuleSeed';

export type {
	CompanyKindName,
	CompanyRecord,
	LibraryKindName,
	LibraryRecord,
	PlanNodeKindName,
	PlanNodeRecord,
	WorkflowRecord,
	WorkModuleName,
	WorkModuleRecord,
	WorkScopeName,
};

export type ThreadParentKind = 'unspecified' | 'project' | 'phase';

export type ThreadRecord = {
	id: string;
	title: string;
	updatedAtUnixMs: number;
	documentIds: string[];
	parentKind: ThreadParentKind;
	parentId: string;
	archivedAtUnixMs: number;
};

export type GlobalScreenRecord = {
	id: string;
	title: string;
	body: string;
};

export type ProjectRecord = {
	id: string;
	title: string;
	body: string;
	frameAgreementId: string;
};

export type PhaseRecord = {
	id: string;
	projectId: string;
	title: string;
	body: string;
	sortOrder: number;
};

export type ChatRoleName = 'user' | 'assistant';

export type MessageRecord = {
	id: string;
	threadId: string;
	role: ChatRoleName;
	body: string;
	createdAtUnixMs: number;
};

export type DocumentRecord = {
	id: string;
	title: string;
	body: string;
	updatedAtUnixMs: number;
};

export type WorkItemRecord = {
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

export type WorkspaceStore = {
	listThreads: (options?: { includeArchived?: boolean }) => ThreadRecord[];
	listThreadsForParent: (parentKind: Exclude<ThreadParentKind, 'unspecified'>, parentId: string) => ThreadRecord[];
	getThread: (id: string) => ThreadRecord | undefined;
	createThread: (title: string, parent: { kind: Exclude<ThreadParentKind, 'unspecified'>; id: string }) => ThreadRecord;
	archiveThread: (id: string) => ThreadRecord;
	renameThread: (id: string, title: string) => ThreadRecord;
	listMessages: (threadId: string) => MessageRecord[];
	sendMessage: (threadId: string, body: string) => { userMessage: MessageRecord; assistantMessage: MessageRecord };
	listDocuments: () => DocumentRecord[];
	getDocument: (id: string) => DocumentRecord | undefined;
	updateDocument: (id: string, body: string) => DocumentRecord | undefined;
	listGlobalScreens: () => GlobalScreenRecord[];
	listProjects: () => ProjectRecord[];
	listPhases: (projectId: string) => PhaseRecord[];
	getProject: (id: string) => ProjectRecord | undefined;
	getPhase: (id: string) => PhaseRecord | undefined;
	getGlobalScreen: (id: string) => GlobalScreenRecord | undefined;
	getWorkModule: (scopeKind: WorkScopeName, scopeId: string, module: WorkModuleName) => WorkModuleRecord;
	listWorkItems: () => WorkItemRecord[];
	createWorkItem: (input: {
		title: string;
		projectTitle: string;
		assignee: string;
		startDate?: string;
		endDate?: string;
	}) => WorkItemRecord;
	updateWorkItemStatus: (id: string, status: string) => WorkItemRecord;
	updateWorkItem: (
		id: string,
		patch: {
			title?: string;
			status?: string;
			priority?: string;
			startDate?: string;
			endDate?: string;
		},
	) => WorkItemRecord;
	getMasterPlan: (frameAgreementId: string) => PlanNodeRecord[];
	getProjectPlan: (scopeKind: WorkScopeName, scopeId: string) => PlanNodeRecord[];
	listLibraryRecords: (scopeKind: WorkScopeName, scopeId: string, kind: LibraryKindName) => LibraryRecord[];
	listWorkflows: () => WorkflowRecord[];
	getWorkflow: (id: string) => WorkflowRecord;
	listCompanyCatalog: (kind: CompanyKindName) => CompanyRecord[];
};

export type WorkspaceSeed = {
	threads: ThreadRecord[];
	messages: MessageRecord[];
	documents: DocumentRecord[];
	globalScreens: GlobalScreenRecord[];
	projects: ProjectRecord[];
	phases: PhaseRecord[];
	modules: WorkModuleRecord[];
	workItems: WorkItemRecord[];
	planNodes: PlanNodeRecord[];
	library: LibraryRecord[];
	workflows: WorkflowRecord[];
	company: CompanyRecord[];
};

const seededNow = 1_763_000_000_000;

const UNITS = ['Crude', 'Vacuum', 'Reformer', 'FCC', 'Alkylation', 'Coker', 'SRU', 'Amine', 'Hydrogen', 'Flare'];
const JOBS = [
	'exchanger pull',
	'valve overhaul',
	'pipe replacement',
	'scaffold',
	'insulation',
	'painting',
	'tray install',
	'pump alignment',
];

function moreProjects(frameAgreementId: string, prefix: string): ProjectRecord[] {
	return UNITS.flatMap((unit, unitIndex) =>
		JOBS.map((job, jobIndex) => ({
			id: `project-${prefix}-${unitIndex}-${jobIndex}`,
			title: `${unit} ${job}`,
			body: '',
			frameAgreementId,
		})),
	);
}

export function seedWorkspace(): WorkspaceSeed {
	return {
		globalScreens: [
			{
				id: 'global-my-work',
				title: 'My Work',
				body: 'Your assigned tasks, reviews, and open items across every active project.',
			},
			{
				id: 'global-company-standards',
				title: 'Company',
				body: 'Frame agreements, workflow templates, and the company catalogs.',
			},
			{
				id: 'global-master-plan',
				title: 'Master Plan',
				body: 'Projects under the selected frame agreement.',
			},
		],
		projects: [
			{
				id: 'project-refinery-ta',
				title: 'Refinery turnaround',
				body: 'Turnaround window for the crude unit and shared offsites.\nScope covers blinds, welds, and inspection hold points.',
				frameAgreementId: FRAME_REFINING,
			},
			{
				id: 'project-offsites',
				title: 'Offsites upgrade',
				body: 'Shared offsites: piperack, pumps, and instrument tie-ins.',
				frameAgreementId: FRAME_REFINING,
			},
			{
				id: 'project-utilities',
				title: 'Utilities shutdown',
				body: 'Steam, cooling water, and power during the turnaround.',
				frameAgreementId: FRAME_REFINING,
			},
			{
				id: 'project-catalyst',
				title: 'Catalyst changeout',
				body: 'Catalyst regeneration tie-in and reactor loop mechanical work.',
				frameAgreementId: FRAME_PROCESS,
			},
			{
				id: 'project-tankfarm',
				title: 'Tank farm inspection',
				body: 'Floor, shell, and roof inspection on the tank farm.',
				frameAgreementId: FRAME_INSPECTION,
			},
			...moreProjects(FRAME_REFINING, 'refining'),
			...moreProjects(FRAME_PROCESS, 'process'),
			...moreProjects(FRAME_INSPECTION, 'inspection'),
		],
		phases: [
			{
				id: 'phase-discovery',
				projectId: 'project-refinery-ta',
				title: 'Discovery',
				body: 'Scope confirmation, risk workshops, and resource loading.',
				sortOrder: 1,
			},
			{
				id: 'phase-planning',
				projectId: 'project-refinery-ta',
				title: 'Planning',
				body: 'Detailed schedules, isolation packages, and weld pack prep.',
				sortOrder: 2,
			},
			{
				id: 'phase-execution',
				projectId: 'project-refinery-ta',
				title: 'Execution',
				body: 'Field execution, quality holds, and turnover.',
				sortOrder: 3,
			},
		],
		documents: [
			{
				id: 'doc-isolation',
				title: 'Isolation plan',
				body: 'Isolate the crude unit before the turnaround window.\nConfirm blinds, drains, and gas tests.',
				updatedAtUnixMs: seededNow,
			},
			{
				id: 'doc-weld',
				title: 'Weld pack index',
				body: 'Weld packs for the reactor loop.\nHold points stay with the inspector.',
				updatedAtUnixMs: seededNow,
			},
		],
		threads: [
			{
				id: 'thread-turnaround',
				title: 'Isolation checklist',
				updatedAtUnixMs: seededNow + 2,
				// EPCI seed documents ride on the old thread links until the
				// project-data seeds (phase with real projects) land.
				documentIds: ['doc-isolation', 'DOC-0042', 'DOC-0051'],
				parentKind: 'phase',
				parentId: 'phase-planning',
				archivedAtUnixMs: 0,
			},
			{
				id: 'thread-weld',
				title: 'Weld pack review',
				updatedAtUnixMs: seededNow + 1,
				documentIds: ['doc-weld'],
				parentKind: 'phase',
				parentId: 'phase-planning',
				archivedAtUnixMs: 0,
			},
			{
				id: 'thread-project-brief',
				title: 'TA kickoff notes',
				updatedAtUnixMs: seededNow,
				documentIds: [],
				parentKind: 'project',
				parentId: 'project-refinery-ta',
				archivedAtUnixMs: 0,
			},
		],
		messages: [
			{
				id: 'msg-turnaround-user',
				threadId: 'thread-turnaround',
				role: 'user',
				body: 'What should we open first for the crude unit?',
				createdAtUnixMs: seededNow,
			},
			{
				id: 'msg-turnaround-assistant',
				threadId: 'thread-turnaround',
				role: 'assistant',
				body: 'Start with the isolation plan. It lists the blinds and the gas tests.',
				createdAtUnixMs: seededNow + 1,
			},
			{
				id: 'msg-weld-user',
				threadId: 'thread-weld',
				role: 'user',
				body: 'Where are the hold points?',
				createdAtUnixMs: seededNow,
			},
			{
				id: 'msg-weld-assistant',
				threadId: 'thread-weld',
				role: 'assistant',
				body: 'They stay with the inspector, noted in the weld pack index.',
				createdAtUnixMs: seededNow + 1,
			},
		],
		planNodes: seedPlanNodes(),
		library: seedLibrary(),
		workflows: seedWorkflows(),
		company: seedCompany(),
		modules: seedWorkModules(),
		workItems: [
			{
				id: 'work-blinds',
				title: 'Issue blind list',
				projectTitle: 'Refinery turnaround',
				priority: 'Medium',
				status: 'Pending',
				startDate: '2026-11-05',
				endDate: '2026-11-30',
				createdBy: 'Richard Stahl',
				assignee: 'Richard Stahl',
				assigned: true,
				following: false,
			},
			{
				id: 'work-procedures',
				title: 'Support routines and procedures',
				projectTitle: 'Refinery turnaround',
				priority: 'Medium',
				status: 'Pending',
				startDate: '2026-11-02',
				endDate: '2026-11-06',
				createdBy: 'Gil Ben Moshe',
				assignee: 'Gil Ben Moshe',
				assigned: true,
				following: true,
			},
			{
				id: 'work-welds',
				title: 'Weld pack hold points',
				projectTitle: 'Refinery turnaround',
				priority: 'High',
				status: 'In progress',
				startDate: '2026-11-10',
				endDate: '2026-11-22',
				createdBy: 'Inspector',
				assignee: 'Gil Ben Moshe',
				assigned: true,
				following: true,
			},
			{
				id: 'work-scope',
				title: 'Scope workshop notes',
				projectTitle: 'Refinery turnaround',
				priority: 'Low',
				status: 'Done',
				startDate: '2026-10-01',
				endDate: '2026-10-15',
				createdBy: 'Richard Stahl',
				assignee: 'Richard Stahl',
				assigned: true,
				following: false,
			},
			{
				id: 'work-catalyst',
				title: 'Reactor loop tie-in',
				projectTitle: 'Catalyst changeout',
				priority: 'High',
				status: 'In progress',
				startDate: '2026-11-12',
				endDate: '2026-11-20',
				createdBy: 'Gil Ben Moshe',
				assignee: 'Gil Ben Moshe',
				assigned: true,
				following: false,
			},
			{
				id: 'work-follow',
				title: 'Turnover dossier outline',
				projectTitle: 'Refinery turnaround',
				priority: 'Low',
				status: 'Pending',
				startDate: '2026-11-18',
				endDate: '2026-12-04',
				createdBy: 'Richard Stahl',
				assignee: 'Operations',
				assigned: false,
				following: true,
			},
			{
				id: 'work-scaffold',
				title: 'Piperack scaffold plan',
				projectTitle: 'Refinery turnaround',
				priority: 'High',
				status: 'In progress',
				startDate: '2026-11-03',
				endDate: '2026-11-14',
				createdBy: 'Jonah Hale',
				assignee: 'Jonah Hale',
				assigned: true,
				following: true,
			},
			{
				id: 'work-ndt',
				title: 'NDT review pack',
				projectTitle: 'Refinery turnaround',
				priority: 'Medium',
				status: 'Pending',
				startDate: '2026-11-16',
				endDate: '2026-11-27',
				createdBy: 'Amira Chen',
				assignee: 'Amira Chen',
				assigned: true,
				following: false,
			},
			{
				id: 'work-trays',
				title: 'Tray installation sequence',
				projectTitle: 'Refinery turnaround',
				priority: 'Medium',
				status: 'Done',
				startDate: '2026-10-06',
				endDate: '2026-10-20',
				createdBy: 'Priya Nair',
				assignee: 'Priya Nair',
				assigned: true,
				following: false,
			},
			{
				id: 'work-hydro',
				title: 'Hydrotest pack sign-off',
				projectTitle: 'Offsites upgrade',
				priority: 'High',
				status: 'In progress',
				startDate: '2026-11-09',
				endDate: '2026-11-21',
				createdBy: 'Celio Latorraca',
				assignee: 'Celio Latorraca',
				assigned: true,
				following: true,
			},
			{
				id: 'work-floor',
				title: 'Tank floor scan',
				projectTitle: 'Tank farm inspection',
				priority: 'Low',
				status: 'Pending',
				startDate: '2026-11-11',
				endDate: '2026-11-25',
				createdBy: 'Amira Chen',
				assignee: 'Amira Chen',
				assigned: false,
				following: true,
			},
		],
	};
}

function byNewest(
	left: { updatedAtUnixMs: number; id: string },
	right: { updatedAtUnixMs: number; id: string },
): number {
	if (right.updatedAtUnixMs !== left.updatedAtUnixMs) return right.updatedAtUnixMs - left.updatedAtUnixMs;
	return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

export function createWorkspaceStore(options?: {
	now?: () => number;
	seed?: WorkspaceSeed | null;
	createId?: () => string;
}): WorkspaceStore {
	const now = options?.now ?? Date.now;
	const createId = options?.createId ?? (() => crypto.randomUUID());
	const seed = options?.seed === undefined ? seedWorkspace() : options.seed;
	const threads = new Map<string, ThreadRecord>();
	const messages: MessageRecord[] = [];
	const documents = new Map<string, DocumentRecord>();
	const globalScreens = new Map<string, GlobalScreenRecord>();
	const projects = new Map<string, ProjectRecord>();
	const phases = new Map<string, PhaseRecord>();
	const modules = new Map<string, WorkModuleRecord>();
	const workItems: WorkItemRecord[] = [];
	const planNodes = (seed?.planNodes ?? []).map((node) => ({ ...node }));
	const library = (seed?.library ?? []).map((record) => ({ ...record }));
	const workflows = (seed?.workflows ?? []).map((workflow) => ({
		...workflow,
		inputs: workflow.inputs.map((field) => ({ ...field })),
		conditions: workflow.conditions.map((field) => ({ ...field })),
		steps: workflow.steps.map((step) => ({ ...step })),
	}));
	const company = (seed?.company ?? []).map((record) => ({ ...record }));

	for (const thread of seed?.threads ?? [])
		threads.set(thread.id, {
			...thread,
			documentIds: [...thread.documentIds],
			archivedAtUnixMs: thread.archivedAtUnixMs ?? 0,
		});
	for (const message of seed?.messages ?? []) messages.push({ ...message });
	for (const document of seed?.documents ?? []) documents.set(document.id, { ...document });
	for (const screen of seed?.globalScreens ?? []) globalScreens.set(screen.id, { ...screen });
	for (const project of seed?.projects ?? []) projects.set(project.id, { ...project });
	for (const phase of seed?.phases ?? []) phases.set(phase.id, { ...phase });
	for (const item of seed?.workItems ?? []) workItems.push({ ...item });
	for (const moduleRecord of seed?.modules ?? []) {
		modules.set(`${moduleRecord.scopeKind}:${moduleRecord.scopeId}:${moduleRecord.module}`, {
			...moduleRecord,
			metrics: moduleRecord.metrics.map((metric) => ({ ...metric })),
			rows: moduleRecord.rows.map((row) => ({ ...row })),
			objects: (moduleRecord.objects ?? []).map((object) => ({ ...object })),
		});
	}

	const isActive = (thread: ThreadRecord) => thread.archivedAtUnixMs === 0;

	return {
		listThreads(options) {
			return [...threads.values()]
				.filter((thread) => (options?.includeArchived ? true : isActive(thread)))
				.sort(byNewest);
		},
		listThreadsForParent(parentKind, parentId) {
			return [...threads.values()]
				.filter((thread) => isActive(thread) && thread.parentKind === parentKind && thread.parentId === parentId)
				.sort(byNewest);
		},
		getThread(id) {
			const thread = threads.get(id);
			return thread ? { ...thread, documentIds: [...thread.documentIds] } : undefined;
		},
		createThread(title, parent) {
			const trimmed = title.trim();
			if (parent.kind === 'project' && !projects.has(parent.id)) {
				throw new Error(`missing project ${parent.id}`);
			}
			if (parent.kind === 'phase' && !phases.has(parent.id)) {
				throw new Error(`missing phase ${parent.id}`);
			}
			const thread: ThreadRecord = {
				id: createId(),
				title: trimmed.length > 0 ? trimmed : 'New session',
				updatedAtUnixMs: now(),
				documentIds: [],
				parentKind: parent.kind,
				parentId: parent.id,
				archivedAtUnixMs: 0,
			};
			threads.set(thread.id, thread);
			return { ...thread, documentIds: [] };
		},
		archiveThread(id) {
			const thread = threads.get(id);
			if (!thread) throw new Error(`missing thread ${id}`);
			if (thread.archivedAtUnixMs > 0) {
				return { ...thread, documentIds: [...thread.documentIds] };
			}
			thread.archivedAtUnixMs = now();
			return { ...thread, documentIds: [...thread.documentIds] };
		},
		renameThread(id, title) {
			const thread = threads.get(id);
			if (!thread) throw new Error(`missing thread ${id}`);
			const trimmed = title.trim();
			if (!trimmed) throw new Error('empty title');
			thread.title = trimmed;
			thread.updatedAtUnixMs = now();
			return { ...thread, documentIds: [...thread.documentIds] };
		},
		listMessages(threadId) {
			return messages
				.filter((message) => message.threadId === threadId)
				.sort((left, right) => left.createdAtUnixMs - right.createdAtUnixMs || (left.id < right.id ? -1 : 1));
		},
		sendMessage(threadId, body) {
			const thread = threads.get(threadId);
			if (!thread) throw new Error(`missing thread ${threadId}`);
			const trimmed = body.trim();
			if (!trimmed) throw new Error('empty message');
			const sentAt = now();
			const userMessage: MessageRecord = {
				id: createId(),
				threadId,
				role: 'user',
				body: trimmed,
				createdAtUnixMs: sentAt,
			};
			const assistantMessage: MessageRecord = {
				id: createId(),
				threadId,
				role: 'assistant',
				body: `I saved your note. For document edits, ask to draft a section — edits land as suggestions on the canvas.`,
				createdAtUnixMs: sentAt + 1,
			};
			messages.push(userMessage, assistantMessage);
			thread.updatedAtUnixMs = assistantMessage.createdAtUnixMs;
			return { userMessage: { ...userMessage }, assistantMessage: { ...assistantMessage } };
		},
		listDocuments() {
			return [...documents.values()].sort((left, right) =>
				left.title < right.title ? -1 : left.title > right.title ? 1 : 0,
			);
		},
		getDocument(id) {
			const document = documents.get(id);
			return document ? { ...document } : undefined;
		},
		updateDocument(id, body) {
			const document = documents.get(id);
			if (!document) return undefined;
			document.body = body;
			document.updatedAtUnixMs = now();
			return { ...document };
		},
		listGlobalScreens() {
			return [...globalScreens.values()];
		},
		listProjects() {
			return [...projects.values()];
		},
		listPhases(projectId) {
			return [...phases.values()]
				.filter((phase) => phase.projectId === projectId)
				.sort((left, right) => left.sortOrder - right.sortOrder || (left.title < right.title ? -1 : 1));
		},
		getProject(id) {
			const project = projects.get(id);
			return project ? { ...project } : undefined;
		},
		getPhase(id) {
			const phase = phases.get(id);
			return phase ? { ...phase } : undefined;
		},
		getGlobalScreen(id) {
			const screen = globalScreens.get(id);
			return screen ? { ...screen } : undefined;
		},
		getWorkModule(scopeKind, scopeId, module) {
			if (scopeKind === 'project' && !projects.has(scopeId)) throw new Error(`missing project ${scopeId}`);
			if (scopeKind === 'phase' && !phases.has(scopeId)) throw new Error(`missing phase ${scopeId}`);
			if (module === 'diary' && scopeKind === 'phase') throw new Error('diary is project only');
			const record = modules.get(`${scopeKind}:${scopeId}:${module}`);
			if (!record) {
				if (scopeKind === 'project' && projects.has(scopeId)) {
					return { scopeKind, scopeId, module, description: '', metrics: [], rows: [], objects: [] };
				}
				throw new Error(`missing module ${module}`);
			}
			return {
				...record,
				metrics: record.metrics.map((metric) => ({ ...metric })),
				rows: record.rows.map((row) => ({ ...row })),
				objects: record.objects.map((object) => ({ ...object })),
			};
		},
		listWorkItems() {
			return workItems.map((item) => ({ ...item }));
		},
		createWorkItem({ title, projectTitle, assignee, startDate, endDate }) {
			const trimmed = title.trim();
			if (!trimmed) throw new Error('work item title is required');
			const project = projectTitle.trim() || [...projects.values()][0]?.title || 'Project';
			const owner = assignee.trim() || 'Operator';
			const today = new Date(now()).toISOString().slice(0, 10);
			const start = startDate?.trim() || today;
			const end = endDate?.trim() || start;
			const item: WorkItemRecord = {
				id: createId(),
				title: trimmed,
				projectTitle: project,
				priority: 'Medium',
				status: 'Pending',
				startDate: start,
				endDate: end,
				createdBy: owner,
				assignee: owner,
				assigned: true,
				following: false,
			};
			workItems.unshift(item);
			return { ...item };
		},
		updateWorkItemStatus(id, status) {
			const allowed = new Set(['Pending', 'In progress', 'Done']);
			if (!allowed.has(status)) throw new Error(`invalid work status ${status}`);
			const item = workItems.find((candidate) => candidate.id === id);
			if (!item) throw new Error(`missing work item ${id}`);
			item.status = status;
			return { ...item };
		},
		updateWorkItem(id, patch) {
			const item = workItems.find((candidate) => candidate.id === id);
			if (!item) throw new Error(`missing work item ${id}`);
			if (patch.title !== undefined) {
				const trimmed = patch.title.trim();
				if (!trimmed) throw new Error('work item title is required');
				item.title = trimmed;
			}
			if (patch.status !== undefined) {
				const allowedStatus = new Set(['Pending', 'In progress', 'Done']);
				if (!allowedStatus.has(patch.status)) throw new Error(`invalid work status ${patch.status}`);
				item.status = patch.status;
			}
			if (patch.priority !== undefined) {
				const allowedPriority = new Set(['High', 'Medium', 'Low']);
				if (!allowedPriority.has(patch.priority)) throw new Error(`invalid work priority ${patch.priority}`);
				item.priority = patch.priority;
			}
			if (patch.startDate !== undefined) item.startDate = patch.startDate.trim() || item.startDate;
			if (patch.endDate !== undefined) item.endDate = patch.endDate.trim() || item.endDate;
			return { ...item };
		},
		getMasterPlan(frameAgreementId) {
			const projectIds = new Set(
				[...projects.values()]
					.filter((project) => project.frameAgreementId === frameAgreementId)
					.map((project) => project.id),
			);
			return planNodes.filter((node) => projectIds.has(node.projectId)).map((node) => ({ ...node }));
		},
		getProjectPlan(scopeKind, scopeId) {
			if (scopeKind === 'project' && !projects.has(scopeId)) throw new Error(`missing project ${scopeId}`);
			if (scopeKind === 'phase' && !phases.has(scopeId)) throw new Error(`missing phase ${scopeId}`);
			const matched = planNodes.filter((node) =>
				scopeKind === 'project' ? node.projectId === scopeId : node.phaseId === scopeId,
			);
			return matched.map((node) => ({ ...node }));
		},
		listLibraryRecords(scopeKind, scopeId, kind) {
			if (scopeKind === 'project' && !projects.has(scopeId)) throw new Error(`missing project ${scopeId}`);
			if (scopeKind === 'phase' && !phases.has(scopeId)) throw new Error(`missing phase ${scopeId}`);
			return library
				.filter((record) => record.type === kind)
				.filter((record) => (scopeKind === 'project' ? record.projectId === scopeId : record.phaseId === scopeId))
				.map((record) => ({ ...record }));
		},
		listWorkflows() {
			return workflows.map((workflow) => ({
				...workflow,
				inputs: workflow.inputs.map((field) => ({ ...field })),
				conditions: workflow.conditions.map((field) => ({ ...field })),
				steps: workflow.steps.map((step) => ({ ...step })),
			}));
		},
		getWorkflow(id) {
			const workflow = workflows.find((item) => item.id === id);
			if (!workflow) throw new Error(`missing workflow ${id}`);
			return {
				...workflow,
				inputs: workflow.inputs.map((field) => ({ ...field })),
				conditions: workflow.conditions.map((field) => ({ ...field })),
				steps: workflow.steps.map((step) => ({ ...step })),
			};
		},
		listCompanyCatalog(kind) {
			return company.filter((record) => record.type === kind).map((record) => ({ ...record }));
		},
	};
}
