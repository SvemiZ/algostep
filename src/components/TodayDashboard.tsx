import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { CARL_PROBLEM_IDS } from '../data/carlRoadmap';
import { CODETOP100_PROBLEM_IDS } from '../data/codetop100';
import { HOT100_PROBLEM_IDS } from '../data/hot100';
import { getCarlArticleUrl, getLeetCodeUrl, PROBLEMS_MAP } from '../data/problems';
import { STATUS_META, type ActiveTab, type AppSettings, type UserData } from '../types';
import { formatDateKey, getDueReviews } from '../utils/srs';
import {
  getCodeTopOverlapStats,
  getHeatmapDays,
  getHot100CarlOverlapStats,
  getNextRecommendedProblem,
  getRecallHintLine,
  getRoadmapStats,
  getTodayPracticeCount,
} from '../utils/stats';
import { openExternalUrl } from '../utils/storage';

interface TodayDashboardProps {
  userData: UserData;
  onSelectProblem: (leetcodeId: number) => void;
  onPostponeReview: (leetcodeId: number) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const DIFF_CLASS = {
  Easy: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Medium: 'text-amber-700 bg-amber-50 border-amber-200',
  Hard: 'text-rose-700 bg-rose-50 border-rose-200',
};

const DIFF_LABEL = {
  Easy: '简单',
  Medium: '中等',
  Hard: '困难',
};

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  userData,
  onSelectProblem,
  onPostponeReview,
  onNavigateTab,
  onUpdateSettings,
}) => {
  const [revealedHintIds, setRevealedHintIds] = useState<Record<number, boolean>>({});
  const [showOverflowReviews, setShowOverflowReviews] = useState(false);

  const todayKey = formatDateKey();
  const { progress, settings } = userData;
  const reviewLimit = settings.dailyReviewLimit ?? 3;

  const dueReviews = getDueReviews(progress, todayKey);
  const visibleReviews = showOverflowReviews
    ? dueReviews
    : dueReviews.slice(0, reviewLimit);
  const hiddenReviewCount = Math.max(0, dueReviews.length - reviewLimit);

  const nextRec = getNextRecommendedProblem(progress);
  const carlStats = getRoadmapStats(CARL_PROBLEM_IDS, progress);
  const hotStats = getRoadmapStats(HOT100_PROBLEM_IDS, progress);
  const codeTopStats = getRoadmapStats(CODETOP100_PROBLEM_IDS, progress);
  const overlapStats = getHot100CarlOverlapStats(progress);
  const codeTopOverlap = getCodeTopOverlapStats(progress);
  const todayCount = getTodayPracticeCount(progress, todayKey);
  const heatmapDays = getHeatmapDays(progress, 91, todayKey);
  const activeDaysCount = heatmapDays.filter((d) => d.count > 0).length;

  const weeks: Array<typeof heatmapDays> = [];
  for (let i = 0; i < heatmapDays.length; i += 7) {
    weeks.push(heatmapDays.slice(i, i + 7));
  }

  const toggleHint = (id: number) => {
    setRevealedHintIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            今日工作台
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {todayKey} · 先复习几道旧题，再按顺序推进新题，保持轻松节奏
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-600 shadow-2xs">
            <Target className="w-3.5 h-3.5 text-indigo-500" />
            <span>每日目标</span>
            <select
              value={settings.dailyGoal}
              onChange={(e) => onUpdateSettings({ dailyGoal: Number(e.target.value) })}
              className="font-semibold text-indigo-700 bg-indigo-50 rounded-md px-1.5 py-0.5 focus:outline-none cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} 题
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-600 shadow-2xs">
            <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
            <span>复习上限</span>
            <select
              value={reviewLimit}
              onChange={(e) =>
                onUpdateSettings({ dailyReviewLimit: Number(e.target.value) })
              }
              className="font-semibold text-rose-700 bg-rose-50 rounded-md px-1.5 py-0.5 focus:outline-none cursor-pointer"
            >
              {[2, 3, 4, 5, 8].map((n) => (
                <option key={n} value={n}>
                  {n} 题/天
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4 Compact Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>今日已完成</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900">{todayCount}</span>
            <span className="text-xs text-slate-400">/ {settings.dailyGoal} 题</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {todayCount >= settings.dailyGoal
              ? '今日目标达成，早点休息！'
              : `再完成 ${settings.dailyGoal - todayCount} 题即达成目标`}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('carl')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-300 transition"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>阶段一 · 代码随想录</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900">{carlStats.practiced}</span>
            <span className="text-xs text-slate-400">
              / {carlStats.total} ({carlStats.practicedPercent}%)
            </span>
          </div>
          <div className="mt-2.5 h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full"
              style={{ width: `${(carlStats.green / Math.max(1, carlStats.total)) * 100}%` }}
            />
            <div
              className="bg-amber-400 h-full"
              style={{ width: `${(carlStats.yellow / Math.max(1, carlStats.total)) * 100}%` }}
            />
            <div
              className="bg-rose-400 h-full"
              style={{ width: `${(carlStats.red / Math.max(1, carlStats.total)) * 100}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('hot100')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-orange-300 transition"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>阶段二 · Hot 100</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900">{hotStats.practiced}</span>
            <span className="text-xs text-slate-400">
              / {hotStats.total} ({hotStats.practicedPercent}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            随想录同步 {overlapStats.overlapPracticed}/{overlapStats.overlapTotal} 题
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('codetop')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-teal-300 transition"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>阶段三 · CodeTop 100</span>
            <Trophy className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900">{codeTopStats.practiced}</span>
            <span className="text-xs text-slate-400">
              / {codeTopStats.total} ({codeTopStats.practicedPercent}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            前两阶段同步 {codeTopOverlap.overlapPracticed}/{codeTopOverlap.overlapTotal} 题
          </div>
        </button>
      </div>

      {/* Main Two-Column Action Area */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left 3 cols: Anti-burnout Ebbinghaus Review Queue */}
        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-500" />
                今日待复习
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                每天最多推 {reviewLimit} 道最急的旧题；来不及写可以点「顺延到明天」
              </p>
            </div>
            {dueReviews.length > 0 && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200">
                共 {dueReviews.length} 题到期
              </span>
            )}
          </div>

          {dueReviews.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center rounded-xl bg-slate-50/80 border border-dashed border-slate-200">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mb-2.5" />
              <div className="text-sm font-medium text-slate-700">
                今天没有待复习的旧题！
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                安心去刷右侧推荐的新题吧，打卡后系统会自动按 1/3/7/15/30 天安排复习。
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleReviews.map(({ leetcodeId, progress: itemProg, overdueDays }) => {
                const meta = PROBLEMS_MAP[leetcodeId];
                if (!meta) return null;
                const statusMeta = STATUS_META[itemProg.status];
                const hintLine = getRecallHintLine(itemProg);
                const isHintRevealed = Boolean(revealedHintIds[leetcodeId]);

                return (
                  <div
                    key={leetcodeId}
                    className="p-3.5 rounded-xl border border-slate-200/80 hover:border-indigo-300 bg-slate-50/40 hover:bg-white transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusMeta.dotClass}`}
                          />
                          <button
                            type="button"
                            onClick={() => onSelectProblem(leetcodeId)}
                            className="font-medium text-sm text-slate-900 hover:text-indigo-600 truncate text-left"
                          >
                            {meta.id}. {meta.title}
                          </button>
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded border ${DIFF_CLASS[meta.difficulty]}`}
                          >
                            {DIFF_LABEL[meta.difficulty]}
                          </span>
                          {overdueDays > 0 && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded font-medium bg-rose-100 text-rose-700">
                              逾期 {overdueDays} 天
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPostponeReview(leetcodeId)}
                          title="今天太忙，顺延到明天再复习"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                        >
                          <CalendarArrowUp className="w-3.5 h-3.5" /> 明天
                        </button>
                        <button
                          type="button"
                          onClick={() => void openExternalUrl(getLeetCodeUrl(meta))}
                          title="去力扣重刷"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectProblem(leetcodeId)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition"
                        >
                          打卡
                        </button>
                      </div>
                    </div>

                    {hintLine && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                        {isHintRevealed ? (
                          <p className="text-xs text-slate-700 leading-relaxed">
                            <span className="font-medium text-indigo-600">上次思路：</span>
                            {hintLine}
                          </p>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            思路已隐藏，先试着自己回想一下
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleHint(leetcodeId)}
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-700 shrink-0"
                        >
                          {isHintRevealed ? (
                            <>
                              <EyeOff className="w-3 h-3" /> 隐藏
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" /> 偷看思路
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {hiddenReviewCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOverflowReviews((v) => !v)}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 hover:text-indigo-600 hover:border-indigo-200 flex items-center justify-center gap-1 transition"
                >
                  {showOverflowReviews ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" /> 收起多余题目（只看前 {reviewLimit} 题）
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" /> 还有 {hiddenReviewCount} 题积压，今天先刷上面 {reviewLimit} 题即可（展开全部）
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right 2 cols: Next Recommended New Problem */}
        <section className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-5 text-white shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-white/15 px-2.5 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                {nextRec?.stage === 'codetop'
                  ? 'CodeTop 100 下一道面试高频题'
                  : nextRec?.stage === 'hot100'
                    ? 'Hot 100 下一道新题'
                    : '随想录顺序 · 下一道新题'}
              </span>
              {nextRec && (
                <span className="text-xs text-indigo-100">
                  第 {nextRec.indexInSection} / {nextRec.sectionTotal} 题
                </span>
              )}
            </div>

            {nextRec ? (
              <div className="mt-4">
                <div className="text-xs text-indigo-200 font-medium">
                  {nextRec.section.title}
                </div>
                <div className="text-xl font-bold mt-1 leading-snug">
                  {nextRec.problem.id}. {nextRec.problem.title}
                </div>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/20">
                    {DIFF_LABEL[nextRec.problem.difficulty]}
                  </span>
                  {nextRec.problem.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-white/15"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-indigo-100/90 mt-3 leading-relaxed">
                  {nextRec.section.subtitle}
                </p>

                <div className="mt-4 p-2.5 rounded-xl bg-white/10 text-[11px] text-indigo-100 flex items-start gap-2 leading-relaxed">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                  <span>
                    新手止损建议：思考超过 15~20 分钟没思路，直接看随想录 C++ 讲解，看懂后关掉自己默写一遍即可。
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-sm text-indigo-100">
                太强了！代码随想录、Hot 100 与 CodeTop 100 全部题目都已开启练习！
              </div>
            )}
          </div>

          {nextRec && (
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectProblem(nextRec.problem.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-xs hover:bg-indigo-50 transition"
              >
                去记录本题 <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void openExternalUrl(getLeetCodeUrl(nextRec.problem))}
                className="px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium transition"
              >
                力扣
              </button>
              {nextRec.stage === 'carl' && (
                <button
                  type="button"
                  onClick={() => void openExternalUrl(getCarlArticleUrl(nextRec.problem))}
                  className="px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium transition"
                >
                  随想录
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Slim 91-Day Practice Heatmap */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div className="text-sm font-semibold text-slate-900">
            近 13 周打卡记录
            <span className="ml-2 text-xs font-normal text-slate-500">
              累计练习 {activeDaysCount} 天
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>少</span>
            <span className="w-3 h-3 rounded-[3px] bg-slate-100 border border-slate-200/60" />
            <span className="w-3 h-3 rounded-[3px] bg-emerald-200" />
            <span className="w-3 h-3 rounded-[3px] bg-emerald-400" />
            <span className="w-3 h-3 rounded-[3px] bg-emerald-600" />
            <span>多</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((day) => {
                  const color =
                    day.count === 0
                      ? 'bg-slate-100 border border-slate-200/60'
                      : day.count === 1
                        ? 'bg-emerald-200'
                        : day.count <= 3
                          ? 'bg-emerald-400'
                          : 'bg-emerald-600';
                  return (
                    <div
                      key={day.dateKey}
                      title={`${day.dateKey}：练习 ${day.count} 题`}
                      className={`w-3.5 h-3.5 rounded-[3px] ${color}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
