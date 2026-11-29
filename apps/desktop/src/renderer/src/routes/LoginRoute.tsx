import { AuthCoreProvider, BrowserAuthGate } from '@keska/auth-core/react';
import { AuthPending } from '../auth/AuthPending';
import { portal } from '../auth/portal';

const tenantSlug = import.meta.env.VITE_KESKA_AUTH_TENANT_SLUG?.trim() || 'keska';

/** Portal login. Tenant is explicit because this host is not `keska.app.keska.dev`. */
export function LoginRoute() {
	return (
		<AuthCoreProvider client={portal.authClient}>
			<BrowserAuthGate
				tenantSlug={tenantSlug}
				loading={<AuthPending label="Signing you in" />}
				signIn={{
					useWindowHost: false,
					title: 'Sign in to EPCI',
					description: 'Operational work for the plant, with the agent beside the documents.',
				}}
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
