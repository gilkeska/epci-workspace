/** Dev nginx often answers before Vite is listening. Keep trying instead of failing the window open. */
export async function loadUrlWithRetry(
	load: (url: string) => Promise<void>,
	url: string,
	options: { attempts: number; delayMs: number; sleep?: (ms: number) => Promise<void> },
): Promise<void> {
	const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
	let lastError: unknown;
	for (let attempt = 0; attempt < options.attempts; attempt += 1) {
		try {
			await load(url);
			return;
		} catch (error) {
			lastError = error;
			if (attempt < options.attempts - 1) {
				await sleep(options.delayMs);
			}
		}
	}
	throw lastError;
}
