import { createPortalAuth } from '@keska/auth-core';
import { resolveKeskaAuthBaseUrl } from './resolveKeskaAuthBaseUrl';

export const portal = createPortalAuth({
	baseUrl: resolveKeskaAuthBaseUrl(import.meta.env.VITE_KESKA_AUTH_URL),
});