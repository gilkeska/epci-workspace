import { applyStoredColorScheme } from '@keska/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { forwardOAuthRecoveryToLoginIfNeeded } from './auth/oauthRecovery';
import './app.css';

applyStoredColorScheme();

if (window.epci?.isDesktop) {
	document.documentElement.classList.add('epci-desktop');
}

const root = document.getElementById('root');
if (!root) throw new Error('missing root');
if (forwardOAuthRecoveryToLoginIfNeeded()) {
	// Full navigation to /login; skip mounting until the next load.
} else {
	createRoot(root).render(
		<StrictMode>
			<App />
		</StrictMode>,
	);
}
