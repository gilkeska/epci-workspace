import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const desktopRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(desktopRoot, '../..');
const origin = process.env.EPCI_E2E_URL ?? 'https://epci.app.keska.dev';

export default defineConfig({
	testDir: './e2e',
	timeout: 20_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: origin,
		ignoreHTTPSErrors: true,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure',
		...devices['Desktop Chrome'],
		channel: 'chrome',
	},
	webServer: {
		command: 'bash scripts/dev.sh web',
		cwd: repoRoot,
		url: 'http://127.0.0.1:8790/',
		reuseExistingServer: true,
		timeout: 120_000,
	},
});
