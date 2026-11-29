import type { IncomingMessage, ServerResponse } from 'node:http';
import http from 'node:http';
import https from 'node:https';

const HOP_BY_HOP = new Set([
	'connection',
	'keep-alive',
	'proxy-authenticate',
	'proxy-authorization',
	'te',
	'trailers',
	'transfer-encoding',
	'upgrade',
	'host',
]);

function forwardedHeaders(headers: IncomingMessage['headers'], host: string): http.OutgoingHttpHeaders {
	const next: http.OutgoingHttpHeaders = {};
	for (const [key, value] of Object.entries(headers)) {
		if (value === undefined || HOP_BY_HOP.has(key.toLowerCase())) continue;
		next[key] = value;
	}
	next.host = host;
	return next;
}

function responseHeaders(headers: IncomingMessage['headers']): http.OutgoingHttpHeaders {
	const next: http.OutgoingHttpHeaders = {};
	for (const [key, value] of Object.entries(headers)) {
		if (value === undefined || HOP_BY_HOP.has(key.toLowerCase())) continue;
		next[key] = value;
	}
	return next;
}

export function proxyHttp(
	req: IncomingMessage,
	res: ServerResponse,
	target: string,
	rewritePath: (path: string) => string,
): void {
	const incoming = new URL(req.url ?? '/', 'http://127.0.0.1');
	const dest = new URL(target);
	const path = `${rewritePath(incoming.pathname)}${incoming.search}`;
	const lib = dest.protocol === 'https:' ? https : http;
	const proxyReq = lib.request(
		{
			protocol: dest.protocol,
			hostname: dest.hostname,
			port: dest.port === '' ? undefined : dest.port,
			path,
			method: req.method,
			headers: forwardedHeaders(req.headers, dest.host),
		},
		(proxyRes) => {
			res.writeHead(proxyRes.statusCode ?? 502, responseHeaders(proxyRes.headers));
			proxyRes.pipe(res);
		},
	);
	proxyReq.on('error', () => {
		if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
		res.end('upstream unavailable');
	});
	req.pipe(proxyReq);
}
