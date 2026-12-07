import { defineConfig } from 'vitest/config';
import { rendererTestResolve } from './build/vite/renderer-dev';

export default defineConfig({
	esbuild: {
		jsx: 'automatic',
	},
	test: {
		projects: [
			{
				test: {
					name: 'node',
					environment: 'node',
					include: ['src/shared/**/*.test.ts', 'src/main/**/*.test.ts', 'build/vite/keska-auth-core-compat.test.ts'],
				},
			},
			{
				esbuild: {
					jsx: 'automatic',
				},
				resolve: rendererTestResolve,
				test: {
					name: 'renderer',
					environment: 'happy-dom',
					include: ['src/renderer/**/*.test.ts', 'src/renderer/**/*.test.tsx'],
					setupFiles: ['src/renderer/src/test/setup.ts'],
					server: {
						deps: {
							inline: [/keska\+canvas/, /@keska\/canvas/, /klibtemplates/, /klibdata/, /klibrecords/],
						},
					},
				},
			},
		],
	},
});
