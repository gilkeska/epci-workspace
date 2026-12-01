import { keskaCanvasVitePlugin } from '@keska/canvas/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { PluginOption, UserConfig } from 'vite';
import { devProxy } from '../../devProxy';
import { keskaAuthCoreCompat } from './keska-auth-core-compat';

export const RENDERER_DEV_PORT = 8790;

const KESKA_DEV_HOST = 'epci.app.keska.dev';

export function rendererVitePlugins() {
	return [react(), tailwindcss(), keskaAuthCoreCompat(), keskaCanvasVitePlugin() as PluginOption];
}

export const rendererOptimizeDeps: UserConfig['optimizeDeps'] = {
	exclude: ['@keska/auth-core'],
};

export function rendererDevServer(): UserConfig['server'] {
	return {
		port: RENDERER_DEV_PORT,
		strictPort: true,
		host: '0.0.0.0',
		allowedHosts: ['localhost', '127.0.0.1', KESKA_DEV_HOST, '.app.keska.dev'],
		hmr: {
			host: KESKA_DEV_HOST,
			clientPort: 443,
			protocol: 'wss',
		},
		proxy: devProxy(),
	};
}
