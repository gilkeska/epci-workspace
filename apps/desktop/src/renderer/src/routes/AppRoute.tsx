import { createWorkspaceClient } from '@epci/client';
import { AuthCoreProvider, TenantProjectSetupGate } from '@keska/auth-core/react';
import { useEffect, useMemo, useState } from 'react';
import { BOOT_LIMIT_MS } from '../auth/bootSplash';
import { portal } from '../auth/portal';
import { readSessionLabel } from '../auth/sessionLabel';
import { WorkspaceScreen } from '../workspace/WorkspaceScreen';

function OpeningWorkspace() {
	const [slow, setSlow] = useState(false);
	useEffect(() => {
		const timer = window.setTimeout(() => setSlow(true), BOOT_LIMIT_MS);
		return () => window.clearTimeout(timer);
	}, []);
	return (
		<div className="epci-arrival" role="status" aria-label="Opening your workspace">
			<div className="epci-lockup">
				<p className="epci-lockup__name">{slow ? 'Still opening the workspace' : 'Opening your workspace'}</p>
				{slow ? (
					<a
						className="epci-boot-escape"
						href="/login"
						onClick={() => sessionStorage.setItem('epci-stay-on-login', '1')}
					>
						Sign in
					</a>
				) : null}
			</div>
		</div>
	);
}

export function AppRoute() {
	const [syncing, setSyncing] = useState(true);

	useEffect(() => {
		let cancelled = false;
		const timer = window.setTimeout(() => {
			if (!cancelled) window.location.replace('/login');
		}, BOOT_LIMIT_MS);
		void portal
			.syncAccessToken()
			.then(() => {
				if (!cancelled) setSyncing(false);
			})
			.catch(() => {
				if (!cancelled) window.location.replace('/login');
			})
			.finally(() => {
				window.clearTimeout(timer);
			});
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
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
		return <div className="epci-arrival" role="status" aria-label="Signing you in" />;
	}

	return (
		<AuthCoreProvider client={portal.authClient}>
			<TenantProjectSetupGate
				brandLabel="Ormen"
				loading={<OpeningWorkspace />}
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
