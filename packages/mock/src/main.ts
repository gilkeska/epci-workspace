import { startWorkspaceServer } from './server';

const flag = process.argv.indexOf('--port');
const fromFlag = flag >= 0 ? process.argv[flag + 1] : undefined;
const port = Number(fromFlag ?? process.env.WORKSPACE_PORT ?? 8787);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
	console.error('WORKSPACE_PORT or --port must be a TCP port');
	process.exit(1);
}

const server = await startWorkspaceServer({ port });
console.log(`workspace mock listening on http://127.0.0.1:${port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.on(signal, () => {
		server.close(() => process.exit(0));
	});
}
