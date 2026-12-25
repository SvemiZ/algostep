import type { SyncConfig, SyncResult, UserData } from '../types';

const STORAGE_KEY = 'algostep-user-data-v1';
const SYNC_STORAGE_KEY = 'algostep-sync-config-v1';

export const DEFAULT_DATA: UserData = {
  version: 1,
  settings: {
    dailyGoal: 2,
    dailyReviewLimit: 3,
  },
  progress: {},
};

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  token: '',
  gistId: '',
  autoSync: true,
  lastSyncedAt: null,
};

export async function loadAppData(): Promise<{ data: UserData; dataPath: string }> {
  if (window.algoApi) {
    return window.algoApi.loadData();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserData>;
      return {
        data: {
          version: 1,
          settings: {
            dailyGoal: parsed.settings?.dailyGoal ?? 2,
            dailyReviewLimit: parsed.settings?.dailyReviewLimit ?? 3,
          },
          progress: parsed.progress ?? {},
        },
        dataPath: '浏览器本地存储 (localStorage)',
      };
    }
  } catch {
    // ignore
  }
  return { data: structuredClone(DEFAULT_DATA), dataPath: '浏览器本地存储 (localStorage)' };
}

export async function saveAppData(data: UserData): Promise<{ ok: boolean; error?: string }> {
  if (window.algoApi) {
    return window.algoApi.saveData(data);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function loadSyncConfig(): Promise<SyncConfig> {
  if (window.algoApi) {
    return window.algoApi.loadSyncConfig();
  }
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SYNC_CONFIG, ...(JSON.parse(raw) as Partial<SyncConfig>) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SYNC_CONFIG };
}

export async function saveSyncConfig(patch: Partial<SyncConfig>): Promise<SyncConfig> {
  if (window.algoApi) {
    return window.algoApi.saveSyncConfig(patch);
  }
  const current = await loadSyncConfig();
  const next = { ...current, ...patch };
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export async function triggerCloudSync(localData: UserData): Promise<SyncResult> {
  if (window.algoApi) {
    return window.algoApi.syncNow(localData);
  }
  return { ok: false, error: '云同步需要在桌面应用（Electron）中运行。' };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (window.algoApi) {
    await window.algoApi.openExternal(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
