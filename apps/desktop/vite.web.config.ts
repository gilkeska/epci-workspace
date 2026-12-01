import { defineConfig } from 'vite';
import {
	rendererDevServer,
	rendererOptimizeDeps,
	rendererResolve,
	rendererVitePlugins,
} from './build/vite/renderer-dev';

export default defineConfig({
	root: 'src/renderer',
	plugins: rendererVitePlugins(),
	optimizeDeps: rendererOptimizeDeps,
	resolve: rendererResolve,
	server: rendererDevServer(),
});
