import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackupModal } from './components/BackupModal';
import { ProblemDrawer } from './components/ProblemDrawer';
import { RoadmapView } from './components/RoadmapView';
import { Sidebar } from './components/Sidebar';
import { TodayDashboard } from './components/TodayDashboard';
import { CARL_PROBLEM_IDS } from './data/carlRoadmap';
import { CODETOP100_PROBLEM_IDS } from './data/codetop100';
import { HOT100_PROBLEM_IDS } from './data/hot100';
import type {
  ActiveTab,
  AppSettings,
  ProblemProgress,
  SyncConfig,
  SyncResult,
  UserData,
} from './types';
import { formatDateKey, getDueReviews, postponeReviewDate } from './utils/srs';
import { getRoadmapStats, getTodayPracticeCount } from './utils/stats';
import {
  DEFAULT_DATA,
  DEFAULT_SYNC_CONFIG,
  loadAppData,
  loadSyncConfig,
  saveAppData,
  saveSyncConfig,
  triggerCloudSync,
} from './utils/storage';

export const App: React.FC = () => {
  const [userData, setUserData] = useState<UserData>(DEFAULT_DATA);
  const [dataPath, setDataPath] = useState<string>('加载中...');
  const [isLoaded, setIsLoaded] = useState(false);

  const [syncConfig, setSyncConfig] = useState<SyncConfig>(DEFAULT_SYNC_CONFIG);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedProblemId, setSelectedProblemId] = useState<number | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);

  const latestDataRef = useRef<UserData>(DEFAULT_DATA);
  const syncConfigRef = useRef<SyncConfig>(DEFAULT_SYNC_CONFIG);
  const isSyncingRef = useRef(false);
  const autoSyncTimerRef = useRef<number | null>(null);

  latestDataRef.current = userData;
  syncConfigRef.current = syncConfig;

  const runCloudSync = useCallback(async (dataSnapshot?: UserData): Promise<SyncResult> => {
    if (isSyncingRef.current) {
      return { ok: false, error: '正在同步中，请稍候...' };
    }
    isSyncingRef.current = true;
    setIsSyncing(true);
    try {
      const payload = dataSnapshot ?? latestDataRef.current;
      const res = await triggerCloudSync(payload);
      if (res.ok) {
        setLastSyncError(null);
        if (res.data) {
          latestDataRef.current = res.data;
          setUserData(res.data);
        }
        setSyncConfig((prev) => ({
          ...prev,
          gistId: res.gistId ?? prev.gistId,
          lastSyncedAt: res.lastSyncedAt ?? new Date().toISOString(),
        }));
      } else {
        setLastSyncError(res.error ?? '同步失败');
      }
      return res;
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, []);

  const scheduleAutoSync = useCallback(() => {
    const cfg = syncConfigRef.current;
    if (!cfg.token || !cfg.autoSync) return;
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = window.setTimeout(() => {
      autoSyncTimerRef.current = null;
      void runCloudSync();
    }, 2500);
  }, [runCloudSync]);

  useEffect(() => {
    let active = true;
    void Promise.all([loadAppData(), loadSyncConfig()]).then(
      ([{ data, dataPath: loadedPath }, loadedCfg]) => {
        if (!active) return;
        latestDataRef.current = data;
        syncConfigRef.current = loadedCfg;
        setUserData(data);
        setDataPath(loadedPath);
        setSyncConfig(loadedCfg);
        setIsLoaded(true);

        if (loadedCfg.token && loadedCfg.autoSync) {
          void runCloudSync(data);
        }
      }
    );
    return () => {
      active = false;
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, [runCloudSync]);

  const persist = (nextData: UserData) => {
    latestDataRef.current = nextData;
    setUserData(nextData);
    void saveAppData(nextData);
    scheduleAutoSync();
  };

  const handleSaveProgress = (nextProgress: ProblemProgress) => {
    persist({
      ...userData,
      progress: {
        ...userData.progress,
        [nextProgress.leetcodeId]: nextProgress,
      },
    });
  };

  const handlePostponeReview = (leetcodeId: number) => {
    const existing = userData.progress[leetcodeId];
    if (!existing) return;
    const tomorrow = postponeReviewDate(formatDateKey(), 1);
    handleSaveProgress({
      ...existing,
      nextReviewDate: tomorrow,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    persist({
      ...userData,
      settings: {
        ...userData.settings,
        ...patch,
      },
    });
  };

  const handleSaveSyncConfigOnly = async (patch: Partial<SyncConfig>) => {
    const updated = await saveSyncConfig(patch);
    syncConfigRef.current = updated;
    setSyncConfig(updated);
    if (!updated.token) {
      setLastSyncError(null);
    }
  };

  const handleSaveSyncConfigAndSync = async (
    patch: Partial<SyncConfig>
  ): Promise<SyncResult> => {
    const updated = await saveSyncConfig(patch);
    syncConfigRef.current = updated;
    setSyncConfig(updated);
    return runCloudSync(latestDataRef.current);
  };

  const todayKey = formatDateKey();
  const dueReviewCount = getDueReviews(userData.progress, todayKey).length;
  const carlStats = getRoadmapStats(CARL_PROBLEM_IDS, userData.progress);
  const hotStats = getRoadmapStats(HOT100_PROBLEM_IDS, userData.progress);
  const codeTopStats = getRoadmapStats(CODETOP100_PROBLEM_IDS, userData.progress);
  const todayCount = getTodayPracticeCount(userData.progress, todayKey);

  if (!isLoaded) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        正在加载本地刷题记录...
      </div>
    );
  }

  return (
    <div className="h-full w-full flex bg-slate-50 overflow-hidden">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenBackup={() => setBackupOpen(true)}
        onQuickSync={() => void runCloudSync()}
        syncConfig={syncConfig}
        isSyncing={isSyncing}
        lastSyncError={lastSyncError}
        dueReviewCount={dueReviewCount}
        carlPracticed={carlStats.practiced}
        carlTotal={carlStats.total}
        hotPracticed={hotStats.practiced}
        hotTotal={hotStats.total}
        codeTopPracticed={codeTopStats.practiced}
        codeTopTotal={codeTopStats.total}
        todayCount={todayCount}
        dailyGoal={userData.settings.dailyGoal}
      />

      <main className="flex-1 overflow-y-auto">
        {activeTab === 'today' && (
          <TodayDashboard
            userData={userData}
            onSelectProblem={setSelectedProblemId}
            onPostponeReview={handlePostponeReview}
            onNavigateTab={setActiveTab}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'carl' && (
          <RoadmapView
            key="carl"
            mode="carl"
            progressMap={userData.progress}
            onSelectProblem={setSelectedProblemId}
          />
        )}

        {activeTab === 'hot100' && (
          <RoadmapView
            key="hot100"
            mode="hot100"
            progressMap={userData.progress}
            onSelectProblem={setSelectedProblemId}
          />
        )}

        {activeTab === 'codetop' && (
          <RoadmapView
            key="codetop"
            mode="codetop"
            progressMap={userData.progress}
            onSelectProblem={setSelectedProblemId}
          />
        )}
      </main>

      <ProblemDrawer
        leetcodeId={selectedProblemId}
        progress={selectedProblemId ? userData.progress[selectedProblemId] : undefined}
        onClose={() => setSelectedProblemId(null)}
        onSaveProgress={handleSaveProgress}
      />

      <BackupModal
        open={backupOpen}
        userData={userData}
        dataPath={dataPath}
        syncConfig={syncConfig}
        isSyncing={isSyncing}
        lastSyncError={lastSyncError}
        onClose={() => setBackupOpen(false)}
        onImportData={persist}
        onSaveSyncConfigAndSync={handleSaveSyncConfigAndSync}
        onSaveSyncConfigOnly={handleSaveSyncConfigOnly}
      />
    </div>
  );
};
