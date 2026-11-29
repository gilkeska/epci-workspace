import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppRoute } from './routes/AppRoute';
import { LoginRoute } from './routes/LoginRoute';
import { RootRedirect } from './routes/RootRedirect';

const router = createBrowserRouter([
	{ path: '/', element: <RootRedirect /> },
	{ path: '/login', element: <LoginRoute /> },
	{ path: '/app', element: <AppRoute /> },
]);

export function App() {
	return <RouterProvider router={router} />;
}
