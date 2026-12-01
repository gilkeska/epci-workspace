import type { WorkspaceClient } from '@epci/client';
import { vi } from 'vitest';

/** A client stub. Pass only the methods a test actually calls. */
export function workspaceClient(overrides: Partial<WorkspaceClient> = {}): WorkspaceClient {
	const method = () => vi.fn();
	return {
		listThreads: method(),
		getThread: method(),
		createThread: method(),
		archiveThread: method(),
		renameThread: method(),
		listMessages: method(),
		sendMessage: method(),
		listDocuments: method(),
		getDocument: method(),
		updateDocument: method(),
		listGlobalScreens: method(),
		listProjects: method(),
		listPhases: method(),
		getOverview: method(),
		getWorkModule: method(),
		listWorkItems: method(),
		updateWorkItemStatus: method(),
		getMasterPlan: method(),
		getProjectPlan: method(),
		listLibraryRecords: method(),
		listWorkflows: method(),
		getWorkflow: method(),
		listCompanyCatalog: method(),
		...overrides,
	};
}
