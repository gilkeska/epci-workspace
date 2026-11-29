/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_KESKA_AUTH_URL?: string;
	readonly VITE_KESKA_AUTH_TENANT_SLUG?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}

interface EpciDesktop {
	isDesktop: true;
	version: () => Promise<string>;
	openExternal: (url: string) => Promise<void>;
}

interface Window {
	epci?: EpciDesktop;
}
