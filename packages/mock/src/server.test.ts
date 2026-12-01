import type { Server } from 'node:http';
import { Code, ConnectError, createClient } from '@connectrpc/connect';
import { createConnectTransport } from '@connectrpc/connect-web';
import { CompanyCatalogKind, DocumentService, MessageService, NavigationService, OverviewKind, ThreadParentKind, ThreadService, WorkModule, WorkScopeKind } from '@epci/proto';
import { afterEach, describe, expect, it } from 'vitest';
import { startWorkspaceServer } from './server';

const servers: Server[] = [];

afterEach(async () => {
	await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

async function listen(): Promise<{ port: number }> {
	const server = await startWorkspaceServer({ port: 0 });
	servers.push(server);
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('missing port');
	return { port: address.port };
}

function clients(port: number, token: string | null) {
	const transport = createConnectTransport({
		baseUrl: `http://127.0.0.1:${port}`,
		interceptors: [
			(next) => async (request) => {
				if (token) request.header.set('Authorization', `Bearer ${token}`);
				return next(request);
			},
		],
	});
	return {
		threads: createClient(ThreadService, transport),
		messages: createClient(MessageService, transport),
		documents: createClient(DocumentService, transport),
		navigation: createClient(NavigationService, transport),
	};
}

describe('workspace connect server', () => {
	it('requires a bearer and serves the seeded workspace', async () => {
		const { port } = await listen();
		const anonymous = clients(port, null);
		await expect(anonymous.threads.listThreads({})).rejects.toBeInstanceOf(ConnectError);
		await expect(anonymous.threads.listThreads({})).rejects.toMatchObject({ code: Code.Unauthenticated });

		const authed = clients(port, 'dev-token');
		const listed = await authed.threads.listThreads({});
		expect(listed.threads.map((thread) => thread.title)).toEqual([
			'Isolation checklist',
			'Weld pack review',
			'TA kickoff notes',
		]);

		const globals = await authed.navigation.listGlobalScreens({});
		expect(globals.screens.map((screen) => screen.title)).toContain('My Work');

		const overview = await authed.navigation.getOverview({ kind: OverviewKind.OVERVIEW_GLOBAL, id: 'global-my-work' });
		expect(overview.title).toBe('My Work');

		const plan = await authed.navigation.getWorkModule({
			scopeKind: WorkScopeKind.WORK_SCOPE_PROJECT,
			id: 'project-refinery-ta',
			module: WorkModule.PLAN,
		});
		expect(plan.rows.map((row) => row.title)).toEqual(['Discovery', 'Planning', 'Execution']);
		const work = await authed.navigation.listWorkItems({});
		expect(work.items.some((item) => item.title === 'Issue blind list' && item.assigned)).toBe(true);
		await expect(
			authed.navigation.getWorkModule({
				scopeKind: WorkScopeKind.WORK_SCOPE_PHASE,
				id: 'phase-planning',
				module: WorkModule.DIARY,
			}),
		).rejects.toMatchObject({ code: Code.InvalidArgument });
		const master = await authed.navigation.getMasterPlan({ frameAgreementId: 'frame-refining' });
		expect(master.nodes.some((node) => node.title === 'Refinery turnaround')).toBe(true);
		expect(master.nodes.some((node) => node.title === 'Catalyst changeout')).toBe(false);
		const storage = await authed.navigation.listCompanyCatalog({
			kind: CompanyCatalogKind.COMPANY_CATALOG_STORAGE,
		});
		expect(storage.objects.some((row) => row.body.case === 'storage' && row.body.value.code === 'MP2H')).toBe(true);

		const created = await authed.threads.createThread({
			title: 'Field question',
			parentKind: ThreadParentKind.THREAD_PARENT_PHASE,
			parentId: 'phase-planning',
		});
		expect(created.parentId).toBe('phase-planning');

		const archived = await authed.threads.archiveThread({ id: 'thread-weld' });
		expect(Number(archived.archivedAtUnixMs)).toBeGreaterThan(0);
		const afterArchive = await authed.threads.listThreads({});
		expect(afterArchive.threads.map((thread) => thread.id)).not.toContain('thread-weld');

		const renamed = await authed.threads.renameThread({ id: 'thread-turnaround', title: 'Isolation review' });
		expect(renamed.title).toBe('Isolation review');
		const afterRename = await authed.threads.listThreads({});
		expect(afterRename.threads.find((thread) => thread.id === 'thread-turnaround')?.title).toBe('Isolation review');
		await expect(authed.threads.renameThread({ id: 'missing', title: 'Nope' })).rejects.toMatchObject({
			code: Code.NotFound,
		});
		await expect(authed.threads.renameThread({ id: 'thread-turnaround', title: '   ' })).rejects.toMatchObject({
			code: Code.InvalidArgument,
		});

		const sent = await authed.messages.sendMessage({ threadId: 'thread-turnaround', body: 'Check the blinds' });
		expect(sent.assistantMessage?.body).toBe('Noted: Check the blinds');

		const saved = await authed.documents.updateDocument({ id: 'doc-isolation', body: 'Updated blinds.' });
		expect(saved.body).toBe('Updated blinds.');
		await expect(authed.documents.getDocument({ id: 'missing' })).rejects.toMatchObject({ code: Code.NotFound });
	});
});
