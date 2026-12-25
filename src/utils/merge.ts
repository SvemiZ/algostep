import type { PracticeLog, ProblemProgress, UserData } from '../types';

export interface MergeSummary {
  /** Number of problems newly pulled or updated from remote */
  pulledCount: number;
  /** Number of problems newly present or newer locally */
  pushedCount: number;
  /** Total practiced/recorded problems after merge */
  totalCount: number;
}

function parseTimestamp(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function mergeLogs(localLogs: PracticeLog[], remoteLogs: PracticeLog[]): PracticeLog[] {
  const seen = new Map<string, PracticeLog>();
  for (const log of [...localLogs, ...remoteLogs]) {
    if (!log) continue;
    const key = log.id || `${log.date}__${log.status}`;
    if (!seen.has(key)) {
      seen.set(key, log);
    }
  }
  return Array.from(seen.values()).sort(
    (a, b) => parseTimestamp(b.date) - parseTimestamp(a.date)
  );
}

function mergeProblemProgress(
  local: ProblemProgress,
  remote: ProblemProgress
): { merged: ProblemProgress; winner: 'local' | 'remote' | 'equal' } {
  const localTime = parseTimestamp(local.updatedAt);
  const remoteTime = parseTimestamp(remote.updatedAt);

  const mergedLogs = mergeLogs(local.logs ?? [], remote.logs ?? []);
  const mergedTags = Array.from(
    new Set([...(local.mistakeTags ?? []), ...(remote.mistakeTags ?? [])])
  );

  const remoteIsNewer = remoteTime > localTime;
  const primary = remoteIsNewer ? remote : local;
  const secondary = remoteIsNewer ? local : remote;

  const merged: ProblemProgress = {
    leetcodeId: primary.leetcodeId,
    status: primary.status,
    srsStage: primary.srsStage,
    nextReviewDate: primary.nextReviewDate,
    oneLiner: primary.oneLiner?.trim() ? primary.oneLiner : secondary.oneLiner ?? '',
    pitfalls: primary.pitfalls?.trim() ? primary.pitfalls : secondary.pitfalls ?? '',
    cppCode: primary.cppCode?.trim() ? primary.cppCode : secondary.cppCode ?? '',
    mistakeTags: mergedTags,
    logs: mergedLogs,
    updatedAt: primary.updatedAt || secondary.updatedAt || new Date().toISOString(),
  };

  if (remoteIsNewer) {
    return { merged, winner: 'remote' };
  }
  if (localTime > remoteTime) {
    return { merged, winner: 'local' };
  }
  const hasNewRemoteLogs = mergedLogs.length > (local.logs?.length ?? 0);
  return { merged, winner: hasNewRemoteLogs ? 'remote' : 'equal' };
}

function getLatestUpdatedAt(data: UserData): number {
  let max = 0;
  for (const p of Object.values(data.progress ?? {})) {
    const t = parseTimestamp(p.updatedAt);
    if (t > max) max = t;
  }
  return max;
}

export function mergeUserData(
  local: UserData,
  remote: UserData
): { merged: UserData; summary: MergeSummary } {
  const localProgress = local.progress ?? {};
  const remoteProgress = remote.progress ?? {};

  const allIds = new Set<number>([
    ...Object.keys(localProgress).map(Number),
    ...Object.keys(remoteProgress).map(Number),
  ]);

  const mergedProgress: Record<number, ProblemProgress> = {};
  let pulledCount = 0;
  let pushedCount = 0;

  for (const id of allIds) {
    if (!Number.isFinite(id)) continue;
    const loc = localProgress[id];
    const rem = remoteProgress[id];

    if (loc && !rem) {
      mergedProgress[id] = loc;
      pushedCount += 1;
    } else if (!loc && rem) {
      mergedProgress[id] = rem;
      pulledCount += 1;
    } else if (loc && rem) {
      const { merged, winner } = mergeProblemProgress(loc, rem);
      mergedProgress[id] = merged;
      if (winner === 'remote') pulledCount += 1;
      else if (winner === 'local') pushedCount += 1;
    }
  }

  const remoteLatest = getLatestUpdatedAt(remote);
  const localLatest = getLatestUpdatedAt(local);
  const settingsSource = remoteLatest > localLatest ? remote.settings : local.settings;

  const merged: UserData = {
    version: 1,
    settings: {
      dailyGoal: settingsSource?.dailyGoal ?? local.settings?.dailyGoal ?? 2,
      dailyReviewLimit:
        settingsSource?.dailyReviewLimit ?? local.settings?.dailyReviewLimit ?? 3,
    },
    progress: mergedProgress,
  };

  return {
    merged,
    summary: {
      pulledCount,
      pushedCount,
      totalCount: Object.keys(mergedProgress).length,
    },
  };
}
