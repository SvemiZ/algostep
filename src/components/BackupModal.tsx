import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  HardDrive,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { SyncConfig, SyncResult, UserData } from '../types';
import { generateMarkdownExport } from '../utils/stats';
import { openExternalUrl } from '../utils/storage';

const GITHUB_NEW_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=AlgoStep%20Sync';

interface BackupModalProps {
  open: boolean;
  userData: UserData;
  dataPath: string;
  syncConfig: SyncConfig;
  isSyncing: boolean;
  lastSyncError: string | null;
  onClose: () => void;
  onImportData: (nextData: UserData) => void;
  onSaveSyncConfigAndSync: (patch: Partial<SyncConfig>) => Promise<SyncResult>;
  onSaveSyncConfigOnly: (patch: Partial<SyncConfig>) => Promise<void>;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return '尚未同步';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '尚未同步';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  userData,
  dataPath,
  syncConfig,
  isSyncing,
  lastSyncError,
  onClose,
  onImportData,
  onSaveSyncConfigAndSync,
  onSaveSyncConfigOnly,
}) => {
  const [tokenInput, setTokenInput] = useState(syncConfig.token);
  const [gistIdInput, setGistIdInput] = useState(syncConfig.gistId);
  const [autoSyncInput, setAutoSyncInput] = useState(syncConfig.autoSync);
  const [showToken, setShowToken] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!open) return;
    setTokenInput(syncConfig.token);
    setGistIdInput(syncConfig.gistId);
    setAutoSyncInput(syncConfig.autoSync);
    setShowToken(false);
    setFeedback(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, syncConfig.token, syncConfig.gistId, syncConfig.autoSync, onClose]);

  if (!open) return null;

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleSaveAndSync = async () => {
    const trimmedToken = tokenInput.trim();
    if (!trimmedToken) {
      notify('err', '请先粘贴 GitHub Token（点击上方按钮可一键前往生成）');
      return;
    }
    setFeedback(null);
    const res = await onSaveSyncConfigAndSync({
      token: trimmedToken,
      gistId: gistIdInput.trim(),
      autoSync: autoSyncInput,
    });
    if (res.ok) {
      if (res.gistId) setGistIdInput(res.gistId);
      if (res.createdNewGist) {
        notify('ok', '同步成功！已自动创建私密 Gist 并上传当前进度。');
      } else {
        notify(
          'ok',
          `同步成功！云端合并 ${res.pulledCount ?? 0} 题，本地上传 ${res.pushedCount ?? 0} 题。`
        );
      }
    } else {
      notify('err', res.error ?? '同步失败，请稍后重试');
    }
  };

  const handleDisconnectSync = async () => {
    setTokenInput('');
    setGistIdInput('');
    await onSaveSyncConfigOnly({ token: '', gistId: '', lastSyncedAt: null });
    notify('ok', '已清除本机云同步配置（本地刷题数据与云端 Gist 均不受影响）');
  };

  const handleOpenDataFolder = async () => {
    if (window.algoApi) {
      await window.algoApi.openDataFolder();
    } else {
      notify('err', '仅在桌面应用模式下支持打开本地文件夹');
    }
  };

  const handleExportJson = async () => {
    if (window.algoApi) {
      const res = await window.algoApi.exportJson(userData);
      if (!res.canceled && res.filePath) {
        notify('ok', `已导出 JSON 备份：${res.filePath}`);
      }
      return;
    }
    const blob = new Blob([JSON.stringify(userData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'algostep-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('ok', '已下载 JSON 备份文件');
  };

  const handleImportJson = async () => {
    if (window.algoApi) {
      const res = await window.algoApi.importJson();
      if (res.canceled) return;
      if (res.error || !res.data) {
        notify('err', res.error ?? '导入失败');
        return;
      }
      onImportData(res.data);
      notify('ok', '备份已成功导入并恢复进度！');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as UserData;
        if (!parsed || typeof parsed !== 'object' || !parsed.progress) {
          notify('err', '文件格式不正确');
          return;
        }
        onImportData(parsed);
        notify('ok', '备份已成功导入！');
      } catch {
        notify('err', '无法解析所选 JSON 文件');
      }
    };
    input.click();
  };

  const handleExportMarkdown = async () => {
    const md = generateMarkdownExport(userData.progress);
    if (window.algoApi) {
      const res = await window.algoApi.exportMarkdown(md);
      if (!res.canceled && res.filePath) {
        notify('ok', `已导出 Markdown 笔记：${res.filePath}`);
      }
      return;
    }
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'algostep-notes.md';
    a.click();
    URL.revokeObjectURL(url);
    notify('ok', '已下载 Markdown 刷题笔记');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">云同步与本地备份</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`px-3 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span className="break-all">{feedback.text}</span>
          </div>
        )}

        {!feedback && lastSyncError && (
          <div className="px-3 py-2.5 rounded-xl border bg-rose-50 border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="break-all">上次自动同步失败：{lastSyncError}</span>
          </div>
        )}

        {/* Section 1: GitHub Private Gist Cloud Sync */}
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-indigo-600" />
                GitHub 私有 Gist 云同步（多设备智能合并）
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                两台电脑填同一个 Token 即可自动查找同一份私密 Gist，按题号自动合并进度与打卡流水，互不覆盖。
              </p>
            </div>
            <button
              type="button"
              onClick={() => void openExternalUrl(GITHUB_NEW_TOKEN_URL)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition shrink-0"
            >
              一键去 GitHub 生成 Token <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                GitHub Token（Classic，仅需勾选 <code className="px-1 py-0.5 rounded bg-white border border-slate-200 text-[11px]">gist</code>）
              </label>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="粘贴 ghp_ 开头的 Token..."
                  className="w-full pr-9 pl-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  title={showToken ? '隐藏 Token' : '显示 Token'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Gist ID（可选，留空时会自动查找已有或新建私密 Gist）
              </label>
              <input
                type="text"
                value={gistIdInput}
                onChange={(e) => setGistIdInput(e.target.value)}
                placeholder="首次同步后自动填入，换新电脑也可留空自动识别"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSyncInput}
                  onChange={(e) => setAutoSyncInput(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                打开软件 & 每次打卡后自动云同步
              </label>
              <span className="text-[11px] text-slate-500">
                上次同步：{formatSyncTime(syncConfig.lastSyncedAt)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void handleSaveAndSync()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? '正在与 GitHub 同步合并...' : '保存配置并立即同步'}
            </button>
            {syncConfig.token && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleDisconnectSync()}
                className="px-3 py-2.5 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-white border border-transparent hover:border-rose-200 transition"
              >
                清除配置
              </button>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            注：Token 仅保存在本机 <code className="font-mono">data/sync-config.json</code>，绝不会上传到 Gist 或包含在 JSON 导出备份中。
          </div>
        </section>

        {/* Section 2: Local Files & Manual Backup */}
        <section className="space-y-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <HardDrive className="w-4 h-4 text-slate-500" />
            本地数据与离线导出
          </div>

          <div className="text-[11px] font-mono text-slate-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg break-all">
            {dataPath}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleOpenDataFolder()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
            >
              <FolderOpen className="w-3.5 h-3.5" /> 打开 data 目录
            </button>
            <button
              type="button"
              onClick={() => void handleExportMarkdown()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 transition"
            >
              <FileText className="w-3.5 h-3.5" /> 导出 Markdown 笔记
            </button>
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 transition"
            >
              <Download className="w-3.5 h-3.5" /> 导出 JSON 备份
            </button>
            <button
              type="button"
              onClick={() => void handleImportJson()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 transition"
            >
              <Upload className="w-3.5 h-3.5" /> 导入 JSON 恢复
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
