import { defineConfig } from 'vite';
import { rendererDevServer, rendererOptimizeDeps, rendererVitePlugins } from './build/vite/renderer-dev';

export default defineConfig({
	root: 'src/renderer',
	plugins: rendererVitePlugins(),
	optimizeDeps: rendererOptimizeDeps,
	server: rendererDevServer(),
});
