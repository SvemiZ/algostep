import React from 'react';
import {
  BookOpen,
  CalendarCheck2,
  Cloud,
  CloudOff,
  Flame,
  GraduationCap,
  HardDrive,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import type { ActiveTab, SyncConfig } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenBackup: () => void;
  onQuickSync: () => void;
  syncConfig: SyncConfig;
  isSyncing: boolean;
  lastSyncError: string | null;
  dueReviewCount: number;
  carlPracticed: number;
  carlTotal: number;
  hotPracticed: number;
  hotTotal: number;
  codeTopPracticed: number;
  codeTopTotal: number;
  todayCount: number;
  dailyGoal: number;
}

function formatShortTime(iso: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenBackup,
  onQuickSync,
  syncConfig,
  isSyncing,
  lastSyncError,
  dueReviewCount,
  carlPracticed,
  carlTotal,
  hotPracticed,
  hotTotal,
  codeTopPracticed,
  codeTopTotal,
  todayCount,
  dailyGoal,
}) => {
  const navItems: Array<{
    id: ActiveTab;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeStyle?: string;
  }> = [
    {
      id: 'today',
      label: '今日工作台',
      subtitle: '复习与新题推进',
      icon: <CalendarCheck2 className="w-4 h-4" />,
      badge: dueReviewCount > 0 ? dueReviewCount : undefined,
      badgeStyle: 'bg-rose-500 text-white',
    },
    {
      id: 'carl',
      label: '代码随想录',
      subtitle: '阶段一 · 顺序打基础',
      icon: <BookOpen className="w-4 h-4" />,
      badge: `${carlPracticed}/${carlTotal}`,
      badgeStyle: 'bg-slate-100 text-slate-600',
    },
    {
      id: 'hot100',
      label: 'Hot 100',
      subtitle: '阶段二 · 经典高频题',
      icon: <Flame className="w-4 h-4" />,
      badge: `${hotPracticed}/${hotTotal}`,
      badgeStyle: 'bg-slate-100 text-slate-600',
    },
    {
      id: 'codetop',
      label: 'CodeTop 100',
      subtitle: '阶段三 · 大厂面试高频',
      icon: <Trophy className="w-4 h-4" />,
      badge: `${codeTopPracticed}/${codeTopTotal}`,
      badgeStyle: 'bg-slate-100 text-slate-600',
    },
  ];

  const goalPct = Math.min(100, Math.round((todayCount / Math.max(1, dailyGoal)) * 100));
  const isConfigured = Boolean(syncConfig.token);
  const shortTime = formatShortTime(syncConfig.lastSyncedAt);

  return (
    <aside className="w-60 shrink-0 bg-white border-r border-slate-200/80 flex flex-col justify-between select-none">
      <div>
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 tracking-tight leading-tight">
                AlgoStep
              </div>
              <div className="text-[11px] text-slate-500">算法步步录 · C++</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? 'text-indigo-600' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm leading-tight truncate">{item.label}</div>
                    <div
                      className={`text-[11px] truncate mt-0.5 ${
                        isActive ? 'text-indigo-500/80' : 'text-slate-400'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                      isActive && item.id !== 'today'
                        ? 'bg-indigo-100 text-indigo-700'
                        : item.badgeStyle
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom daily progress + cloud sync + backup */}
      <div className="p-3 space-y-2">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">今日进度</span>
            <span className="font-semibold text-indigo-600">
              {todayCount} / {dailyGoal} 题
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                goalPct >= 100 ? 'bg-emerald-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        {/* Quick Cloud Sync Bar */}
        {isConfigured ? (
          <button
            type="button"
            disabled={isSyncing}
            onClick={lastSyncError ? onOpenBackup : onQuickSync}
            title={lastSyncError ?? '点击立即与 GitHub Gist 同步'}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium border transition ${
              lastSyncError
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                : 'bg-indigo-50/70 border-indigo-100 text-indigo-700 hover:bg-indigo-100/70'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : lastSyncError ? (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Cloud className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {isSyncing
                  ? '云同步中...'
                  : lastSyncError
                    ? '同步失败 · 点击排查'
                    : shortTime
                      ? `已同步 ${shortTime}`
                      : '立即云同步'}
              </span>
            </span>
            {!isSyncing && !lastSyncError && (
              <RefreshCw className="w-3 h-3 opacity-60 shrink-0" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenBackup}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-indigo-50/70 hover:bg-indigo-100/70 text-indigo-700 border border-indigo-100 transition"
          >
            <Cloud className="w-3.5 h-3.5" /> 配置 GitHub 云同步
          </button>
        )}

        <button
          type="button"
          onClick={onOpenBackup}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
        >
          <HardDrive className="w-3.5 h-3.5" /> 云同步与本地备份
        </button>
      </div>
    </aside>
  );
};
