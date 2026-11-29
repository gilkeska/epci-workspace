import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('epci', {
	isDesktop: true as const,
	version: () => ipcRenderer.invoke('app:version') as Promise<string>,
	openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url) as Promise<void>,
});
