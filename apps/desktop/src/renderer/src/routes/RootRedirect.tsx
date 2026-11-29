import { Navigate, useLocation } from 'react-router';
import { landingRoute } from '../auth/landingRoute';

export function RootRedirect() {
	const location = useLocation();
	const next = landingRoute(location.search);
	return <Navigate to={{ pathname: next.pathname, search: next.search }} replace />;
}
