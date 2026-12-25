import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Filter,
  Flame,
  Link2,
  Search,
  Trophy,
} from 'lucide-react';
import { CARL_PROBLEM_SET, CARL_ROADMAP } from '../data/carlRoadmap';
import {
  CODETOP100_PROBLEM_SET,
  CODETOP100_RANK_MAP,
  CODETOP100_ROADMAP,
  CODETOP_HOME_URL,
} from '../data/codetop100';
import { HOT100_PROBLEM_SET, HOT100_ROADMAP } from '../data/hot100';
import { getLeetCodeUrl, PROBLEMS_MAP } from '../data/problems';
import {
  STATUS_META,
  type Difficulty,
  type ProblemProgress,
  type ProblemStatus,
} from '../types';
import { diffDays, formatDateKey } from '../utils/srs';
import {
  getCodeTopOverlapStats,
  getHot100CarlOverlapStats,
  getRecallHintLine,
  getRoadmapStats,
} from '../utils/stats';
import { openExternalUrl } from '../utils/storage';

interface RoadmapViewProps {
  mode: 'carl' | 'hot100' | 'codetop';
  progressMap: Record<number, ProblemProgress>;
  onSelectProblem: (leetcodeId: number) => void;
  initialFocusSectionId?: string | null;
}

type StatusFilter = 'all' | 'todo' | 'weak' | 'green' | 'skipped';

const DIFF_CLASS: Record<Difficulty, string> = {
  Easy: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Medium: 'text-amber-700 bg-amber-50 border-amber-200',
  Hard: 'text-rose-700 bg-rose-50 border-rose-200',
};

const DIFF_LABEL: Record<Difficulty, string> = {
  Easy: '简单',
  Medium: '中等',
  Hard: '困难',
};

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  mode,
  progressMap,
  onSelectProblem,
  initialFocusSectionId,
}) => {
  const sections =
    mode === 'carl'
      ? CARL_ROADMAP
      : mode === 'hot100'
        ? HOT100_ROADMAP
        : CODETOP100_ROADMAP;
  const allIds = useMemo(() => sections.flatMap((s) => s.problemIds), [sections]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | Difficulty>('all');
  const [onlyExclusive, setOnlyExclusive] = useState(false);

  const defaultExpanded = useMemo(() => {
    const map: Record<string, boolean> = {};
    if (initialFocusSectionId) {
      map[initialFocusSectionId] = true;
      return map;
    }
    const firstActive = sections.find((sec) =>
      sec.problemIds.some((id) => (progressMap[id]?.status ?? 'todo') === 'todo')
    );
    if (firstActive) {
      map[firstActive.id] = true;
    } else if (sections[0]) {
      map[sections[0].id] = true;
    }
    return map;
  }, [sections, initialFocusSectionId]);

  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(defaultExpanded);

  const todayKey = formatDateKey();
  const totalStats = getRoadmapStats(allIds, progressMap);
  const hotOverlap = mode === 'hot100' ? getHot100CarlOverlapStats(progressMap) : null;
  const codeTopOverlap = mode === 'codetop' ? getCodeTopOverlapStats(progressMap) : null;

  const isFiltering =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    onlyExclusive;

  const matchesFilter = (id: number): boolean => {
    const meta = PROBLEMS_MAP[id];
    if (!meta) return false;
    const status: ProblemStatus = progressMap[id]?.status ?? 'todo';

    if (onlyExclusive) {
      if (mode === 'hot100' && CARL_PROBLEM_SET.has(id)) return false;
      if (mode === 'codetop' && (CARL_PROBLEM_SET.has(id) || HOT100_PROBLEM_SET.has(id))) {
        return false;
      }
    }

    if (difficultyFilter !== 'all' && meta.difficulty !== difficultyFilter) {
      return false;
    }

    if (statusFilter === 'todo' && status !== 'todo') return false;
    if (statusFilter === 'weak' && status !== 'red' && status !== 'yellow') return false;
    if (statusFilter === 'green' && status !== 'green') return false;
    if (statusFilter === 'skipped' && status !== 'skipped') return false;

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const idStr = String(meta.id);
      const titleLower = meta.title.toLowerCase();
      const tagMatch = meta.tags?.some((t) => t.toLowerCase().includes(q));
      if (!idStr.includes(q) && !titleLower.includes(q) && !tagMatch) {
        return false;
      }
    }

    return true;
  };

  const toggleSection = (id: string) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllExpanded = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    for (const sec of sections) {
      next[sec.id] = expanded;
    }
    setExpandedMap(next);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {mode === 'carl' && <BookOpen className="w-5 h-5 text-indigo-600" />}
              {mode === 'hot100' && <Flame className="w-5 h-5 text-orange-500" />}
              {mode === 'codetop' && <Trophy className="w-5 h-5 text-teal-600" />}
              <h1 className="text-xl font-bold text-slate-900">
                {mode === 'carl'
                  ? '阶段一：《代码随想录》主线刷题顺序'
                  : mode === 'hot100'
                    ? '阶段二：LeetCode Hot 100 经典高频'
                    : '阶段三：CodeTop 面试高频 Top 100'}
              </h1>
              {mode === 'codetop' && (
                <button
                  type="button"
                  onClick={() => void openExternalUrl(CODETOP_HOME_URL)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200/80 hover:bg-teal-100 transition"
                >
                  访问 CodeTop 官网 <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-2xl">
              {mode === 'carl'
                ? '严格按照数组 → 链表 → 哈希 → 字符串 → 栈队列 → 二叉树 → 回溯 → 贪心 → 动规 → 单调栈 → 图论顺序编排。默认折叠非当前专题，专注攻克眼前章节。'
                : mode === 'hot100'
                  ? '与《代码随想录》按力扣题号自动双向同步进度。打完基础切过来时，已刷过的重叠题目会自动点亮，让你专注补齐 Hot 100 独有高频题。'
                  : '按互联网大厂真实面试考察频度由高到低排列（Top 1 ~ Top 100），每 20 题为一档。与《代码随想录》、Hot 100 按题号三轨自动同步进度。'}
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl font-bold text-slate-900">
              {totalStats.practiced}
              <span className="text-sm font-normal text-slate-400"> / {totalStats.total}</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              熟练 {totalStats.green} · 巩固 {totalStats.yellow} · 薄弱 {totalStats.red}
              {totalStats.skipped > 0 ? ` · 跳过 ${totalStats.skipped}` : ''}
            </div>
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="mt-4 h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="bg-emerald-500 h-full transition-all"
            title={`熟练掌握: ${totalStats.green}`}
            style={{ width: `${(totalStats.green / Math.max(1, totalStats.total)) * 100}%` }}
          />
          <div
            className="bg-amber-400 h-full transition-all"
            title={`有卡顿/需巩固: ${totalStats.yellow}`}
            style={{ width: `${(totalStats.yellow / Math.max(1, totalStats.total)) * 100}%` }}
          />
          <div
            className="bg-rose-400 h-full transition-all"
            title={`看题解才懂: ${totalStats.red}`}
            style={{ width: `${(totalStats.red / Math.max(1, totalStats.total)) * 100}%` }}
          />
          <div
            className="bg-indigo-300 h-full transition-all"
            title={`先跳过: ${totalStats.skipped}`}
            style={{ width: `${(totalStats.skipped / Math.max(1, totalStats.total)) * 100}%` }}
          />
        </div>

        {/* Hot 100 Sync Callout */}
        {mode === 'hot100' && hotOverlap && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-orange-50/70 border border-orange-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-orange-900">
              <Link2 className="w-4 h-4 text-orange-500 shrink-0" />
              <span>
                与《代码随想录》共有 <strong>{hotOverlap.overlapTotal}</strong> 道重叠题，已自动同步{' '}
                <strong>{hotOverlap.overlapPracticed}</strong> 题；Hot 100 独有新增题共{' '}
                <strong>{hotOverlap.hotOnlyTotal}</strong> 题（已刷 {hotOverlap.hotOnlyPracticed} 题）。
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 font-medium text-orange-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyExclusive}
                onChange={(e) => setOnlyExclusive(e.target.checked)}
                className="rounded border-orange-300 text-orange-600 focus:ring-orange-500"
              />
              只看随想录未覆盖新题
            </label>
          </div>
        )}

        {/* CodeTop Sync Callout */}
        {mode === 'codetop' && codeTopOverlap && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-teal-50/70 border border-teal-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-teal-900">
              <Link2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>
                与随想录 / Hot 100 共有 <strong>{codeTopOverlap.overlapTotal}</strong> 道重叠题，已自动同步{' '}
                <strong>{codeTopOverlap.overlapPracticed}</strong> 题；CodeTop 独有面试高频题共{' '}
                <strong>{codeTopOverlap.codeTopOnlyTotal}</strong> 题（已刷 {codeTopOverlap.codeTopOnlyPracticed} 题）。
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 font-medium text-teal-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyExclusive}
                onChange={(e) => setOnlyExclusive(e.target.checked)}
                className="rounded border-teal-300 text-teal-600 focus:ring-teal-500"
              />
              只看前两阶段未覆盖新题
            </label>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索题号、标题或标签..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-indigo-400"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg">
            {(
              [
                ['all', '全部'],
                ['todo', '未刷'],
                ['weak', '薄弱(红/黄)'],
                ['green', '已掌握'],
                ['skipped', '已跳过'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-2.5 py-1 rounded-md text-xs transition ${
                  statusFilter === val
                    ? 'bg-white text-indigo-700 font-medium shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'all' | Difficulty)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-indigo-400"
            >
              <option value="all">全部难度</option>
              <option value="Easy">简单</option>
              <option value="Medium">中等</option>
              <option value="Hard">困难</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAllExpanded(true)}
            className="text-slate-500 hover:text-indigo-600 px-2 py-1 rounded hover:bg-slate-50"
          >
            全部展开
          </button>
          <button
            type="button"
            onClick={() => setAllExpanded(false)}
            className="text-slate-500 hover:text-indigo-600 px-2 py-1 rounded hover:bg-slate-50"
          >
            全部折叠
          </button>
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-3">
        {sections.map((section) => {
          const filteredIds = section.problemIds.filter(matchesFilter);
          if (isFiltering && filteredIds.length === 0) return null;

          const secStats = getRoadmapStats(section.problemIds, progressMap);
          const isOpen = isFiltering ? true : Boolean(expandedMap[section.id]);

          return (
            <div
              key={section.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
            >
              {/* Section Header */}
              <div
                onClick={() => toggleSection(section.id)}
                className="px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/80 transition select-none"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-slate-900">
                        {section.title}
                      </h2>
                      {section.carlSectionUrl && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openExternalUrl(section.carlSectionUrl!);
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] text-indigo-600 hover:text-indigo-700 hover:underline"
                        >
                          理论基础 <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {section.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:flex">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{
                        width: `${(secStats.green / Math.max(1, secStats.total)) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-amber-400 h-full"
                      style={{
                        width: `${(secStats.yellow / Math.max(1, secStats.total)) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-rose-400 h-full"
                      style={{
                        width: `${(secStats.red / Math.max(1, secStats.total)) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 w-12 text-right">
                    {secStats.practiced}/{secStats.total}
                  </span>
                </div>
              </div>

              {/* Section Problems Table */}
              {isOpen && (
                <div className="border-t border-slate-100 divide-y divide-slate-100">
                  {filteredIds.map((id) => {
                    const meta = PROBLEMS_MAP[id];
                    if (!meta) return null;
                    const prog = progressMap[id];
                    const status: ProblemStatus = prog?.status ?? 'todo';
                    const statusMeta = STATUS_META[status];
                    const isOverdue =
                      prog?.nextReviewDate &&
                      status !== 'skipped' &&
                      diffDays(prog.nextReviewDate, todayKey) >= 0;

                    const inCarl = CARL_PROBLEM_SET.has(id);
                    const inHot = HOT100_PROBLEM_SET.has(id);
                    const inCodeTop = CODETOP100_PROBLEM_SET.has(id);
                    const codeTopRank = CODETOP100_RANK_MAP[id];

                    return (
                      <div
                        key={id}
                        onClick={() => onSelectProblem(id)}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-indigo-50/40 cursor-pointer transition group"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            title={statusMeta.label}
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusMeta.dotClass}`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              {mode === 'codetop' && codeTopRank && (
                                <span
                                  className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                    codeTopRank <= 20
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-teal-50 text-teal-700 border border-teal-200/80'
                                  }`}
                                >
                                  TOP {codeTopRank}
                                </span>
                              )}
                              <span className="text-xs font-mono text-slate-400 w-9 shrink-0">
                                #{meta.id}
                              </span>
                              <span className="text-sm font-medium text-slate-800 group-hover:text-indigo-700 truncate">
                                {meta.title}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded border ${DIFF_CLASS[meta.difficulty]}`}
                              >
                                {DIFF_LABEL[meta.difficulty]}
                              </span>
                              {meta.tags?.map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600"
                                >
                                  {tag}
                                </span>
                              ))}
                              {mode !== 'carl' && inCarl && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded border bg-indigo-50 text-indigo-700 border-indigo-200">
                                  随想录
                                </span>
                              )}
                              {mode !== 'hot100' && inHot && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded border bg-orange-50 text-orange-700 border-orange-200">
                                  Hot 100
                                </span>
                              )}
                              {mode !== 'codetop' && inCodeTop && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded border bg-teal-50 text-teal-700 border-teal-200">
                                  CodeTop #{codeTopRank}
                                </span>
                              )}
                            </div>
                            {getRecallHintLine(prog) && (
                              <div className="text-xs text-slate-400 truncate mt-0.5 pl-11">
                                思路：{getRecallHintLine(prog)}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {prog && prog.logs.length > 0 && (
                            <span className="text-[11px] text-slate-400 hidden md:inline">
                              {prog.logs.length}刷
                            </span>
                          )}
                          {prog?.nextReviewDate && status !== 'skipped' && (
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full hidden sm:inline ${
                                isOverdue
                                  ? 'bg-rose-100 text-rose-700 font-medium'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {isOverdue ? '待复习' : `复习 ${prog.nextReviewDate.slice(5)}`}
                            </span>
                          )}
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.shortLabel}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void openExternalUrl(getLeetCodeUrl(meta));
                            }}
                            title="打开力扣原题"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
