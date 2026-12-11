import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  DollarSign,
  FileText,
  Filter,
  Flag,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  ActiveTab,
  PlannerTask,
  PlannerTaskCategory,
  Recommender,
  ResearchApplication,
} from '../types/tracker';
import {
  buildPlannerTimeline,
  formatCompactTodayDate,
  formatRelativeDaysLabel,
  formatShortMonthDay,
  getTodayIsoDate,
  type PlannerTimelineEntry,
} from '../utils/trackerLogic';

interface DeadlinesViewProps {
  applications: ResearchApplication[];
  recommenders: Recommender[];
  plannerTasks: PlannerTask[];
  onNavigate: (tab: ActiveTab) => void;
  onSelectApplication: (appId: string) => void;
  onToggleTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onOpenAddDeadlineModal: () => void;
  onSuggestTasks: () => Promise<unknown>;
}

function CategoryIcon({ category }: { category: PlannerTaskCategory }) {
  if (category === 'Recommender') {
    return <User className="w-4 h-4 text-slate-600" />;
  }
  if (category === 'Financial aid') {
    return <DollarSign className="w-4 h-4 text-slate-600" />;
  }
  if (category === 'Essay' || category === 'Transcript') {
    return <FileText className="w-4 h-4 text-slate-600" />;
  }
  return <Flag className="w-4 h-4 text-slate-600" />;
}

function CountdownRing({ days }: { days: number }) {
  const capped = Math.max(0, Math.min(180, days));
  const progress = Math.max(0.08, 1 - capped / 180);
  const radius = 12;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
      <svg className="w-8 h-8 -rotate-90" viewBox="0 0 32 32" aria-hidden="true">
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2.5"
        />
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="font-mono-tabular text-[10px] font-bold text-slate-700 absolute">
        {days}
      </span>
    </div>
  );
}

export function DeadlinesView({
  applications,
  recommenders,
  plannerTasks,
  onNavigate,
  onSelectApplication,
  onToggleTask,
  onDeleteTask,
  onOpenAddDeadlineModal,
  onSuggestTasks,
}: DeadlinesViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'overdue'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const todayIso = getTodayIsoDate();
  const todayCompact = formatCompactTodayDate(todayIso);

  const entries = useMemo(() => {
    const all = buildPlannerTimeline(
      applications,
      recommenders,
      plannerTasks,
      todayIso
    );
    if (filterMode === 'active') return all.filter((e) => !e.done);
    if (filterMode === 'overdue') return all.filter((e) => e.isOverdue);
    return all;
  }, [applications, recommenders, plannerTasks, todayIso, filterMode]);

  const pastEntries = entries.filter((e) => e.date < todayIso);
  const upcomingEntries = entries.filter((e) => e.date >= todayIso);

  const handleSuggest = async () => {
    setSuggesting(true);
    try {
      await onSuggestTasks();
    } finally {
      setSuggesting(false);
    }
  };

  const renderTimelineRow = (entry: PlannerTimelineEntry, idx: number, list: PlannerTimelineEntry[]) => {
    const parts = formatShortMonthDay(entry.date);
    const prevSameDate = idx > 0 && list[idx - 1].date === entry.date;

    const leftSubLabel = entry.isOverdue
      ? 'Overdue'
      : entry.daysDelta < 0
      ? 'Passed'
      : entry.daysDelta === 0
      ? 'Today'
      : parts.weekday;

    return (
      <div key={entry.id} className="flex items-stretch gap-3 sm:gap-5">
        {/* Date Column */}
        <div className="w-20 sm:w-24 shrink-0 text-right pt-3">
          {!prevSameDate && (
            <>
              <p
                className={`font-display text-sm font-semibold tabular-nums ${
                  entry.isOverdue ? 'text-[#DC2626]' : 'text-slate-900'
                }`}
              >
                {parts.monthDay}
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  entry.isOverdue ? 'text-[#DC2626]' : 'text-slate-400'
                }`}
              >
                {leftSubLabel}
              </p>
            </>
          )}
        </div>

        {/* Vertical Timeline Rail & Node */}
        <div className="relative flex flex-col items-center w-5 shrink-0">
          <div className="w-px bg-slate-200 flex-1" />
          {!prevSameDate && (
            <span
              className={`absolute top-4 w-2.5 h-2.5 rounded-full border-2 border-white ${
                entry.isOverdue ? 'bg-[#EF4444]' : 'bg-slate-300'
              }`}
            />
          )}
        </div>

        {/* Card Content */}
        <div className="flex-1 pb-3 min-w-0">
          <div
            className={`bg-white rounded-xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-colors hover:bg-slate-50/70 ${
              entry.isOverdue
                ? 'border-[#FCA5A5]'
                : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {entry.source === 'task' && entry.taskId ? (
                <input
                  type="checkbox"
                  aria-label={`Mark "${entry.title}" complete`}
                  checked={entry.done}
                  onChange={() => void onToggleTask(entry.taskId!)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#2563EB] cursor-pointer shrink-0"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full mx-1 shrink-0 ${
                    entry.done ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
              )}

              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                <CategoryIcon category={entry.category} />
              </div>

              <div className="min-w-0">
                {entry.applicationId ? (
                  <button
                    type="button"
                    onClick={() => onSelectApplication(entry.applicationId!)}
                    className={`text-sm font-semibold text-left truncate block max-w-full hover:text-[#2563EB] ${
                      entry.done
                        ? 'line-through text-slate-400'
                        : 'text-slate-900'
                    }`}
                  >
                    {entry.title}
                  </button>
                ) : (
                  <p
                    className={`text-sm font-semibold truncate ${
                      entry.done
                        ? 'line-through text-slate-400'
                        : 'text-slate-900'
                    }`}
                  >
                    {entry.title}
                  </p>
                )}
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {entry.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {entry.isOverdue ? (
                <span className="font-mono-tabular text-xs font-medium text-[#DC2626] whitespace-nowrap">
                  {formatRelativeDaysLabel(entry.daysDelta)}
                </span>
              ) : entry.daysDelta < 0 ? (
                <span className="font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                  {formatRelativeDaysLabel(entry.daysDelta)}
                </span>
              ) : (
                <CountdownRing days={entry.daysDelta} />
              )}

              {entry.source === 'task' && entry.taskId && (
                <button
                  type="button"
                  onClick={() => void onDeleteTask(entry.taskId!)}
                  aria-label={`Delete task "${entry.title}"`}
                  className="p-1 text-slate-300 hover:text-[#DC2626] rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              {entry.applicationId && (
                <button
                  type="button"
                  onClick={() => onSelectApplication(entry.applicationId!)}
                  aria-label={`Open ${entry.title}`}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Planner Top Header matching Screenshot 1 */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Back to dashboard"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-700" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              Planner
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-label="Filter planner tasks"
            className={`p-2 rounded-lg border transition-colors ${
              showFilters || filterMode !== 'all'
                ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAddDeadlineModal}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add deadline</span>
          </button>

          <button
            type="button"
            disabled={suggesting}
            onClick={() => void handleSuggest()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{suggesting ? 'Adding...' : 'Suggest tasks'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar when toggled */}
      {showFilters && (
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2 w-fit">
          {(
            [
              { id: 'all', label: 'All milestones' },
              { id: 'active', label: 'Incomplete only' },
              { id: 'overdue', label: 'Overdue only' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterMode(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filterMode === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Chronological Vertical Timeline */}
      {entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="font-display text-base font-bold text-slate-900">
            Your planner timeline is clear
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Add summer program applications or click &ldquo;Add deadline&rdquo; to track submission dates, recommendation letters, and essay milestones.
          </p>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto pt-2">
          {/* Past / Overdue Items */}
          {pastEntries.map((entry, idx) =>
            renderTimelineRow(entry, idx, pastEntries)
          )}

          {/* Today Blue Marker Row */}
          <div className="flex items-center gap-3 sm:gap-5 py-3">
            <div className="w-20 sm:w-24 shrink-0 text-right">
              <p className="font-display text-sm font-bold text-[#2563EB]">
                Today
              </p>
              <p className="text-xs text-slate-500">{todayCompact}</p>
            </div>
            <div className="relative flex flex-col items-center justify-center w-5 shrink-0">
              <span className="w-4 h-4 rounded-full bg-[#2563EB]/20 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
              </span>
            </div>
            <div className="flex-1 h-px bg-slate-100" />
          </div>

          {/* Upcoming Items */}
          {upcomingEntries.map((entry, idx) =>
            renderTimelineRow(entry, idx, upcomingEntries)
          )}
        </div>
      )}
    </div>
  );
}
