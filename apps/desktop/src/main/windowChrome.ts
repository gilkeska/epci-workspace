import type { BrowserWindowConstructorOptions } from 'electron';

export function windowChromeOptions(): BrowserWindowConstructorOptions {
	if (process.platform === 'darwin') {
		return {
			titleBarStyle: 'hiddenInset',
			trafficLightPosition: { x: 16, y: 14 },
		};
	}

	return {};
}
