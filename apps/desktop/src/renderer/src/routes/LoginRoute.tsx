import { AuthCoreProvider, BrowserAuthGate } from '@keska/auth-core/react';
import { useEffect } from 'react';
import { AuthPending } from '../auth/AuthPending';
import { BOOT_LIMIT_MS } from '../auth/bootSplash';
import { portal } from '../auth/portal';
import { OrmenMark } from '../brand/OrmenMark';

const tenantSlug = import.meta.env.VITE_KESKA_AUTH_TENANT_SLUG?.trim() || 'keska';

const brand = {
	brandLabel: 'Ormen',
	logo: <OrmenMark className="h-11 w-auto" />,
};

/** Portal login. Tenant is explicit because this host is not `keska.app.keska.dev`. */
export function LoginRoute() {
	useEffect(() => {
		if (sessionStorage.getItem('epci-stay-on-login') === '1') {
			sessionStorage.removeItem('epci-stay-on-login');
			return;
		}
		let abandoned = false;
		const timer = window.setTimeout(() => {
			abandoned = true;
		}, BOOT_LIMIT_MS);
		void portal
			.syncAccessToken()
			.then(() => {
				if (abandoned || !portal.getAccessToken()) return;
				window.location.assign('/app');
			})
			.catch(() => {
				// No cookie, or auth is unreachable. The form stays on screen.
			});
		return () => {
			abandoned = true;
			window.clearTimeout(timer);
		};
	}, []);

	return (
		<AuthCoreProvider client={portal.authClient}>
			<BrowserAuthGate
				tenantSlug={tenantSlug}
				restoreSessionOnMount={false}
				loading={<AuthPending label="Signing you in" />}
				signIn={{
					...brand,
					useWindowHost: false,
					title: 'Sign in',
					description: 'The plant, the documents, and the agent beside you.',
				}}
				organizationSelect={brand}
				createWorkspace={brand}
				onSession={(tokens) => {
					portal.setAccessToken(tokens.accessToken);
					window.location.assign('/app');
				}}
			>
				{() => null}
			</BrowserAuthGate>
		</AuthCoreProvider>
	);
}
