import { CARL_PROBLEM_SET, CARL_ROADMAP } from '../data/carlRoadmap';
import { CODETOP100_PROBLEM_IDS, CODETOP100_ROADMAP } from '../data/codetop100';
import { HOT100_PROBLEM_IDS, HOT100_PROBLEM_SET, HOT100_ROADMAP } from '../data/hot100';
import { PROBLEMS_MAP } from '../data/problems';
import type { ProblemMeta, ProblemProgress, ProblemStatus, RoadmapSection } from '../types';
import { addDays, formatDateKey } from './srs';

export interface RoadmapStats {
  total: number;
  todo: number;
  red: number;
  yellow: number;
  green: number;
  skipped: number;
  /** red + yellow + green */
  practiced: number;
  practicedPercent: number;
  greenPercent: number;
}

export function getProblemStatus(
  leetcodeId: number,
  progressMap: Record<number, ProblemProgress>
): ProblemStatus {
  return progressMap[leetcodeId]?.status ?? 'todo';
}

export function getRoadmapStats(
  problemIds: number[],
  progressMap: Record<number, ProblemProgress>
): RoadmapStats {
  const uniqueIds = Array.from(new Set(problemIds));
  const counts = {
    total: uniqueIds.length,
    todo: 0,
    red: 0,
    yellow: 0,
    green: 0,
    skipped: 0,
  };

  for (const id of uniqueIds) {
    const status = getProblemStatus(id, progressMap);
    counts[status] += 1;
  }

  const practiced = counts.red + counts.yellow + counts.green;
  const practicedPercent = counts.total > 0 ? Math.round((practiced / counts.total) * 100) : 0;
  const greenPercent = counts.total > 0 ? Math.round((counts.green / counts.total) * 100) : 0;

  return {
    ...counts,
    practiced,
    practicedPercent,
    greenPercent,
  };
}

export function getHot100CarlOverlapStats(progressMap: Record<number, ProblemProgress>): {
  overlapTotal: number;
  overlapPracticed: number;
  hotOnlyTotal: number;
  hotOnlyPracticed: number;
} {
  let overlapTotal = 0;
  let overlapPracticed = 0;
  let hotOnlyTotal = 0;
  let hotOnlyPracticed = 0;

  for (const id of HOT100_PROBLEM_IDS) {
    const status = getProblemStatus(id, progressMap);
    const isPracticed = status === 'red' || status === 'yellow' || status === 'green';
    if (CARL_PROBLEM_SET.has(id)) {
      overlapTotal += 1;
      if (isPracticed) overlapPracticed += 1;
    } else {
      hotOnlyTotal += 1;
      if (isPracticed) hotOnlyPracticed += 1;
    }
  }

  return { overlapTotal, overlapPracticed, hotOnlyTotal, hotOnlyPracticed };
}

export function getCodeTopOverlapStats(progressMap: Record<number, ProblemProgress>): {
  overlapTotal: number;
  overlapPracticed: number;
  codeTopOnlyTotal: number;
  codeTopOnlyPracticed: number;
} {
  let overlapTotal = 0;
  let overlapPracticed = 0;
  let codeTopOnlyTotal = 0;
  let codeTopOnlyPracticed = 0;

  for (const id of CODETOP100_PROBLEM_IDS) {
    const status = getProblemStatus(id, progressMap);
    const isPracticed = status === 'red' || status === 'yellow' || status === 'green';
    if (CARL_PROBLEM_SET.has(id) || HOT100_PROBLEM_SET.has(id)) {
      overlapTotal += 1;
      if (isPracticed) overlapPracticed += 1;
    } else {
      codeTopOnlyTotal += 1;
      if (isPracticed) codeTopOnlyPracticed += 1;
    }
  }

  return { overlapTotal, overlapPracticed, codeTopOnlyTotal, codeTopOnlyPracticed };
}

export interface NextRecommendation {
  stage: 'carl' | 'hot100' | 'codetop';
  section: RoadmapSection;
  problem: ProblemMeta;
  indexInSection: number;
  sectionTotal: number;
}

export function getNextRecommendedProblem(
  progressMap: Record<number, ProblemProgress>
): NextRecommendation | null {
  for (const section of CARL_ROADMAP) {
    for (let i = 0; i < section.problemIds.length; i += 1) {
      const id = section.problemIds[i];
      if (getProblemStatus(id, progressMap) === 'todo') {
        const problem = PROBLEMS_MAP[id];
        if (problem) {
          return {
            stage: 'carl',
            section,
            problem,
            indexInSection: i + 1,
            sectionTotal: section.problemIds.length,
          };
        }
      }
    }
  }

  for (const section of HOT100_ROADMAP) {
    for (let i = 0; i < section.problemIds.length; i += 1) {
      const id = section.problemIds[i];
      if (getProblemStatus(id, progressMap) === 'todo') {
        const problem = PROBLEMS_MAP[id];
        if (problem) {
          return {
            stage: 'hot100',
            section,
            problem,
            indexInSection: i + 1,
            sectionTotal: section.problemIds.length,
          };
        }
      }
    }
  }

  for (const section of CODETOP100_ROADMAP) {
    for (let i = 0; i < section.problemIds.length; i += 1) {
      const id = section.problemIds[i];
      if (getProblemStatus(id, progressMap) === 'todo') {
        const problem = PROBLEMS_MAP[id];
        if (problem) {
          return {
            stage: 'codetop',
            section,
            problem,
            indexInSection: i + 1,
            sectionTotal: section.problemIds.length,
          };
        }
      }
    }
  }

  return null;
}

function getAllLogDateMap(
  progressMap: Record<number, ProblemProgress>
): Map<string, Set<number>> {
  const dateToProblems = new Map<string, Set<number>>();
  for (const progress of Object.values(progressMap)) {
    for (const log of progress.logs) {
      if (log.status === 'skipped') continue;
      const dateKey = formatDateKey(new Date(log.date));
      let set = dateToProblems.get(dateKey);
      if (!set) {
        set = new Set<number>();
        dateToProblems.set(dateKey, set);
      }
      set.add(progress.leetcodeId);
    }
  }
  return dateToProblems;
}

export function getTodayPracticeCount(
  progressMap: Record<number, ProblemProgress>,
  todayKey: string = formatDateKey()
): number {
  const dateMap = getAllLogDateMap(progressMap);
  return dateMap.get(todayKey)?.size ?? 0;
}

export function getCurrentStreak(
  progressMap: Record<number, ProblemProgress>,
  todayKey: string = formatDateKey()
): number {
  const dateMap = getAllLogDateMap(progressMap);
  let cursor = todayKey;

  if (!dateMap.has(cursor)) {
    cursor = addDays(todayKey, -1);
    if (!dateMap.has(cursor)) {
      return 0;
    }
  }

  let streak = 0;
  while (dateMap.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export interface HeatmapDay {
  dateKey: string;
  count: number;
}

export function getHeatmapDays(
  progressMap: Record<number, ProblemProgress>,
  days = 91,
  todayKey: string = formatDateKey()
): HeatmapDay[] {
  const dateMap = getAllLogDateMap(progressMap);
  const result: HeatmapDay[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dateKey = addDays(todayKey, -offset);
    result.push({
      dateKey,
      count: dateMap.get(dateKey)?.size ?? 0,
    });
  }
  return result;
}

/** Combine oneLiner and legacy pitfalls cleanly into a single note string */
export function getCombinedNote(progress?: ProblemProgress): string {
  if (!progress) return '';
  const main = progress.oneLiner?.trim() ?? '';
  const legacy = progress.pitfalls?.trim() ?? '';
  if (main && legacy) return `${main}\n${legacy}`;
  return main || legacy;
}

/** First non-empty line used as quick recall hint on TodayDashboard */
export function getRecallHintLine(progress?: ProblemProgress): string {
  const combined = getCombinedNote(progress);
  if (!combined) return '';
  return combined.split('\n').find((line) => line.trim().length > 0)?.trim() ?? '';
}

const STATUS_EMOJI: Record<ProblemStatus, string> = {
  todo: '⚪',
  red: '🔴',
  yellow: '🟡',
  green: '🟢',
  skipped: '⏭️',
};

export function generateMarkdownExport(
  progressMap: Record<number, ProblemProgress>
): string {
  const lines: string[] = [
    '# AlgoStep 算法刷题笔记（C++）',
    '',
    `> 导出日期：${formatDateKey()}`,
    '',
  ];

  const writeProblem = (id: number) => {
    const p = PROBLEMS_MAP[id];
    const prog = progressMap[id];
    if (!p || !prog || prog.status === 'todo') return;

    lines.push(`### ${STATUS_EMOJI[prog.status]} ${p.id}. ${p.title} (${p.difficulty})`);
    lines.push(`- 刷题次数：${prog.logs.length} 次 | 状态：${prog.status} | 下次复习：${prog.nextReviewDate ?? '无'}`);
    const note = getCombinedNote(prog);
    if (note) {
      lines.push('');
      lines.push(note);
    }
    if (prog.cppCode.trim()) {
      lines.push('');
      lines.push('```cpp');
      lines.push(prog.cppCode.trimEnd());
      lines.push('```');
    }
    lines.push('');
  };

  lines.push('## 一、《代码随想录》主线记录');
  lines.push('');
  for (const section of CARL_ROADMAP) {
    const practicedIds = section.problemIds.filter(
      (id) => progressMap[id] && progressMap[id].status !== 'todo'
    );
    if (practicedIds.length === 0) continue;
    lines.push(`## ${section.title}`);
    lines.push('');
    for (const id of practicedIds) {
      writeProblem(id);
    }
  }

  const hotOnlyPracticed = HOT100_PROBLEM_IDS.filter(
    (id) => !CARL_PROBLEM_SET.has(id) && progressMap[id] && progressMap[id].status !== 'todo'
  );
  if (hotOnlyPracticed.length > 0) {
    lines.push('## 二、LeetCode Hot 100 新增题目记录');
    lines.push('');
    for (const id of hotOnlyPracticed) {
      writeProblem(id);
    }
  }

  const codeTopOnlyPracticed = CODETOP100_PROBLEM_IDS.filter(
    (id) =>
      !CARL_PROBLEM_SET.has(id) &&
      !HOT100_PROBLEM_SET.has(id) &&
      progressMap[id] &&
      progressMap[id].status !== 'todo'
  );
  if (codeTopOnlyPracticed.length > 0) {
    lines.push('## 三、CodeTop 100 新增面试高频题记录');
    lines.push('');
    for (const id of codeTopOnlyPracticed) {
      writeProblem(id);
    }
  }

  return lines.join('\n');
}
