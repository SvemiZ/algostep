import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  History,
  Trash2,
  X,
} from 'lucide-react';
import { CARL_ROADMAP } from '../data/carlRoadmap';
import { CODETOP100_RANK_MAP } from '../data/codetop100';
import { HOT100_ROADMAP } from '../data/hot100';
import { getCarlArticleUrl, getLeetCodeUrl, PROBLEMS_MAP } from '../data/problems';
import {
  STATUS_META,
  type LogStatus,
  type PracticeLog,
  type ProblemProgress,
} from '../types';
import { computeNextReview, formatDateKey, getSrsStageLabel } from '../utils/srs';
import { getCombinedNote } from '../utils/stats';
import { openExternalUrl } from '../utils/storage';
import { CppCodeViewer } from './CppCodeViewer';

interface ProblemDrawerProps {
  leetcodeId: number | null;
  progress?: ProblemProgress;
  onClose: () => void;
  onSaveProgress: (nextProgress: ProblemProgress) => void;
}

const LOG_STATUS_OPTIONS: Array<{
  status: LogStatus;
  emoji: string;
  title: string;
  sub: string;
  activeClass: string;
}> = [
  {
    status: 'red',
    emoji: '🔴',
    title: '看题解才懂',
    sub: '明天重刷',
    activeClass: 'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-100',
  },
  {
    status: 'yellow',
    emoji: '🟡',
    title: '有卡顿',
    sub: '3天后巩固',
    activeClass: 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-100',
  },
  {
    status: 'green',
    emoji: '🟢',
    title: '独立写出',
    sub: '间隔递增',
    activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100',
  },
  {
    status: 'skipped',
    emoji: '⏭️',
    title: '先跳过',
    sub: '暂不排复习',
    activeClass: 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-100',
  },
];

export const ProblemDrawer: React.FC<ProblemDrawerProps> = ({
  leetcodeId,
  progress,
  onClose,
  onSaveProgress,
}) => {
  const meta = leetcodeId ? PROBLEMS_MAP[leetcodeId] : null;

  const [selectedStatus, setSelectedStatus] = useState<LogStatus>('yellow');
  const [noteText, setNoteText] = useState('');
  const [cppCode, setCppCode] = useState('');
  const [codeExpanded, setCodeExpanded] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    if (!leetcodeId) return;
    const defaultStatus: LogStatus =
      progress && progress.status !== 'todo' ? progress.status : 'yellow';
    setSelectedStatus(defaultStatus);
    setNoteText(getCombinedNote(progress));
    setCppCode(progress?.cppCode ?? '');
    setCodeExpanded(false);
    setSavedToast(null);
  }, [leetcodeId, progress?.leetcodeId]);

  useEffect(() => {
    if (!leetcodeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [leetcodeId, onClose]);

  const carlSection = useMemo(
    () => (leetcodeId ? CARL_ROADMAP.find((s) => s.problemIds.includes(leetcodeId)) : undefined),
    [leetcodeId]
  );

  const hotSection = useMemo(
    () => (leetcodeId ? HOT100_ROADMAP.find((s) => s.problemIds.includes(leetcodeId)) : undefined),
    [leetcodeId]
  );

  if (!leetcodeId || !meta) return null;

  const currentStage = progress?.srsStage ?? 0;
  const previewSrs = computeNextReview(currentStage, selectedStatus, formatDateKey());
  const savedCodeLines = cppCode.trim() ? cppCode.trim().split('\n').length : 0;

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 2200);
  };

  const handleCommitAttempt = () => {
    const nowIso = new Date().toISOString();
    const todayKey = formatDateKey();
    const srs = computeNextReview(progress?.srsStage ?? 0, selectedStatus, todayKey);

    const newLog: PracticeLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: nowIso,
      status: selectedStatus,
    };

    const nextProgress: ProblemProgress = {
      leetcodeId: meta.id,
      status: selectedStatus,
      srsStage: srs.srsStage,
      nextReviewDate: srs.nextReviewDate,
      oneLiner: noteText,
      pitfalls: '',
      cppCode,
      mistakeTags: progress?.mistakeTags ?? [],
      logs: [newLog, ...(progress?.logs ?? [])],
      updatedAt: nowIso,
    };

    onSaveProgress(nextProgress);
    showToast(
      srs.nextReviewDate
        ? `打卡完成！下次复习：${srs.nextReviewDate}`
        : selectedStatus === 'green'
          ? '打卡完成！本题已进入长期掌握'
          : '已标记为先跳过'
    );
  };

  const handleSaveNotesOnly = () => {
    const nowIso = new Date().toISOString();
    const nextProgress: ProblemProgress = {
      leetcodeId: meta.id,
      status: progress?.status ?? 'todo',
      srsStage: progress?.srsStage ?? 0,
      nextReviewDate: progress?.nextReviewDate ?? null,
      oneLiner: noteText,
      pitfalls: '',
      cppCode,
      mistakeTags: progress?.mistakeTags ?? [],
      logs: progress?.logs ?? [],
      updatedAt: nowIso,
    };
    onSaveProgress(nextProgress);
    showToast('笔记已更新');
  };

  const handleDeleteLog = (logId: string) => {
    if (!progress) return;
    const remaining = progress.logs.filter((l) => l.id !== logId);
    const nextProgress: ProblemProgress = {
      ...progress,
      logs: remaining,
      status: remaining.length === 0 ? 'todo' : remaining[0].status,
      nextReviewDate: remaining.length === 0 ? null : progress.nextReviewDate,
      srsStage: remaining.length === 0 ? 0 : progress.srsStage,
      updatedAt: new Date().toISOString(),
    };
    onSaveProgress(nextProgress);
    showToast('已撤回该条记录');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-start justify-between gap-4 bg-slate-50/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                #{meta.id}
              </span>
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {meta.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap mt-2 text-xs">
              {carlSection && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                  代码随想录 · {carlSection.title}
                </span>
              )}
              {hotSection && (
                <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-100">
                  Hot 100 · {hotSection.title}
                </span>
              )}
              {CODETOP100_RANK_MAP[meta.id] && (
                <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-100">
                  CodeTop · TOP {CODETOP100_RANK_MAP[meta.id]}
                </span>
              )}
              {progress && progress.status !== 'todo' && (
                <span className="text-slate-500">
                  {getSrsStageLabel(progress.srsStage, progress.nextReviewDate)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <button
                type="button"
                onClick={() => void openExternalUrl(getLeetCodeUrl(meta))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" /> 力扣原题
              </button>
              {carlSection && (
                <button
                  type="button"
                  onClick={() => void openExternalUrl(getCarlArticleUrl(meta))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> 代码随想录讲解
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {savedToast && (
          <div className="mx-6 mt-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedToast}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* 10-Second Check-in & Unified Note */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                这次做得怎么样？（第 {(progress?.logs.length ?? 0) + 1} 刷）
              </h3>
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                {previewSrs.nextReviewDate
                  ? `下次复习：${previewSrs.nextReviewDate}`
                  : selectedStatus === 'green'
                    ? '将长期掌握'
                    : '暂不排复习'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LOG_STATUS_OPTIONS.map((opt) => {
                const active = selectedStatus === opt.status;
                return (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setSelectedStatus(opt.status)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? opt.activeClass
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="text-sm font-semibold">
                      {opt.emoji} {opt.title}
                    </div>
                    <div className="text-[11px] opacity-75 mt-0.5">{opt.sub}</div>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                核心思路 / 避坑笔记（第一行会作为复习时的“偷看提示”）
              </label>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={4}
                placeholder={'用大白话写下最关键的一两句话，例如：\n左闭右闭 while(left <= right)，防止溢出写 left + (right - left) / 2'}
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400 resize-y"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCommitAttempt}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition"
              >
                <Check className="w-4 h-4" /> 保存并打卡（第 {(progress?.logs.length ?? 0) + 1} 刷）
              </button>
              <button
                type="button"
                onClick={handleSaveNotesOnly}
                title="只修改文字或代码，不增加刷题次数"
                className="px-3 py-2.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition shrink-0"
              >
                仅更新笔记
              </button>
            </div>
          </section>

          {/* Collapsible Optional C++ Code */}
          <section className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setCodeExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-left transition"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                {codeExpanded ? (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
                <Code2 className="w-4 h-4 text-sky-600" />
                <span>
                  {savedCodeLines > 0
                    ? `C++ 模板/AC 代码（已保存 ${savedCodeLines} 行）`
                    : '保存 C++ 代码（可选，力扣已自动保存提交记录）'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {codeExpanded ? '收起' : '展开'}
              </span>
            </button>

            {codeExpanded && (
              <div className="mt-3">
                <CppCodeViewer code={cppCode} onChange={setCppCode} />
              </div>
            )}
          </section>

          {/* Compact History Timeline */}
          {progress && progress.logs.length > 0 && (
            <section className="border-t border-slate-100 pt-4 space-y-2.5 pb-4">
              <h3 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                打卡记录（共 {progress.logs.length} 次）
              </h3>
              <div className="space-y-1.5">
                {progress.logs.map((log, idx) => {
                  const stMeta = STATUS_META[log.status];
                  const passNum = progress.logs.length - idx;
                  const dt = new Date(log.date);
                  const dateLabel = `${formatDateKey(dt)} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

                  return (
                    <div
                      key={log.id}
                      className="px-3 py-2 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-700">
                          第 {passNum} 刷
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] border ${stMeta.badgeClass}`}
                        >
                          {stMeta.label}
                        </span>
                        <span className="text-[11px] text-slate-400">{dateLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        title="撤回此条记录"
                        className="p-1 text-slate-300 hover:text-rose-500 transition shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
