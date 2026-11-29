import { createWorkspaceClient } from '@epci/client';
import { AuthCoreProvider, TenantProjectSetupGate } from '@keska/auth-core/react';
import { useEffect, useMemo, useState } from 'react';
import { AuthPending } from '../auth/AuthPending';
import { portal } from '../auth/portal';
import { readSessionLabel } from '../auth/sessionLabel';
import { WorkspaceScreen } from '../workspace/WorkspaceScreen';

export function AppRoute() {
	const [syncing, setSyncing] = useState(true);

	useEffect(() => {
		void portal
			.syncAccessToken()
			.then(() => {
				setSyncing(false);
			})
			.catch(() => {
				window.location.replace('/login');
			});
	}, []);

	const client = useMemo(
		() =>
			createWorkspaceClient({
				baseUrl: `${window.location.origin}/api/v1/workspace`,
				getAccessToken: portal.getAccessToken,
			}),
		[],
	);

	if (syncing) {
		return <AuthPending fill label="Signing you in" />;
	}

	return (
		<AuthCoreProvider client={portal.authClient}>
			<TenantProjectSetupGate
				brandLabel="EPCI"
				loading={<AuthPending fill label="Opening your workspace" />}
				onSession={(tokens) => {
					portal.setAccessToken(tokens.accessToken);
				}}
			>
				<WorkspaceScreen
					client={client}
					sessionLabel={readSessionLabel(portal.getAccessToken())}
					onLogout={async () => {
						await portal.logout();
						window.location.assign('/login');
					}}
				/>
			</TenantProjectSetupGate>
		</AuthCoreProvider>
	);
}
