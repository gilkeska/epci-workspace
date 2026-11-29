import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { startWorkspaceServer } from '@epci/mock';
import {
	AUTH_PREFIX,
	authUpstream,
	embedWorkspace,
	rewriteWorkspacePath,
	stripWorkspacePrefix,
	WORKSPACE_PREFIX,
	workspaceUpstream,
} from '../shared/upstream';
import { proxyHttp } from './proxy';

function listen(server: Server): Promise<void> {
	return new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => resolve());
	});
}

function close(server: Server): Promise<void> {
	return new Promise((resolve, reject) => {
		server.close((error) => (error ? reject(error) : resolve()));
	});
}

function boundPort(server: Server): number {
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('server did not bind a TCP port');
	return address.port;
}

function contentType(file: string): string {
	switch (extname(file)) {
		case '.html':
			return 'text/html; charset=utf-8';
		case '.js':
		case '.mjs':
			return 'text/javascript; charset=utf-8';
		case '.css':
			return 'text/css; charset=utf-8';
		case '.svg':
			return 'image/svg+xml';
		case '.json':
		case '.map':
			return 'application/json';
		case '.woff2':
			return 'font/woff2';
		case '.png':
			return 'image/png';
		default:
			return 'application/octet-stream';
	}
}

function resolveInside(root: string, requestPath: string): string | null {
	let decoded = requestPath;
	try {
		decoded = decodeURIComponent(requestPath);
	} catch {
		return null;
	}
	const relative = decoded.replace(/^\/+/, '');
	const full = normalize(join(root, relative));
	if (full !== root && !full.startsWith(root + sep)) return null;
	return full;
}

function sendFile(res: ServerResponse, file: string): void {
	res.writeHead(200, { 'content-type': contentType(file) });
	createReadStream(file).pipe(res);
}

function serveStatic(root: string, req: IncomingMessage, res: ServerResponse): void {
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		res.writeHead(405, { allow: 'GET, HEAD' });
		res.end();
		return;
	}
	const pathOnly = (req.url ?? '/').split('?')[0] ?? '/';
	const resolved = resolveInside(root, pathOnly);
	if (!resolved) {
		res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
		res.end('bad path');
		return;
	}
	if (existsSync(resolved) && statSync(resolved).isFile()) {
		if (req.method === 'HEAD') {
			res.writeHead(200, { 'content-type': contentType(resolved) });
			res.end();
			return;
		}
		sendFile(res, resolved);
		return;
	}
	const index = join(root, 'index.html');
	const wantsDocument = !extname(pathOnly) || (req.headers.accept ?? '').includes('text/html');
	if (wantsDocument && existsSync(index)) {
		if (req.method === 'HEAD') {
			res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
			res.end();
			return;
		}
		sendFile(res, index);
		return;
	}
	res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
	res.end('not found');
}

export async function startDesktopServer(rendererDir: string): Promise<{ url: string; close: () => Promise<void> }> {
	let embedded: Server | undefined;
	let workspaceOrigin = workspaceUpstream();
	if (embedWorkspace()) {
		embedded = await startWorkspaceServer({ port: 0 });
		workspaceOrigin = `http://127.0.0.1:${boundPort(embedded)}`;
	}
	const strip = stripWorkspacePrefix();
	const server = createServer((req, res) => {
		const pathOnly = (req.url ?? '/').split('?')[0] ?? '/';
		if (pathOnly === AUTH_PREFIX || pathOnly.startsWith(`${AUTH_PREFIX}/`)) {
			proxyHttp(req, res, authUpstream(), (path) => path);
			return;
		}
		if (pathOnly === WORKSPACE_PREFIX || pathOnly.startsWith(`${WORKSPACE_PREFIX}/`)) {
			proxyHttp(req, res, workspaceOrigin, (path) => rewriteWorkspacePath(path, strip));
			return;
		}
		serveStatic(rendererDir, req, res);
	});
	await listen(server);
	const url = `http://127.0.0.1:${boundPort(server)}`;
	return {
		url,
		close: async () => {
			await close(server);
			if (embedded) await close(embedded);
		},
	};
}
