import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink, Plus, Search } from 'lucide-react';
import { DIRECTORY_PROGRAMS, RESEARCH_FIELDS } from '../data/programs';
import type {
  DirectoryProgram,
  FundingCategory,
  ResearchApplication,
  StudentLevel,
} from '../types/tracker';
import {
  calculateDaysRemaining,
  filterDirectoryPrograms,
  formatDeadlineUrgency,
  formatDisplayDate,
} from '../utils/trackerLogic';

interface DirectoryViewProps {
  applications: ResearchApplication[];
  externalSearch?: string;
  onTrackProgram: (program: DirectoryProgram) => Promise<unknown>;
  onOpenApplication: (appId: string) => void;
}

export function DirectoryView({
  applications,
  externalSearch = '',
  onTrackProgram,
  onOpenApplication,
}: DirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [field, setField] = useState<string>('All');
  const [level, setLevel] = useState<'All' | StudentLevel>('All');
  const [funding, setFunding] = useState<'All' | FundingCategory>('All');
  const [sortBy, setSortBy] = useState<'deadline' | 'name' | 'institution'>('deadline');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const effectiveSearch = search.trim() ? search : externalSearch;

  const filteredPrograms = useMemo(
    () =>
      filterDirectoryPrograms(DIRECTORY_PROGRAMS, {
        search: effectiveSearch,
        field,
        level,
        funding,
        sortBy,
      }),
    [effectiveSearch, field, level, funding, sortBy]
  );

  const trackedByDirectoryId = useMemo(() => {
    const map = new Map<string, ResearchApplication>();
    for (const app of applications) {
      if (app.directoryProgramId) {
        map.set(app.directoryProgramId, app);
      }
    }
    return map;
  }, [applications]);

  const handleTrack = async (program: DirectoryProgram) => {
    setPendingId(program.id);
    try {
      await onTrackProgram(program);
    } finally {
      setPendingId(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setField('All');
    setLevel('All');
    setFunding('All');
    setSortBy('deadline');
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section
        aria-label="Directory filters"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="directory-search" className="sr-only">
              Search research programs
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="directory-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by program, university, city, or topic..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="directory-field" className="sr-only">
              Filter by research field
            </label>
            <select
              id="directory-field"
              value={field}
              onChange={(e) => setField(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            >
              <option value="All">All Research Fields</option>
              {RESEARCH_FIELDS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="directory-sort" className="sr-only">
              Sort programs
            </label>
            <select
              id="directory-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'deadline' | 'name' | 'institution')
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            >
              <option value="deadline">Sort: Soonest Deadline</option>
              <option value="name">Sort: Program Name</option>
              <option value="institution">Sort: Institution</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'High School', 'Undergraduate'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    level === lvl
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Paid Stipend', 'Free', 'Tuition / Aid'] as const).map(
                (fund) => (
                  <button
                    key={fund}
                    type="button"
                    onClick={() => setFunding(fund)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      funding === fund
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fund === 'All' ? 'All Funding' : fund}
                  </button>
                )
              )}
            </div>
          </div>

          <p className="font-mono-tabular text-xs text-slate-500">
            Showing {filteredPrograms.length} of {DIRECTORY_PROGRAMS.length} programs
          </p>
        </div>
      </section>

      {/* Results Grid or Empty State */}
      {filteredPrograms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No matching programs found
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing your search query or switching level and funding filters to see more curated programs.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredPrograms.map((program) => {
            const trackedApp = trackedByDirectoryId.get(program.id);
            const isExpanded = expandedId === program.id;
            const days = calculateDaysRemaining(program.deadline);
            const urgency = formatDeadlineUrgency(days);

            return (
              <article
                key={program.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  {/* Quiet metadata kicker — unboxed text with typographic separators */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium text-slate-700">{program.field}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.format}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.location}</span>
                    </div>
                    <span
                      className={`font-mono-tabular whitespace-nowrap shrink-0 ${
                        urgency.tone === 'urgent' || urgency.tone === 'overdue'
                          ? 'text-[#DC2626] font-semibold'
                          : urgency.tone === 'soon'
                          ? 'text-[#D97706] font-semibold'
                          : 'text-slate-600'
                      }`}
                    >
                      Due {formatDisplayDate(program.deadline)} ({urgency.label})
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {program.name}
                    </h3>
                    <p className="text-sm font-medium text-slate-600 mt-0.5">
                      {program.institution}
                    </p>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {program.description}
                  </p>

                  <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-100">
                    <div className="pt-2">
                      <span className="text-slate-400">Funding: </span>
                      <span className="font-medium text-slate-800">{program.stipendOrCost}</span>
                    </div>
                    <div className="pt-2">
                      <span className="text-slate-400">Dates: </span>
                      <span className="font-medium text-slate-800 tabular-nums">
                        {program.programDates}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400">Selectivity: </span>
                      <span className="text-slate-700">{program.selectivity}</span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Required Application Materials
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-600 list-disc list-inside">
                          {program.requiredMaterials.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      {program.suggestedEssays.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Included Essay Templates ({program.suggestedEssays.length})
                          </p>
                          <ul className="mt-1.5 space-y-1.5 text-xs text-slate-600">
                            {program.suggestedEssays.map((e) => (
                              <li key={e.title}>
                                <span className="font-medium text-slate-800">{e.title}</span>{' '}
                                <span className="font-mono-tabular text-slate-400">
                                  ({e.wordLimit} words)
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : program.id)
                      }
                      className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Requirements'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <a
                      href={program.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
                    >
                      <span>Official Site</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {trackedApp ? (
                    <button
                      type="button"
                      onClick={() => onOpenApplication(trackedApp.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2563EB] bg-[#2563EB]/10 hover:bg-[#2563EB]/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Tracked · Open</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={pendingId === program.id}
                      onClick={() => void handleTrack(program)}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {pendingId === program.id ? 'Adding...' : 'Track Program'}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
