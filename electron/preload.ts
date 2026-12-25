import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAlgoApi, SyncConfig, UserData } from '../src/types';

const api: ElectronAlgoApi = {
  loadData: () => ipcRenderer.invoke('algo:load-data'),
  saveData: (data: UserData) => ipcRenderer.invoke('algo:save-data', data),
  openExternal: (url: string) => ipcRenderer.invoke('algo:open-external', url),
  openDataFolder: () => ipcRenderer.invoke('algo:open-data-folder'),
  exportJson: (data: UserData) => ipcRenderer.invoke('algo:export-json', data),
  importJson: () => ipcRenderer.invoke('algo:import-json'),
  exportMarkdown: (content: string) => ipcRenderer.invoke('algo:export-markdown', content),
  loadSyncConfig: () => ipcRenderer.invoke('algo:load-sync-config'),
  saveSyncConfig: (config: Partial<SyncConfig>) =>
    ipcRenderer.invoke('algo:save-sync-config', config),
  syncNow: (localData: UserData) => ipcRenderer.invoke('algo:sync-now', localData),
};

contextBridge.exposeInMainWorld('algoApi', api);
