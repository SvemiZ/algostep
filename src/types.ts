export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type ProblemStatus = 'todo' | 'red' | 'yellow' | 'green' | 'skipped';

export type LogStatus = Exclude<ProblemStatus, 'todo'>;

export interface ProblemMeta {
  id: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  tags?: string[];
  /** Explicit Code Caprice path under https://programmercarl.com/ when title differs from LeetCode */
  carlPath?: string;
}

export interface RoadmapSection {
  id: string;
  title: string;
  subtitle: string;
  carlSectionUrl?: string;
  problemIds: number[];
}

export interface PracticeLog {
  id: string;
  date: string; // ISO string
  status: LogStatus;
  /** Legacy optional fields kept for backward compatibility with older saved data */
  usedSolution?: boolean;
  mistakeTags?: string[];
  note?: string;
}

export interface ProblemProgress {
  leetcodeId: number;
  status: ProblemStatus;
  /** 0..5, where 5 indicates graduated / long-term mastered */
  srsStage: number;
  /** YYYY-MM-DD in local time, or null when no review scheduled */
  nextReviewDate: string | null;
  /** Core idea / pitfalls note (first line is shown as the quick recall hint) */
  oneLiner: string;
  /** Legacy field preserved for backward compatibility */
  pitfalls: string;
  cppCode: string;
  /** Legacy field preserved for backward compatibility */
  mistakeTags: string[];
  logs: PracticeLog[];
  updatedAt: string;
}

export interface AppSettings {
  dailyGoal: number;
  dailyReviewLimit: number;
}

export interface UserData {
  version: number;
  settings: AppSettings;
  progress: Record<number, ProblemProgress>;
}

export type ActiveTab = 'today' | 'carl' | 'hot100' | 'codetop';

export const STATUS_META: Record<
  ProblemStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  todo: {
    label: '未开始',
    shortLabel: '未刷',
    description: '尚未尝试本题',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-300',
  },
  red: {
    label: '看题解才懂',
    shortLabel: '薄弱',
    description: '明天提醒重刷',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  yellow: {
    label: '有卡顿',
    shortLabel: '巩固',
    description: '3天后巩固',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  green: {
    label: '独立写出',
    shortLabel: '掌握',
    description: '按艾宾浩斯递增复习间隔',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  skipped: {
    label: '先跳过',
    shortLabel: '跳过',
    description: '暂不死磕，留待二刷',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-400',
  },
};

export interface SyncConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export interface SyncResult {
  ok: boolean;
  error?: string;
  data?: UserData;
  gistId?: string;
  lastSyncedAt?: string;
  pulledCount?: number;
  pushedCount?: number;
  createdNewGist?: boolean;
}

export interface ElectronAlgoApi {
  loadData: () => Promise<{ data: UserData; dataPath: string }>;
  saveData: (data: UserData) => Promise<{ ok: boolean; error?: string }>;
  openExternal: (url: string) => Promise<void>;
  openDataFolder: () => Promise<void>;
  exportJson: (data: UserData) => Promise<{ canceled: boolean; filePath?: string }>;
  importJson: () => Promise<{ canceled: boolean; data?: UserData; error?: string }>;
  exportMarkdown: (content: string) => Promise<{ canceled: boolean; filePath?: string }>;
  loadSyncConfig: () => Promise<SyncConfig>;
  saveSyncConfig: (config: Partial<SyncConfig>) => Promise<SyncConfig>;
  syncNow: (localData: UserData) => Promise<SyncResult>;
}

declare global {
  interface Window {
    algoApi?: ElectronAlgoApi;
  }
}
