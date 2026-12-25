import { app, BrowserWindow, dialog, ipcMain, net, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { SyncConfig, SyncResult, UserData } from '../src/types';
import { mergeUserData } from '../src/utils/merge';

const DEFAULT_USER_DATA: UserData = {
  version: 1,
  settings: {
    dailyGoal: 2,
    dailyReviewLimit: 3,
  },
  progress: {},
};

const DEFAULT_SYNC_CONFIG: SyncConfig = {
  token: '',
  gistId: '',
  autoSync: true,
  lastSyncedAt: null,
};

const GIST_FILENAME = 'algostep-data.json';
const GIST_DESCRIPTION = 'AlgoStep 算法步步录云同步数据（自动管理，请勿手动修改文件名）';

let mainWindow: BrowserWindow | null = null;
let resolvedDataDir: string | null = null;

function isDirWritable(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.write-test-${process.pid}`);
    fs.writeFileSync(probe, 'ok', 'utf-8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function getDataDir(): string {
  if (resolvedDataDir) return resolvedDataDir;

  const preferred = process.env.PORTABLE_EXECUTABLE_DIR
    ? path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'data')
    : path.join(
        app.isPackaged ? path.dirname(app.getPath('exe')) : path.resolve(__dirname, '..'),
        'data'
      );

  if (isDirWritable(preferred)) {
    resolvedDataDir = preferred;
  } else {
    // Graceful fallback when extracted into a read-only folder like C:\Program Files
    const fallback = path.join(app.getPath('userData'), 'data');
    fs.mkdirSync(fallback, { recursive: true });
    resolvedDataDir = fallback;
  }
  return resolvedDataDir;
}

function getDataFilePath(): string {
  return path.join(getDataDir(), 'algostep-data.json');
}

function getSyncConfigPath(): string {
  return path.join(getDataDir(), 'sync-config.json');
}

function getBackupDir(): string {
  return path.join(getDataDir(), 'backups');
}

function getLegacyDataFilePath(): string {
  return path.join(app.getPath('appData'), 'AlgoStep', 'algostep-data.json');
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function ensureValidUserData(raw: unknown): UserData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_USER_DATA);
  }
  const obj = raw as Partial<UserData>;
  const dailyGoal =
    typeof obj.settings?.dailyGoal === 'number' &&
    obj.settings.dailyGoal >= 1 &&
    obj.settings.dailyGoal <= 20
      ? Math.round(obj.settings.dailyGoal)
      : DEFAULT_USER_DATA.settings.dailyGoal;

  const dailyReviewLimit =
    typeof obj.settings?.dailyReviewLimit === 'number' &&
    obj.settings.dailyReviewLimit >= 1 &&
    obj.settings.dailyReviewLimit <= 15
      ? Math.round(obj.settings.dailyReviewLimit)
      : DEFAULT_USER_DATA.settings.dailyReviewLimit;

  const progress =
    obj.progress && typeof obj.progress === 'object' ? obj.progress : {};

  return {
    version: 1,
    settings: { dailyGoal, dailyReviewLimit },
    progress,
  };
}

function loadSyncConfigFromDisk(): SyncConfig {
  const cfgPath = getSyncConfigPath();
  try {
    if (!fs.existsSync(cfgPath)) {
      return { ...DEFAULT_SYNC_CONFIG };
    }
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as Partial<SyncConfig>;
    return {
      token: typeof parsed.token === 'string' ? parsed.token.trim() : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId.trim() : '',
      autoSync: typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

function saveSyncConfigToDisk(patch: Partial<SyncConfig>): SyncConfig {
  const current = loadSyncConfigFromDisk();
  const next: SyncConfig = {
    token: typeof patch.token === 'string' ? patch.token.trim() : current.token,
    gistId: typeof patch.gistId === 'string' ? patch.gistId.trim() : current.gistId,
    autoSync: typeof patch.autoSync === 'boolean' ? patch.autoSync : current.autoSync,
    lastSyncedAt:
      patch.lastSyncedAt !== undefined ? patch.lastSyncedAt : current.lastSyncedAt,
  };
  const cfgPath = getSyncConfigPath();
  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fs.writeFileSync(cfgPath, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

function loadUserDataFromDisk(): { data: UserData; dataPath: string } {
  const dataPath = getDataFilePath();
  try {
    if (!fs.existsSync(dataPath)) {
      fs.mkdirSync(path.dirname(dataPath), { recursive: true });
      const legacyPath = getLegacyDataFilePath();
      if (fs.existsSync(legacyPath)) {
        try {
          const legacyRaw = fs.readFileSync(legacyPath, 'utf-8');
          const migrated = ensureValidUserData(JSON.parse(legacyRaw));
          fs.writeFileSync(dataPath, JSON.stringify(migrated, null, 2), 'utf-8');
          return { data: migrated, dataPath };
        } catch {
          // fall back to default data
        }
      }
      fs.writeFileSync(dataPath, JSON.stringify(DEFAULT_USER_DATA, null, 2), 'utf-8');
      return { data: structuredClone(DEFAULT_USER_DATA), dataPath };
    }
    const content = fs.readFileSync(dataPath, 'utf-8');
    const parsed = JSON.parse(content);
    return { data: ensureValidUserData(parsed), dataPath };
  } catch (err) {
    console.error('Failed to read algostep-data.json:', err);
    return { data: structuredClone(DEFAULT_USER_DATA), dataPath };
  }
}

function writeRollingBackup(serialized: string): void {
  try {
    const backupDir = getBackupDir();
    fs.mkdirSync(backupDir, { recursive: true });
    const todayBackup = path.join(backupDir, `algostep-${getLocalDateKey()}.json`);
    if (!fs.existsSync(todayBackup)) {
      fs.writeFileSync(todayBackup, serialized, 'utf-8');
      const files = fs
        .readdirSync(backupDir)
        .filter((f) => f.startsWith('algostep-') && f.endsWith('.json'))
        .sort();
      while (files.length > 14) {
        const oldest = files.shift();
        if (oldest) {
          fs.unlinkSync(path.join(backupDir, oldest));
        }
      }
    }
  } catch (err) {
    console.warn('Rolling backup skipped:', err);
  }
}

function saveUserDataToDisk(data: UserData): { ok: boolean; error?: string } {
  const dataPath = getDataFilePath();
  const tmpPath = `${dataPath}.tmp`;
  try {
    const sanitized = ensureValidUserData(data);
    const serialized = JSON.stringify(sanitized, null, 2);
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    fs.writeFileSync(tmpPath, serialized, 'utf-8');
    fs.renameSync(tmpPath, dataPath);
    writeRollingBackup(serialized);
    return { ok: true };
  } catch (err) {
    console.error('Failed to save algostep-data.json:', err);
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

interface GistFilePayload {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GistApiObject {
  id: string;
  description?: string;
  files?: Record<string, GistFilePayload>;
}

async function githubFetch(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'AlgoStep-Desktop/1.0',
    ...(init.headers as Record<string, string> | undefined),
  };
  return net.fetch(url, { ...init, headers });
}

function explainGithubStatus(status: number, bodyText: string): string {
  if (status === 401) {
    return 'GitHub Token 无效或已过期，请检查是否复制完整。';
  }
  if (status === 403) {
    return '权限不足（403），创建 Token 时请务必勾选 gist 权限。';
  }
  if (status === 404) {
    return '找不到对应的 Gist（404），请清空 Gist ID 后重试，让软件自动查找或新建。';
  }
  return `GitHub 请求失败 (${status})：${bodyText.slice(0, 140)}`;
}

async function syncWithGithubGist(localDataInput: UserData): Promise<SyncResult> {
  const config = loadSyncConfigFromDisk();
  if (!config.token) {
    return { ok: false, error: '请先填写 GitHub Personal Access Token（勾选 gist 权限）。' };
  }

  const localData = ensureValidUserData(localDataInput);
  let gistId = config.gistId;
  let createdNewGist = false;

  try {
    // 1. Auto-discover existing AlgoStep Gist when gistId is empty
    if (!gistId) {
      const listRes = await githubFetch(
        'https://api.github.com/gists?per_page=100',
        config.token
      );
      if (!listRes.ok) {
        return {
          ok: false,
          error: explainGithubStatus(listRes.status, await listRes.text()),
        };
      }
      const gists = (await listRes.json()) as GistApiObject[];
      const found = gists.find((g) => g.files && GIST_FILENAME in g.files);
      if (found) {
        gistId = found.id;
      }
    }

    // 2. If still no Gist exists on GitHub, create a brand-new private Gist with local data
    if (!gistId) {
      const createRes = await githubFetch('https://api.github.com/gists', config.token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: GIST_DESCRIPTION,
          public: false,
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(localData, null, 2),
            },
          },
        }),
      });
      if (!createRes.ok) {
        return {
          ok: false,
          error: explainGithubStatus(createRes.status, await createRes.text()),
        };
      }
      const created = (await createRes.json()) as GistApiObject;
      gistId = created.id;
      createdNewGist = true;
      const nowIso = new Date().toISOString();
      saveSyncConfigToDisk({ gistId, lastSyncedAt: nowIso });
      saveUserDataToDisk(localData);
      return {
        ok: true,
        data: localData,
        gistId,
        lastSyncedAt: nowIso,
        pulledCount: 0,
        pushedCount: Object.keys(localData.progress).length,
        createdNewGist,
      };
    }

    // 3. Fetch remote Gist content
    const getRes = await githubFetch(
      `https://api.github.com/gists/${encodeURIComponent(gistId)}`,
      config.token
    );
    if (!getRes.ok) {
      return {
        ok: false,
        error: explainGithubStatus(getRes.status, await getRes.text()),
      };
    }
    const remoteGist = (await getRes.json()) as GistApiObject;
    const fileObj = remoteGist.files?.[GIST_FILENAME];

    let remoteData: UserData = structuredClone(DEFAULT_USER_DATA);
    if (fileObj) {
      let rawContent = fileObj.content ?? '';
      if (fileObj.truncated && fileObj.raw_url) {
        const rawRes = await githubFetch(fileObj.raw_url, config.token);
        if (rawRes.ok) {
          rawContent = await rawRes.text();
        }
      }
      if (rawContent.trim()) {
        try {
          remoteData = ensureValidUserData(JSON.parse(rawContent));
        } catch {
          return {
            ok: false,
            error: '云端 algostep-data.json 内容格式异常，已停止同步以防数据损坏。',
          };
        }
      }
    }

    // 4. Smart per-problem merge (keeps newer status/notes and unions logs)
    const { merged, summary } = mergeUserData(localData, remoteData);

    // 5. Push merged result back to GitHub Gist
    const patchRes = await githubFetch(
      `https://api.github.com/gists/${encodeURIComponent(gistId)}`,
      config.token,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: GIST_DESCRIPTION,
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(merged, null, 2),
            },
          },
        }),
      }
    );
    if (!patchRes.ok) {
      return {
        ok: false,
        error: explainGithubStatus(patchRes.status, await patchRes.text()),
      };
    }

    const nowIso = new Date().toISOString();
    saveUserDataToDisk(merged);
    saveSyncConfigToDisk({ gistId, lastSyncedAt: nowIso });

    return {
      ok: true,
      data: merged,
      gistId,
      lastSyncedAt: nowIso,
      pulledCount: summary.pulledCount,
      pushedCount: summary.pushedCount,
      createdNewGist: false,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `无法连接 GitHub（请检查网络或代理设置）：${msg}`,
    };
  }
}

function createWindow(): void {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'AlgoStep · 算法步步录',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL) => {
      console.error('did-fail-load:', errorCode, errorDescription, validatedURL);
      dialog.showErrorBox(
        'AlgoStep 页面加载失败',
        `无法加载应用界面 (${errorCode}: ${errorDescription})。\n请确认已将压缩包完整解压后再运行 AlgoStep.exe。`
      );
    }
  );

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('render-process-gone:', details);
    if (details.reason !== 'clean-exit') {
      dialog.showErrorBox(
        'AlgoStep 渲染进程异常退出',
        `原因：${details.reason}（退出码：${details.exitCode}）。\n请尝试重新打开，或检查杀毒软件是否拦截了 AlgoStep.exe。`
      );
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('algo:load-data', () => {
    return loadUserDataFromDisk();
  });

  ipcMain.handle('algo:save-data', (_event, data: UserData) => {
    return saveUserDataToDisk(data);
  });

  ipcMain.handle('algo:load-sync-config', () => {
    return loadSyncConfigFromDisk();
  });

  ipcMain.handle('algo:save-sync-config', (_event, patch: Partial<SyncConfig>) => {
    return saveSyncConfigToDisk(patch);
  });

  ipcMain.handle('algo:sync-now', async (_event, localData: UserData) => {
    return syncWithGithubGist(localData);
  });

  ipcMain.handle('algo:open-external', async (_event, url: string) => {
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
      await shell.openExternal(url);
    }
  });

  ipcMain.handle('algo:open-data-folder', async () => {
    const dataPath = getDataFilePath();
    if (fs.existsSync(dataPath)) {
      shell.showItemInFolder(dataPath);
    } else {
      const dir = getDataDir();
      fs.mkdirSync(dir, { recursive: true });
      await shell.openPath(dir);
    }
  });

  ipcMain.handle('algo:export-json', async (_event, data: UserData) => {
    const result = await dialog.showSaveDialog({
      title: '导出 AlgoStep 备份文件',
      defaultPath: `algostep-backup-${getLocalDateKey()}.json`,
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    const sanitized = ensureValidUserData(data);
    fs.writeFileSync(result.filePath, JSON.stringify(sanitized, null, 2), 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('algo:import-json', async () => {
    const result = await dialog.showOpenDialog({
      title: '导入 AlgoStep 备份文件',
      properties: ['openFile'],
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    try {
      const content = fs.readFileSync(result.filePaths[0], 'utf-8');
      const parsed = JSON.parse(content);
      if (!parsed || typeof parsed !== 'object' || !('progress' in parsed)) {
        return { canceled: false, error: '文件格式不正确，缺少 progress 字段。' };
      }
      const sanitized = ensureValidUserData(parsed);
      saveUserDataToDisk(sanitized);
      return { canceled: false, data: sanitized };
    } catch (err) {
      return {
        canceled: false,
        error: err instanceof Error ? err.message : '无法解析所选 JSON 文件',
      };
    }
  });

  ipcMain.handle('algo:export-markdown', async (_event, content: string) => {
    const result = await dialog.showSaveDialog({
      title: '导出 Markdown 刷题笔记',
      defaultPath: `algostep-notes-${getLocalDateKey()}.md`,
      filters: [{ name: 'Markdown 文件', extensions: ['md'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    fs.writeFileSync(result.filePath, content, 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });
}

app.setName('AlgoStep');

// Windows compatibility hardening: prevent white-screen GPU freezes and AppContainer
// sandbox hangs when running an unpacked green build across different Windows PCs.
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('disable-gpu-compositing');

// Keep Electron cache isolated inside portable data/ when writable to avoid cross-user
// permission locks in %APPDATA% (e.g. switching between normal user and Administrator).
try {
  const portableCacheDir = path.join(getDataDir(), 'electron-cache');
  if (isDirWritable(portableCacheDir)) {
    app.setPath('userData', portableCacheDir);
  }
} catch {
  // Keep default userData path
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    registerIpcHandlers();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
