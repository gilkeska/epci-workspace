import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { keskaCanvasVitePlugin } from '@keska/canvas/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { PluginOption, UserConfig } from 'vite';
import { devProxy } from '../../devProxy';
import { keskaAuthCoreCompat } from './keska-auth-core-compat';

const KESKA_LIBUI_ROOT = fileURLToPath(new URL('../../../../../keska-libui', import.meta.url));
const EPCI_DESKTOP_ROOT = fileURLToPath(new URL('../..', import.meta.url));
/** Bun `file:` installs live here; Vite must read them when a deep import misses the libui alias. */
const EPCI_WORKSPACE_ROOT = fileURLToPath(new URL('../../../..', import.meta.url));
const LIBUI_PKG = `${KESKA_LIBUI_ROOT}/packages/ui`;
const LIBUI_CHAT = `${KESKA_LIBUI_ROOT}/packages/chat`;
const useLinkedLibui = existsSync(`${LIBUI_PKG}/package.json`);

function linkedLibuiDevBanner(): PluginOption {
	return {
		name: 'epci-linked-keska-libui',
		apply: 'serve',
		configureServer() {
			if (!useLinkedLibui) return;
			console.info(
				`[epci] Dev uses keska-libui source: ${KESKA_LIBUI_ROOT} (@keska/ui, @keska/chat, component-chrome)`,
			);
		},
	};
}

export const RENDERER_DEV_PORT = 8790;

const KESKA_DEV_HOST = 'epci.app.keska.dev';

export function rendererVitePlugins() {
	return [
		react(),
		tailwindcss(),
		keskaAuthCoreCompat(),
		keskaCanvasVitePlugin() as PluginOption,
		linkedLibuiDevBanner(),
	];
}

export const rendererOptimizeDeps: UserConfig['optimizeDeps'] = {
	exclude: [
		'@keska/auth-core',
		...(useLinkedLibui ? (['@keska/ui', '@keska/chat'] as const) : []),
	],
};

/** When keska-libui sits next to epci-workspace, resolve UI/chat from source (not Bun’s file: snapshot). */
export const rendererResolve: UserConfig['resolve'] = useLinkedLibui
	? {
			alias: [
				{ find: '@keska/ui/styles/tailwind', replacement: path.join(LIBUI_PKG, 'src/styles/tailwind.entry.css') },
				{
					find: '@keska/ui/styles/component-chrome',
					replacement: path.join(LIBUI_PKG, 'src/styles/component-chrome.css'),
				},
				{
					find: '@keska/ui/styles/brand-chrome',
					replacement: path.join(LIBUI_PKG, 'src/styles/brand-chrome.css'),
				},
				{ find: /^@keska\/ui\//, replacement: `${path.join(LIBUI_PKG, 'src')}/` },
				{ find: /^@keska\/ui$/, replacement: path.join(LIBUI_PKG, 'src/index.ts') },
				{ find: /^@keska\/chat$/, replacement: path.join(LIBUI_CHAT, 'src/index.ts') },
			],
			dedupe: ['react', 'react-dom'],
		}
	: undefined;

export function rendererDevServer(): UserConfig['server'] {
	return {
		port: RENDERER_DEV_PORT,
		strictPort: true,
		host: '0.0.0.0',
		allowedHosts: ['localhost', '127.0.0.1', KESKA_DEV_HOST, '.app.keska.dev'],
		...(useLinkedLibui
			? {
					fs: {
						allow: [EPCI_DESKTOP_ROOT, EPCI_WORKSPACE_ROOT, KESKA_LIBUI_ROOT],
					},
				}
			: {}),
		hmr: {
			host: KESKA_DEV_HOST,
			clientPort: 443,
			protocol: 'wss',
		},
		proxy: devProxy(),
	};
}
