import { join } from 'node:path';
import { app, BrowserWindow, ipcMain, session, shell } from 'electron';
import { loadUrlWithRetry } from './loadUrlWithRetry';
import { startDesktopServer } from './loopback';
import { isAllowedAppNavigation } from './navigation';
import { windowChromeOptions } from './windowChrome';

const rendererDevUrl = process.env.ELECTRON_RENDERER_URL;

function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'http:';
	} catch {
		return false;
	}
}

/** Trust the platform dev CA for *.keska.dev. Leave every other host to Chromium. */
function trustPlatformDevCertificates(): void {
	const loadUrl = process.env.EPCI_RENDERER_URL ?? rendererDevUrl ?? '';
	if (!loadUrl.startsWith('https://') || !loadUrl.includes('keska.dev')) {
		return;
	}
	session.defaultSession.setCertificateVerifyProc((request, callback) => {
		if (request.hostname.endsWith('keska.dev')) {
			callback(0);
			return;
		}
		callback(-3);
	});
}

function registerIpc(): void {
	ipcMain.handle('app:version', () => app.getVersion());
	ipcMain.handle('app:open-external', async (_event, url: unknown) => {
		if (typeof url !== 'string' || !isHttpUrl(url)) return;
		await shell.openExternal(url);
	});
}

function attachNavigationGuards(window: BrowserWindow, appOrigin: string): void {
	window.webContents.setWindowOpenHandler(({ url }) => {
		if (isAllowedAppNavigation(url, appOrigin)) {
			return { action: 'allow' };
		}
		if (isHttpUrl(url)) void shell.openExternal(url);
		return { action: 'deny' };
	});
	window.webContents.on('will-navigate', (event, url) => {
		if (!isAllowedAppNavigation(url, appOrigin)) {
			event.preventDefault();
			if (isHttpUrl(url)) void shell.openExternal(url);
		}
	});
}

async function createWindow(): Promise<void> {
	let appUrl = process.env.EPCI_RENDERER_URL ?? rendererDevUrl;
	let closeServer: (() => Promise<void>) | undefined;
	if (!appUrl) {
		const server = await startDesktopServer(join(__dirname, '../renderer'));
		appUrl = server.url;
		closeServer = server.close;
		app.on('before-quit', () => {
			void closeServer?.();
		});
	}

	const window = new BrowserWindow({
		width: 1440,
		height: 900,
		minWidth: 960,
		minHeight: 640,
		show: false,
		title: 'Ormen',
		...windowChromeOptions(),
		webPreferences: {
			preload: join(__dirname, '../preload/index.js'),
			contextIsolation: true,
			sandbox: true,
			nodeIntegration: false,
		},
	});
	attachNavigationGuards(window, new URL(appUrl).origin);
	window.once('ready-to-show', () => window.show());
	try {
		await loadUrlWithRetry((url) => window.loadURL(url), appUrl, { attempts: 40, delayMs: 500 });
	} catch (error) {
		console.error(`Could not open ${appUrl}. Start platform nginx, then run this again.`, error);
		if (!window.isDestroyed()) window.show();
	}
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
	console.error('Ormen is already open. Quit that window before starting another one.');
	app.quit();
} else {
	app.on('second-instance', () => {
		const window = BrowserWindow.getAllWindows()[0];
		if (!window) return;
		if (window.isMinimized()) window.restore();
		window.focus();
	});
	app.whenReady().then(async () => {
		trustPlatformDevCertificates();
		registerIpc();
		await createWindow();
		app.on('activate', () => {
			if (BrowserWindow.getAllWindows().length === 0) void createWindow();
		});
	});
	app.on('window-all-closed', () => {
		if (process.platform !== 'darwin') app.quit();
	});
}
