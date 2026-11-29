import { seedWorkModules, type WorkModuleName, type WorkModuleRecord, type WorkScopeName } from './workModuleSeed';

export type { WorkModuleName, WorkModuleRecord, WorkScopeName };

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
	createThread: (
		title: string,
		parent: { kind: Exclude<ThreadParentKind, 'unspecified'>; id: string },
	) => ThreadRecord;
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
};

const seededNow = 1_763_000_000_000;

export function seedWorkspace(): WorkspaceSeed {
	return {
		globalScreens: [
			{
				id: 'global-my-work',
				title: 'My Work',
				body: 'Your assigned tasks, reviews, and open items across every active project.',
			},
			{
				id: 'global-master-plan',
				title: 'Master Plan',
				body: 'Portfolio timeline, milestone gates, and cross-project dependencies.',
			},
			{
				id: 'global-company-standards',
				title: 'Company Standards',
				body: 'Engineering standards, safety requirements, and template libraries.',
			},
		],
		projects: [
			{
				id: 'project-refinery-ta',
				title: 'Refinery turnaround',
				body: 'Turnaround window for the crude unit and shared offsites.\nScope covers blinds, welds, and inspection hold points.',
			},
			{
				id: 'project-catalyst',
				title: 'Catalyst changeout',
				body: 'Catalyst regeneration tie-in and reactor loop mechanical work.',
			},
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
				documentIds: ['doc-isolation'],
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
				.filter(
					(thread) =>
						isActive(thread) && thread.parentKind === parentKind && thread.parentId === parentId,
				)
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
				body: `Noted: ${trimmed}`,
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
			if (!record) throw new Error(`missing module ${module}`);
			return {
				...record,
				metrics: record.metrics.map((metric) => ({ ...metric })),
				rows: record.rows.map((row) => ({ ...row })),
			};
		},
		listWorkItems() {
			return workItems.map((item) => ({ ...item }));
		},
	};
}
