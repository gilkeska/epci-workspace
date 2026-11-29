import { defineConfig } from 'vitest/config';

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
				test: {
					name: 'renderer',
					environment: 'happy-dom',
					include: ['src/renderer/**/*.test.ts', 'src/renderer/**/*.test.tsx'],
					setupFiles: ['src/renderer/src/test/setup.ts'],
				},
			},
		],
	},
});
