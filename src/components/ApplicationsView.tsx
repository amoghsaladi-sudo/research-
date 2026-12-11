import React, { useMemo, useState } from 'react';
import { LayoutGrid, Plus, Search, Table as TableIcon } from 'lucide-react';
import type {
  ActiveTab,
  ApplicationPriority,
  ApplicationStatus,
  ResearchApplication,
} from '../types/tracker';
import {
  calculateDaysRemaining,
  computeChecklistProgress,
  filterTrackedApplications,
  formatDeadlineUrgency,
  formatDisplayDate,
} from '../utils/trackerLogic';

interface ApplicationsViewProps {
  applications: ResearchApplication[];
  externalSearch?: string;
  onSelectApplication: (appId: string) => void;
  onUpdateStatus: (
    appId: string,
    status: ApplicationStatus,
    priority?: ApplicationPriority
  ) => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  onOpenAddModal: () => void;
}

const ALL_STATUSES: ApplicationStatus[] = [
  'Researching',
  'In Progress',
  'Submitted',
  'Interview',
  'Accepted',
  'Waitlisted',
  'Declined',
];

const ALL_PRIORITIES: ApplicationPriority[] = ['Reach', 'Target', 'Safety'];

const BOARD_COLUMNS: { title: string; statuses: ApplicationStatus[] }[] = [
  { title: 'Researching', statuses: ['Researching'] },
  { title: 'In Progress', statuses: ['In Progress'] },
  { title: 'Submitted', statuses: ['Submitted'] },
  { title: 'Interview', statuses: ['Interview'] },
  { title: 'Decisions', statuses: ['Accepted', 'Waitlisted', 'Declined'] },
];

export function ApplicationsView({
  applications,
  externalSearch = '',
  onSelectApplication,
  onUpdateStatus,
  onNavigate,
  onOpenAddModal,
}: ApplicationsViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | ApplicationPriority>('All');
  const [sortBy, setSortBy] = useState<'deadline' | 'readiness' | 'name'>('deadline');

  const effectiveSearch = search.trim() ? search : externalSearch;

  const filtered = useMemo(
    () =>
      filterTrackedApplications(applications, {
        search: effectiveSearch,
        status: statusFilter,
        priority: priorityFilter,
        sortBy,
      }),
    [applications, effectiveSearch, statusFilter, priorityFilter, sortBy]
  );

  const urgencyColor = (tone: 'overdue' | 'urgent' | 'soon' | 'normal') => {
    if (tone === 'overdue' || tone === 'urgent') return 'text-[#DC2626] font-semibold';
    if (tone === 'soon') return 'text-[#D97706] font-semibold';
    return 'text-slate-500';
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <section
        aria-label="Application tracker controls"
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <label htmlFor="apps-search" className="sr-only">
              Search tracked applications
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="apps-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tracked programs..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | ApplicationStatus)
            }
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="All">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'All' | ApplicationPriority)
            }
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="All">All Priorities</option>
            {ALL_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort applications"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'deadline' | 'readiness' | 'name')
            }
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="deadline">Sort: Deadline</option>
            <option value="readiness">Sort: Readiness</option>
            <option value="name">Sort: Program Name</option>
          </select>
        </div>

        {/* Table / Board Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'board'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
        </div>
      </section>

      {/* Empty State */}
      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Your application list is empty
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Add programs from the curated summer research directory or log a custom university lab outreach entry.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('directory')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Browse Program Directory
            </button>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Program</span>
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            No applications match your current filters
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setPriorityFilter('All');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* High-Density SaaS Table View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Program & Institution</th>
                  <th className="py-3 px-4">Target Lab / PI</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Checklist</th>
                  <th className="py-3 px-4 text-right">Deadline</th>
                  <th className="py-3 px-5 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((app) => {
                  const progress = computeChecklistProgress(app.checklist);
                  const days = calculateDaysRemaining(app.deadline);
                  const urgency = formatDeadlineUrgency(days);
                  const isClosed = ['Submitted', 'Interview', 'Accepted', 'Waitlisted', 'Declined'].includes(
                    app.status
                  );

                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => onSelectApplication(app.id)}
                          className="font-semibold text-slate-900 hover:text-[#2563EB] text-left block"
                        >
                          {app.programName}
                        </button>
                        <p className="text-xs text-slate-500">
                          {app.institution} · {app.field}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {app.targetLabOrPI || 'Not specified'}
                      </td>

                      <td className="py-3 px-4">
                        <select
                          aria-label={`Status for ${app.programName}`}
                          value={app.status}
                          onChange={(e) =>
                            void onUpdateStatus(
                              app.id,
                              e.target.value as ApplicationStatus,
                              app.priority
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          aria-label={`Priority for ${app.programName}`}
                          value={app.priority}
                          onChange={(e) =>
                            void onUpdateStatus(
                              app.id,
                              app.status,
                              e.target.value as ApplicationPriority
                            )
                          }
                          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        >
                          {ALL_PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 min-w-[110px]">
                          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#2563EB] rounded-full"
                              style={{ width: `${progress.percent}%` }}
                            />
                          </div>
                          <span className="font-mono-tabular text-xs text-slate-600 w-9 text-right">
                            {progress.completed}/{progress.total}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <p className="font-mono-tabular text-xs text-slate-800">
                          {formatDisplayDate(app.deadline)}
                        </p>
                        {!isClosed && (
                          <p className={`font-mono-tabular text-xs ${urgencyColor(urgency.tone)}`}>
                            {urgency.label}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectApplication(app.id)}
                          className="px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#2563EB]/10 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Kanban Board View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {BOARD_COLUMNS.map((col) => {
            const colApps = filtered.filter((a) => col.statuses.includes(a.status));
            return (
              <section
                key={col.title}
                aria-label={`${col.title} column`}
                className="bg-slate-100 border border-slate-200 rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-display text-xs font-semibold text-slate-800">
                    {col.title}
                  </h3>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {colApps.length}
                  </span>
                </div>

                {colApps.length === 0 ? (
                  <p className="text-xs text-slate-400 px-1 py-6 text-center">
                    No programs
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {colApps.map((app) => {
                      const progress = computeChecklistProgress(app.checklist);
                      const days = calculateDaysRemaining(app.deadline);
                      const urgency = formatDeadlineUrgency(days);
                      return (
                        <article
                          key={app.id}
                          className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5"
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectApplication(app.id)}
                              className="text-sm font-semibold text-slate-900 hover:text-[#2563EB] text-left leading-snug"
                            >
                              {app.programName}
                            </button>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              {app.institution}
                            </p>
                          </div>

                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>{app.priority}</span>
                            <span className="font-mono-tabular">
                              {progress.completed}/{progress.total} tasks
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-100 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-400">Deadline</span>
                              <span
                                className={`font-mono-tabular whitespace-nowrap ${urgencyColor(
                                  urgency.tone
                                )}`}
                              >
                                {formatDisplayDate(app.deadline)}
                              </span>
                            </div>

                            <select
                              aria-label={`Change stage for ${app.programName}`}
                              value={app.status}
                              onChange={(e) =>
                                void onUpdateStatus(
                                  app.id,
                                  e.target.value as ApplicationStatus,
                                  app.priority
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            >
                              {ALL_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
