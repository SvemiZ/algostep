import type { LogStatus, ProblemProgress } from '../types';

/** Ebbinghaus review intervals in days: stage 0..4 */
export const SRS_INTERVALS = [1, 3, 7, 15, 30] as const;

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + days);
  return formatDateKey(dt);
}

/** Returns (toKey - fromKey) in whole calendar days */
export function diffDays(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function computeNextReview(
  prevStage: number,
  newStatus: LogStatus,
  todayKey: string = formatDateKey()
): { srsStage: number; nextReviewDate: string | null } {
  const safePrev = Number.isFinite(prevStage) && prevStage >= 0 ? Math.floor(prevStage) : 0;

  if (newStatus === 'skipped') {
    return { srsStage: safePrev, nextReviewDate: null };
  }

  if (newStatus === 'red') {
    return {
      srsStage: 0,
      nextReviewDate: addDays(todayKey, SRS_INTERVALS[0]),
    };
  }

  if (newStatus === 'yellow') {
    const nextStage = Math.max(1, Math.min(safePrev, SRS_INTERVALS.length - 1));
    return {
      srsStage: nextStage,
      nextReviewDate: addDays(todayKey, SRS_INTERVALS[nextStage]),
    };
  }

  // newStatus === 'green'
  const nextStage = safePrev + 1;
  if (nextStage >= SRS_INTERVALS.length) {
    return {
      srsStage: SRS_INTERVALS.length,
      nextReviewDate: null, // Graduated / long-term mastered
    };
  }

  return {
    srsStage: nextStage,
    nextReviewDate: addDays(todayKey, SRS_INTERVALS[nextStage]),
  };
}

export interface DueReviewItem {
  leetcodeId: number;
  progress: ProblemProgress;
  overdueDays: number; // 0 = due today, >0 = overdue by N days
}

const STATUS_PRIORITY: Record<string, number> = {
  red: 0,
  yellow: 1,
  green: 2,
};

export function getDueReviews(
  progressMap: Record<number, ProblemProgress>,
  todayKey: string = formatDateKey()
): DueReviewItem[] {
  const items: DueReviewItem[] = [];

  for (const progress of Object.values(progressMap)) {
    if (
      !progress.nextReviewDate ||
      progress.status === 'todo' ||
      progress.status === 'skipped'
    ) {
      continue;
    }
    const overdueDays = diffDays(progress.nextReviewDate, todayKey);
    if (overdueDays >= 0) {
      items.push({
        leetcodeId: progress.leetcodeId,
        progress,
        overdueDays,
      });
    }
  }

  items.sort((a, b) => {
    const pa = STATUS_PRIORITY[a.progress.status] ?? 9;
    const pb = STATUS_PRIORITY[b.progress.status] ?? 9;
    if (pa !== pb) return pa - pb;
    if (a.overdueDays !== b.overdueDays) return b.overdueDays - a.overdueDays;
    return a.leetcodeId - b.leetcodeId;
  });

  return items;
}

export interface UpcomingReviewItem {
  leetcodeId: number;
  progress: ProblemProgress;
  inDays: number;
}

export function getUpcomingReviews(
  progressMap: Record<number, ProblemProgress>,
  todayKey: string = formatDateKey(),
  withinDays = 7
): UpcomingReviewItem[] {
  const items: UpcomingReviewItem[] = [];

  for (const progress of Object.values(progressMap)) {
    if (
      !progress.nextReviewDate ||
      progress.status === 'todo' ||
      progress.status === 'skipped'
    ) {
      continue;
    }
    const inDays = diffDays(todayKey, progress.nextReviewDate);
    if (inDays > 0 && inDays <= withinDays) {
      items.push({
        leetcodeId: progress.leetcodeId,
        progress,
        inDays,
      });
    }
  }

  items.sort((a, b) => {
    if (a.inDays !== b.inDays) return a.inDays - b.inDays;
    return a.leetcodeId - b.leetcodeId;
  });

  return items;
}

export function postponeReviewDate(
  todayKey: string = formatDateKey(),
  days = 1
): string {
  return addDays(todayKey, days);
}

export function getSrsStageLabel(stage: number, nextReviewDate: string | null): string {
  if (stage >= SRS_INTERVALS.length && !nextReviewDate) {
    return '长期掌握';
  }
  const interval = SRS_INTERVALS[Math.min(stage, SRS_INTERVALS.length - 1)];
  return `第 ${stage + 1} 阶 (${interval}天周期)`;
}
