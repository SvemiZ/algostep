import { describe, expect, it } from 'vitest';
import { CARL_PROBLEM_IDS, CARL_ROADMAP } from '../../data/carlRoadmap';
import {
  CODETOP100_PROBLEM_IDS,
  CODETOP100_RANK_MAP,
  CODETOP100_ROADMAP,
} from '../../data/codetop100';
import { HOT100_PROBLEM_IDS, HOT100_ROADMAP } from '../../data/hot100';
import { getCarlArticleUrl, PROBLEMS_MAP } from '../../data/problems';
import type { ProblemProgress, UserData } from '../../types';
import { mergeUserData } from '../merge';
import {
  addDays,
  computeNextReview,
  diffDays,
  getDueReviews,
  getUpcomingReviews,
  postponeReviewDate,
} from '../srs';
import {
  generateMarkdownExport,
  getCodeTopOverlapStats,
  getCurrentStreak,
  getHot100CarlOverlapStats,
  getNextRecommendedProblem,
  getRoadmapStats,
} from '../stats';

describe('Curriculum dataset integrity', () => {
  it('has valid problem metadata for every Carl, Hot100, and CodeTop problem ID', () => {
    for (const id of [...CARL_PROBLEM_IDS, ...HOT100_PROBLEM_IDS, ...CODETOP100_PROBLEM_IDS]) {
      const meta = PROBLEMS_MAP[id];
      expect(meta, `Missing metadata for problem #${id}`).toBeDefined();
      expect(meta.slug.length).toBeGreaterThan(0);
      expect(meta.title.length).toBeGreaterThan(0);
    }
  });

  it('has exactly 100 unique Hot 100 problems', () => {
    expect(HOT100_PROBLEM_IDS.length).toBe(100);
    expect(new Set(HOT100_PROBLEM_IDS).size).toBe(100);
    expect(HOT100_ROADMAP.length).toBe(17);
  });

  it('has exactly 100 unique CodeTop 100 problems with 1..100 rank map', () => {
    expect(CODETOP100_PROBLEM_IDS.length).toBe(100);
    expect(new Set(CODETOP100_PROBLEM_IDS).size).toBe(100);
    expect(CODETOP100_ROADMAP.length).toBe(5);
    expect(CODETOP100_RANK_MAP[3]).toBe(1);
    expect(CODETOP100_RANK_MAP[206]).toBe(2);
    expect(CODETOP100_RANK_MAP[912]).toBe(8);
  });

  it('has no duplicate IDs in Code Caprice roadmap', () => {
    expect(new Set(CARL_PROBLEM_IDS).size).toBe(CARL_PROBLEM_IDS.length);
    expect(CARL_ROADMAP.length).toBe(11);
  });
});

describe('Ebbinghaus SRS scheduling', () => {
  it('schedules red -> +1 day at stage 0', () => {
    const res = computeNextReview(3, 'red', '2026-11-21');
    expect(res).toEqual({ srsStage: 0, nextReviewDate: '2026-11-22' });
  });

  it('schedules yellow -> at least stage 1 (+3 days) and preserves higher stage', () => {
    expect(computeNextReview(0, 'yellow', '2026-11-21')).toEqual({
      srsStage: 1,
      nextReviewDate: '2026-11-24',
    });
    expect(computeNextReview(2, 'yellow', '2026-11-21')).toEqual({
      srsStage: 2,
      nextReviewDate: '2026-11-28',
    });
  });

  it('advances green through 3 -> 7 -> 15 -> 30 days and graduates at stage 5', () => {
    const s1 = computeNextReview(0, 'green', '2026-11-21');
    expect(s1).toEqual({ srsStage: 1, nextReviewDate: '2026-11-24' });

    const s2 = computeNextReview(1, 'green', '2026-11-24');
    expect(s2).toEqual({ srsStage: 2, nextReviewDate: '2026-12-01' });

    const s3 = computeNextReview(2, 'green', '2026-12-01');
    expect(s3).toEqual({ srsStage: 3, nextReviewDate: '2026-12-16' });

    const s4 = computeNextReview(3, 'green', '2026-12-16');
    expect(s4).toEqual({ srsStage: 4, nextReviewDate: '2027-01-15' });

    const graduated = computeNextReview(4, 'green', '2027-01-15');
    expect(graduated).toEqual({ srsStage: 5, nextReviewDate: null });
  });

  it('clears review schedule when skipped', () => {
    expect(computeNextReview(1, 'skipped', '2026-11-21')).toEqual({
      srsStage: 1,
      nextReviewDate: null,
    });
  });

  it('sorts due reviews by weakness (red > yellow > green) then overdue days', () => {
    const makeProg = (
      id: number,
      status: ProblemProgress['status'],
      nextReviewDate: string
    ): ProblemProgress => ({
      leetcodeId: id,
      status,
      srsStage: 1,
      nextReviewDate,
      oneLiner: '',
      pitfalls: '',
      cppCode: '',
      mistakeTags: [],
      logs: [],
      updatedAt: '2026-11-20T10:00:00Z',
    });

    const map: Record<number, ProblemProgress> = {
      1: makeProg(1, 'yellow', '2026-11-18'),
      206: makeProg(206, 'red', '2026-11-21'),
      704: makeProg(704, 'red', '2026-11-19'),
      27: makeProg(27, 'green', '2026-11-23'),
    };

    const due = getDueReviews(map, '2026-11-21');
    expect(due.map((d) => d.leetcodeId)).toEqual([704, 206, 1]);
    expect(due[0].overdueDays).toBe(2);

    const upcoming = getUpcomingReviews(map, '2026-11-21', 7);
    expect(upcoming.map((u) => u.leetcodeId)).toEqual([27]);
    expect(upcoming[0].inDays).toBe(2);
  });

  it('computes calendar day differences cleanly across month boundaries', () => {
    expect(addDays('2026-11-30', 2)).toBe('2026-12-02');
    expect(diffDays('2026-11-30', '2026-12-02')).toBe(2);
    expect(postponeReviewDate('2026-11-30', 1)).toBe('2026-12-01');
  });

  it('builds accurate Code Caprice URLs for divergent titles and Kamacoder graph problems', () => {
    expect(decodeURIComponent(getCarlArticleUrl(PROBLEMS_MAP[206]))).toBe(
      'https://programmercarl.com/0206.翻转链表.html'
    );
    expect(decodeURIComponent(getCarlArticleUrl(PROBLEMS_MAP[28]))).toBe(
      'https://programmercarl.com/0028.实现strStr.html'
    );
    expect(decodeURIComponent(getCarlArticleUrl(PROBLEMS_MAP[142]))).toBe(
      'https://programmercarl.com/0142.环形链表II.html'
    );
    expect(decodeURIComponent(getCarlArticleUrl(PROBLEMS_MAP[160]))).toBe(
      'https://programmercarl.com/面试题02.07.链表相交.html'
    );
    expect(decodeURIComponent(getCarlArticleUrl(PROBLEMS_MAP[200]))).toBe(
      'https://programmercarl.com/kamacoder/0099.岛屿的数量深搜.html'
    );
  });
});

describe('Dual roadmap sync, recommendation & stats', () => {
  it('syncs overlapping Carl problems into Hot 100 progress automatically', () => {
    const progress: Record<number, ProblemProgress> = {
      206: {
        leetcodeId: 206,
        status: 'green',
        srsStage: 1,
        nextReviewDate: '2026-11-24',
        oneLiner: '三指针原地反转链表',
        pitfalls: '先保存 cur->next',
        cppCode: 'class Solution {};',
        mistakeTags: ['指针/数组越界'],
        logs: [
          {
            id: '1',
            date: '2026-11-21T08:00:00+08:00',
            status: 'green',
            usedSolution: false,
            mistakeTags: ['指针/数组越界'],
          },
        ],
        updatedAt: '2026-11-21T08:00:00+08:00',
      },
    };

    const carlStats = getRoadmapStats(CARL_PROBLEM_IDS, progress);
    const hotStats = getRoadmapStats(HOT100_PROBLEM_IDS, progress);
    const codeTopStats = getRoadmapStats(CODETOP100_PROBLEM_IDS, progress);
    const overlap = getHot100CarlOverlapStats(progress);
    const codeTopOverlap = getCodeTopOverlapStats(progress);

    expect(carlStats.practiced).toBe(1);
    expect(hotStats.practiced).toBe(1);
    expect(codeTopStats.practiced).toBe(1);
    expect(overlap.overlapPracticed).toBe(1);
    expect(overlap.overlapTotal).toBeGreaterThan(35);
    expect(codeTopOverlap.overlapPracticed).toBe(1);
    expect(codeTopOverlap.codeTopOnlyTotal).toBeGreaterThan(15);

    // Next recommended starts at 704 (first item in Carl 01. 数组)
    const nextRec = getNextRecommendedProblem(progress);
    expect(nextRec?.problem.id).toBe(704);
    expect(nextRec?.stage).toBe('carl');

    // Streak & markdown export
    expect(getCurrentStreak(progress, '2026-11-21')).toBe(1);
    const md = generateMarkdownExport(progress);
    expect(md).toContain('206. 反转链表');
    expect(md).toContain('```cpp');
  });
});

describe('Cloud sync smart per-problem merge', () => {
  it('merges disjoint problems and unions logs without overwriting newer updates', () => {
    const local: UserData = {
      version: 1,
      settings: { dailyGoal: 2, dailyReviewLimit: 3 },
      progress: {
        15: {
          leetcodeId: 15,
          status: 'yellow',
          srsStage: 1,
          nextReviewDate: '2026-12-28',
          oneLiner: '排序+双指针去重',
          pitfalls: '',
          cppCode: 'class Solution { /* local */ };',
          mistakeTags: [],
          logs: [{ id: 'l1', date: '2026-12-25T10:00:00Z', status: 'yellow' }],
          updatedAt: '2026-12-25T10:00:00Z',
        },
        206: {
          leetcodeId: 206,
          status: 'red',
          srsStage: 0,
          nextReviewDate: '2026-12-25',
          oneLiner: '老版本笔记',
          pitfalls: '',
          cppCode: 'class Solution { /* kept code */ };',
          mistakeTags: [],
          logs: [{ id: 'a1', date: '2026-12-24T08:00:00Z', status: 'red' }],
          updatedAt: '2026-12-24T08:00:00Z',
        },
      },
    };

    const remote: UserData = {
      version: 1,
      settings: { dailyGoal: 3, dailyReviewLimit: 4 },
      progress: {
        206: {
          leetcodeId: 206,
          status: 'green',
          srsStage: 2,
          nextReviewDate: '2027-01-01',
          oneLiner: '三指针原地反转',
          pitfalls: '',
          cppCode: '',
          mistakeTags: [],
          logs: [
            { id: 'a2', date: '2026-12-25T12:00:00Z', status: 'green' },
            { id: 'a1', date: '2026-12-24T08:00:00Z', status: 'red' },
          ],
          updatedAt: '2026-12-25T12:00:00Z',
        },
        146: {
          leetcodeId: 146,
          status: 'red',
          srsStage: 0,
          nextReviewDate: '2026-12-26',
          oneLiner: '双向链表+哈希表',
          pitfalls: '',
          cppCode: '',
          mistakeTags: [],
          logs: [{ id: 'r1', date: '2026-12-25T09:00:00Z', status: 'red' }],
          updatedAt: '2026-12-25T09:00:00Z',
        },
      },
    };

    const { merged, summary } = mergeUserData(local, remote);
    expect(summary.pushedCount).toBe(1); // #15
    expect(summary.pulledCount).toBe(2); // #206 newer + #146 new
    expect(summary.totalCount).toBe(3);

    expect(merged.progress[15].status).toBe('yellow');
    expect(merged.progress[146].status).toBe('red');
    expect(merged.progress[206].status).toBe('green');
    expect(merged.progress[206].oneLiner).toBe('三指针原地反转');
    // Preserves non-empty C++ code from older side when newer side had empty code
    expect(merged.progress[206].cppCode).toContain('kept code');
    // Deduplicates and sorts logs descending
    expect(merged.progress[206].logs.map((l) => l.id)).toEqual(['a2', 'a1']);
    expect(merged.settings.dailyGoal).toBe(3);
  });
});
