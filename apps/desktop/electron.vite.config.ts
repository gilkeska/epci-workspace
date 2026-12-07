import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import {
	rendererDevServer,
	rendererOptimizeDeps,
	rendererResolve,
	rendererVitePlugins,
} from './build/vite/renderer-dev';

const bundleIntoMain = [
	'@epci/mock',
	'@epci/proto',
	'@connectrpc/connect',
	'@connectrpc/connect-node',
	'@bufbuild/protobuf',
];

export default defineConfig({
	main: {
		plugins: [externalizeDepsPlugin({ exclude: bundleIntoMain })],
	},
	preload: {
		plugins: [externalizeDepsPlugin()],
		build: {
			rollupOptions: {
				output: {
					format: 'cjs',
					entryFileNames: 'index.js',
				},
			},
		},
	},
	renderer: {
		plugins: rendererVitePlugins(),
		optimizeDeps: rendererOptimizeDeps,
		resolve: rendererResolve,
		server: rendererDevServer(),
	},
});
