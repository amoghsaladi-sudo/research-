import React, { useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import morningBannerSrc from '../assets/images/dashboard_morning_banner_1797030058640.jpg';
import type {
  ActiveTab,
  PlannerTask,
  ResearchApplication,
  UserProfile,
} from '../types/tracker';
import {
  calculateDaysRemaining,
  computeChecklistProgress,
  formatDisplayDate,
  formatFullTodayHeader,
  formatRelativeDaysLabel,
  formatShortMonthDay,
  getTodayTasks,
  type TodayTaskItem,
} from '../utils/trackerLogic';

interface OverviewViewProps {
  profile: UserProfile | null;
  applications: ResearchApplication[];
  plannerTasks: PlannerTask[];
  onNavigate: (tab: ActiveTab) => void;
  onSelectApplication: (appId: string) => void;
  onOpenAddModal: () => void;
  onOpenAddDeadlineModal: () => void;
  onToggleTodayTask: (item: TodayTaskItem) => Promise<void>;
}

const MORNING_BANNER_SRC = morningBannerSrc;

export function OverviewView({
  profile,
  applications,
  plannerTasks,
  onNavigate,
  onSelectApplication,
  onOpenAddModal,
  onOpenAddDeadlineModal,
  onToggleTodayTask,
}: OverviewViewProps) {
  const [bannerError, setBannerError] = useState(false);

  const firstName =
    (profile?.displayName || 'Researcher').trim().split(/\s+/)[0] || 'Researcher';
  const todayLabel = formatFullTodayHeader();

  const todayTasks = getTodayTasks(applications, plannerTasks);
  const completedTodayCount = todayTasks.filter((t) => t.done).length;

  // Upcoming deadlines combines active applications + incomplete planner tasks
  const upcomingItems = [
    ...applications
      .filter(
        (app) =>
          !['Submitted', 'Accepted', 'Waitlisted', 'Declined'].includes(
            app.status
          )
      )
      .map((app) => ({
        id: `app-${app.id}`,
        date: app.deadline,
        title: app.programName,
        subtitle: app.institution,
        applicationId: app.id,
      })),
    ...plannerTasks
      .filter((t) => !t.done && calculateDaysRemaining(t.dueDate) >= 0)
      .map((t) => ({
        id: `task-${t.id}`,
        date: t.dueDate,
        title: t.title,
        subtitle: t.programName || t.category,
        applicationId: t.applicationId,
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Sunlit Morning Greeting Hero */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200/80 bg-[#FDFBF7] min-h-[168px] flex items-center">
        {!bannerError ? (
          <img
            src={MORNING_BANNER_SRC}
            alt="Sunlit hills and scholarly capybara illustration"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#F5FAFF] to-[#E0F2FE]" />
        )}

        <div className="relative z-10 px-6 sm:px-10 py-8 max-w-xl">
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            {todayLabel}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1 text-slate-900">
            Good morning,
            <span className="block text-slate-400 font-semibold">{firstName}</span>
          </h1>
        </div>
      </section>

      {/* Main 2-Column Workspace: Left "Your applications", Right "Today" & "Upcoming deadlines" */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Your applications */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              Your applications
            </h2>
            {applications.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('applications')}
                className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                View all ({applications.length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {applications.map((app) => {
              const progress = computeChecklistProgress(app.checklist);
              const days = calculateDaysRemaining(app.deadline);
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onSelectApplication(app.id)}
                  className="bg-white border border-slate-200 hover:border-[#2563EB]/60 rounded-2xl p-5 text-left transition-colors flex flex-col justify-between gap-4 min-h-[144px]"
                >
                  <div className="space-y-1 w-full">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{app.field}</span>
                      <span className="font-mono-tabular whitespace-nowrap shrink-0">
                        {formatDisplayDate(app.deadline)}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 leading-snug line-clamp-2">
                      {app.programName}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {app.institution}
                    </p>
                  </div>

                  <div className="w-full space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {app.status} · {app.priority}
                      </span>
                      <span className="font-mono-tabular text-slate-700 font-medium">
                        {progress.completed}/{progress.total} reqs
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] rounded-full transition-all"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    {days >= 0 && days <= 14 && app.status !== 'Submitted' && (
                      <p className="font-mono-tabular text-[11px] font-semibold text-[#D97706]">
                        Due {formatRelativeDaysLabel(days)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}

            {/* Add application dashed card matching Appybara */}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-400 rounded-2xl p-6 flex flex-col items-center justify-center gap-2.5 min-h-[144px] transition-colors cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-slate-200/80 text-slate-600 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
                Add application
              </span>
            </button>
          </div>
        </div>

        {/* Right Column: Today & Upcoming deadlines widgets */}
        <div className="lg:col-span-5 space-y-5">
          {/* Today Widget */}
          <section
            aria-label="Today tasks"
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full border-2 border-[#D97706]/50 border-t-[#D97706]"
                />
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Today
                </h2>
                <span className="font-mono-tabular text-xs text-slate-400">
                  {completedTodayCount}/{todayTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap"
              >
                Open planner
              </button>
            </div>

            {todayTasks.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Add an application or deadline to populate your daily checklist.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {todayTasks.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 group"
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => void onToggleTodayTask(item)}
                        className="w-4 h-4 rounded border-slate-300 accent-[#2563EB] cursor-pointer shrink-0"
                      />
                      <span
                        className={`text-sm truncate ${
                          item.done
                            ? 'line-through text-slate-400'
                            : 'text-slate-700'
                        }`}
                      >
                        {item.label}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        item.applicationId
                          ? onSelectApplication(item.applicationId)
                          : onNavigate('planner')
                      }
                      aria-label={`Open ${item.label}`}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded shrink-0"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming Deadlines Widget */}
          <section
            aria-label="Upcoming deadlines"
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Upcoming deadlines
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenAddDeadlineModal}
                  aria-label="Add deadline"
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  View planner
                </button>
              </div>
            </div>

            {upcomingItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No upcoming deadlines scheduled yet.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingItems.map((item) => {
                  const dateParts = formatShortMonthDay(item.date);
                  const days = calculateDaysRemaining(item.date);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        item.applicationId
                          ? onSelectApplication(item.applicationId)
                          : onNavigate('planner')
                      }
                      className="w-full flex items-center gap-3.5 text-left hover:bg-slate-50 p-1.5 -mx-1.5 rounded-xl transition-colors"
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold leading-none tracking-wide">
                          {dateParts.monthUpper}
                        </span>
                        <span className="font-mono-tabular text-sm font-bold leading-tight mt-0.5">
                          {dateParts.dayNumber}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatRelativeDaysLabel(days)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
