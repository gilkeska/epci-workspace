import { expect, type Page, test } from '@playwright/test';

const BOOT = '#epci-boot';

function watch(page: Page) {
	const pageErrors: string[] = [];
	const failedAssets: string[] = [];
	page.on('pageerror', (error) => {
		pageErrors.push(error.message);
	});
	page.on('response', (response) => {
		if (response.status() < 400) return;
		const url = new URL(response.url());
		const ownHost =
			url.hostname === 'epci.app.keska.dev' || url.hostname === '127.0.0.1' || url.hostname === 'localhost';
		if (!ownHost) return;
		failedAssets.push(`${response.status()} ${url.pathname}`);
	});
	return {
		assertQuiet() {
			expect(pageErrors, `page errors:\n${pageErrors.join('\n')}`).toEqual([]);
			expect(failedAssets, `failed app responses:\n${failedAssets.join('\n')}`).toEqual([]);
		},
	};
}

async function expectSignIn(page: Page) {
	await expect(page.locator(BOOT)).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
	await expect(page.getByText('The plant, the documents, and the agent beside you.')).toBeVisible();
}

/** Leave the session call pending so a missing deadline keeps the boot mark up. */
async function stallSessionCheck(page: Page) {
	await page.route(/https:\/\/auth2\.keska\.dev\//, () => new Promise(() => {}));
}

test('opening the app leaves the boot screen for sign-in', async ({ page }) => {
	const guard = watch(page);
	await page.goto('/');
	await expectSignIn(page);
	guard.assertQuiet();
});

test('sign-in is on screen while the session check never returns', async ({ page }) => {
	await stallSessionCheck(page);
	const guard = watch(page);
	await page.goto('/login');
	await expectSignIn(page);
	guard.assertQuiet();
});

test('a hung session check on launch still reaches sign-in', async ({ page }) => {
	await stallSessionCheck(page);
	const guard = watch(page);
	await page.goto('/');
	await expect(page.locator(BOOT)).toHaveCount(0, { timeout: 5_000 });
	await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible({ timeout: 5_000 });
	guard.assertQuiet();
});
