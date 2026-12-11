import type {
  ApplicationPriority,
  ApplicationStatus,
  ChecklistItem,
  CustomProgramFormInput,
  DirectoryProgram,
  EssayDraft,
  FundingCategory,
  PlannerTask,
  PlannerTaskCategory,
  Recommender,
  RequirementToggleOption,
  ResearchApplication,
  StudentLevel,
} from '../types/tracker';

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoDate(baseIso: string, daysDelta: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  if (!y || !m || !d) return baseIso;
  const dt = new Date(Date.UTC(y, m - 1, d + daysDelta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function calculateDaysRemaining(
  deadlineIso: string,
  referenceIso: string = getTodayIsoDate()
): number {
  const [dy, dm, dd] = deadlineIso.split('-').map(Number);
  const [ry, rm, rd] = referenceIso.split('-').map(Number);
  if (!dy || !dm || !dd || !ry || !rm || !rd) return 0;
  const deadlineUtc = Date.UTC(dy, dm - 1, dd);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((deadlineUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export function formatDeadlineUrgency(daysRemaining: number): {
  label: string;
  tone: 'overdue' | 'urgent' | 'soon' | 'normal';
} {
  if (daysRemaining < 0) {
    const abs = Math.abs(daysRemaining);
    return {
      label: `${abs}d overdue`,
      tone: 'overdue',
    };
  }
  if (daysRemaining === 0) {
    return { label: 'Due today', tone: 'urgent' };
  }
  if (daysRemaining <= 7) {
    return { label: `${daysRemaining}d left`, tone: 'urgent' };
  }
  if (daysRemaining <= 21) {
    return { label: `${daysRemaining}d left`, tone: 'soon' };
  }
  return { label: `${daysRemaining}d left`, tone: 'normal' };
}

export function formatRelativeDaysLabel(daysRemaining: number): string {
  if (daysRemaining === 0) return 'Today';
  if (daysRemaining < 0) {
    const abs = Math.abs(daysRemaining);
    return `${abs} ${abs === 1 ? 'day' : 'days'} ago`;
  }
  if (daysRemaining < 45) {
    return `in ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}`;
  }
  const months = Math.round(daysRemaining / 30);
  return `in ${months} ${months === 1 ? 'month' : 'months'}`;
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortMonthDay(isoDate: string): {
  monthShort: string;
  monthUpper: string;
  dayNumber: string;
  weekday: string;
  monthDay: string;
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) {
    return {
      monthShort: 'TBD',
      monthUpper: 'TBD',
      dayNumber: '--',
      weekday: '',
      monthDay: isoDate,
    };
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  const monthShort = date.toLocaleDateString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  });
  const weekday = date.toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  });
  return {
    monthShort,
    monthUpper: monthShort.toUpperCase(),
    dayNumber: String(d),
    weekday,
    monthDay: `${monthShort} ${d}`,
  };
}

export function formatFullTodayHeader(isoDate: string = getTodayIsoDate()): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatCompactTodayDate(isoDate: string = getTodayIsoDate()): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function computeChecklistProgress(checklist: ChecklistItem[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = checklist.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }
  const completed = checklist.filter((item) => item.done).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const DEFAULT_REQUIREMENT_OPTIONS: RequirementToggleOption[] = [
  {
    key: 'rec-letters',
    label: 'Recommendation Letters',
    category: 'Recommender',
    enabled: true,
    detail: '2 teacher/mentor letters',
  },
  {
    key: 'personal-statement',
    label: 'Personal Statement / Essays',
    category: 'Essay',
    enabled: true,
    detail: 'Written response prompts',
  },
  {
    key: 'transcript',
    label: 'Official / Unofficial Transcript',
    category: 'Transcript',
    enabled: true,
    detail: 'Academic grades PDF',
  },
  {
    key: 'resume',
    label: 'Resume / CV',
    category: 'Application',
    enabled: true,
    detail: 'Activities & lab experience',
  },
  {
    key: 'test-scores',
    label: 'Test Scores (PSAT / SAT / ACT / AP)',
    category: 'Application',
    enabled: false,
    detail: 'Optional score report',
  },
  {
    key: 'research-proposal',
    label: 'Research Proposal / Problem Set',
    category: 'Essay',
    enabled: false,
    detail: 'Technical project plan',
  },
  {
    key: 'interview',
    label: 'Program Interview',
    category: 'Milestone',
    enabled: false,
    detail: 'Faculty or admissions call',
  },
  {
    key: 'financial-aid',
    label: 'Financial Aid / Fee Waiver Form',
    category: 'Financial aid',
    enabled: false,
    detail: 'Need-based aid docs',
  },
];

export function buildChecklistFromRequirements(
  options: RequirementToggleOption[],
  customLabels: string[] = []
): ChecklistItem[] {
  const enabledItems: ChecklistItem[] = options
    .filter((opt) => opt.enabled)
    .map((opt, idx) => ({
      id: `req-${opt.key}-${idx + 1}`,
      label: opt.detail ? `${opt.label} (${opt.detail})` : opt.label,
      done: false,
      category: opt.category,
    }));

  const customItems: ChecklistItem[] = customLabels
    .map((label) => label.trim())
    .filter(Boolean)
    .map((label, idx) => ({
      id: `req-custom-${idx + 1}`,
      label: label.slice(0, 160),
      done: false,
      category: 'Application',
    }));

  return [...enabledItems, ...customItems].slice(0, 25);
}

export interface DirectoryFilters {
  search: string;
  field: string;
  level: 'All' | StudentLevel;
  funding: 'All' | FundingCategory;
  sortBy: 'deadline' | 'name' | 'institution';
}

export function filterDirectoryPrograms(
  programs: DirectoryProgram[],
  filters: DirectoryFilters
): DirectoryProgram[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = programs.filter((program) => {
    if (filters.field !== 'All' && program.field !== filters.field) {
      return false;
    }
    if (
      filters.level !== 'All' &&
      program.level !== filters.level &&
      program.level !== 'Both'
    ) {
      return false;
    }
    if (
      filters.funding !== 'All' &&
      program.fundingCategory !== filters.funding
    ) {
      return false;
    }
    if (q) {
      const haystack = [
        program.name,
        program.shortName,
        program.institution,
        program.field,
        program.location,
        program.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'deadline') {
      return a.deadline.localeCompare(b.deadline);
    }
    if (filters.sortBy === 'institution') {
      return a.institution.localeCompare(b.institution);
    }
    return a.name.localeCompare(b.name);
  });
}

export interface ApplicationFilters {
  search: string;
  status: 'All' | ApplicationStatus;
  priority: 'All' | ApplicationPriority;
  sortBy: 'deadline' | 'readiness' | 'name';
}

export function filterTrackedApplications(
  apps: ResearchApplication[],
  filters: ApplicationFilters
): ResearchApplication[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = apps.filter((app) => {
    if (filters.status !== 'All' && app.status !== filters.status) {
      return false;
    }
    if (filters.priority !== 'All' && app.priority !== filters.priority) {
      return false;
    }
    if (q) {
      const haystack = [
        app.programName,
        app.institution,
        app.field,
        app.targetLabOrPI,
        app.location,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'deadline') {
      return a.deadline.localeCompare(b.deadline);
    }
    if (filters.sortBy === 'readiness') {
      return (
        computeChecklistProgress(b.checklist).percent -
        computeChecklistProgress(a.checklist).percent
      );
    }
    return a.programName.localeCompare(b.programName);
  });
}

export function computeDashboardMetrics(
  apps: ResearchApplication[],
  essays: EssayDraft[],
  recommenders: Recommender[],
  referenceIso: string = getTodayIsoDate()
) {
  const totalTracked = apps.length;
  const activeApps = apps.filter(
    (app) => !['Submitted', 'Interview', 'Accepted', 'Waitlisted', 'Declined'].includes(app.status)
  );
  const dueSoonCount = activeApps.filter((app) => {
    const days = calculateDaysRemaining(app.deadline, referenceIso);
    return days >= 0 && days <= 14;
  }).length;

  const submittedOrDecidedCount = apps.filter((app) =>
    ['Submitted', 'Interview', 'Accepted', 'Waitlisted', 'Declined'].includes(app.status)
  ).length;

  let totalTasks = 0;
  let completedTasks = 0;
  for (const app of apps) {
    totalTasks += app.checklist.length;
    completedTasks += app.checklist.filter((c) => c.done).length;
  }
  const overallReadinessPercent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const finalEssays = essays.filter((e) => e.status === 'Final').length;
  const submittedRecs = recommenders.filter((r) => r.status === 'Submitted').length;

  const upcomingDeadlines = [...apps]
    .filter(
      (app) =>
        !['Submitted', 'Accepted', 'Waitlisted', 'Declined'].includes(app.status)
    )
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  return {
    totalTracked,
    dueSoonCount,
    submittedOrDecidedCount,
    overallReadinessPercent,
    completedTasks,
    totalTasks,
    finalEssays,
    totalEssays: essays.length,
    submittedRecs,
    totalRecommenders: recommenders.length,
    upcomingDeadlines,
  };
}

export interface PlannerTimelineEntry {
  id: string;
  source: 'task' | 'application' | 'recommender';
  date: string;
  title: string;
  subtitle: string;
  category: PlannerTaskCategory;
  done: boolean;
  daysDelta: number;
  isOverdue: boolean;
  applicationId?: string;
  taskId?: string;
  recommenderId?: string;
}

export function buildPlannerTimeline(
  applications: ResearchApplication[],
  recommenders: Recommender[],
  plannerTasks: PlannerTask[],
  referenceIso: string = getTodayIsoDate()
): PlannerTimelineEntry[] {
  const entries: PlannerTimelineEntry[] = [];

  for (const task of plannerTasks) {
    const daysDelta = calculateDaysRemaining(task.dueDate, referenceIso);
    entries.push({
      id: `task-${task.id}`,
      source: 'task',
      date: task.dueDate,
      title: task.title,
      subtitle: task.programName ? `${task.category} · ${task.programName}` : task.category,
      category: task.category,
      done: task.done,
      daysDelta,
      isOverdue: !task.done && daysDelta < 0,
      applicationId: task.applicationId,
      taskId: task.id,
    });
  }

  for (const app of applications) {
    const daysDelta = calculateDaysRemaining(app.deadline, referenceIso);
    const done = ['Submitted', 'Interview', 'Accepted', 'Waitlisted', 'Declined'].includes(
      app.status
    );
    const prog = computeChecklistProgress(app.checklist);
    entries.push({
      id: `app-${app.id}`,
      source: 'application',
      date: app.deadline,
      title: `${app.programName} deadline`,
      subtitle: `${app.institution} · ${prog.completed}/${prog.total} requirements`,
      category: 'Application',
      done,
      daysDelta,
      isOverdue: !done && daysDelta < 0,
      applicationId: app.id,
    });
  }

  for (const rec of recommenders) {
    if (!rec.dueDate || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rec.dueDate)) continue;
    const daysDelta = calculateDaysRemaining(rec.dueDate, referenceIso);
    const done = rec.status === 'Submitted';
    entries.push({
      id: `rec-${rec.id}`,
      source: 'recommender',
      date: rec.dueDate,
      title: `Recommendation letter: ${rec.name}`,
      subtitle: `Recommender · ${rec.role}`,
      category: 'Recommender',
      done,
      daysDelta,
      isOverdue: !done && daysDelta < 0,
      recommenderId: rec.id,
    });
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export interface TodayTaskItem {
  id: string;
  label: string;
  done: boolean;
  source: 'plannerTask' | 'checklist';
  taskId?: string;
  applicationId?: string;
  checklistItemId?: string;
  programName?: string;
}

export function getTodayTasks(
  applications: ResearchApplication[],
  plannerTasks: PlannerTask[]
): TodayTaskItem[] {
  const items: TodayTaskItem[] = [];

  for (const task of plannerTasks) {
    items.push({
      id: `pt-${task.id}`,
      label: task.title,
      done: task.done,
      source: 'plannerTask',
      taskId: task.id,
      applicationId: task.applicationId,
      programName: task.programName,
    });
  }

  const sortedApps = [...applications].sort((a, b) =>
    a.deadline.localeCompare(b.deadline)
  );
  for (const app of sortedApps) {
    for (const chk of app.checklist) {
      if (items.length >= 6) break;
      items.push({
        id: `chk-${app.id}-${chk.id}`,
        label: `${chk.label} (${app.programName})`,
        done: chk.done,
        source: 'checklist',
        applicationId: app.id,
        checklistItemId: chk.id,
        programName: app.programName,
      });
    }
    if (items.length >= 6) break;
  }

  return items.slice(0, 5);
}

export function buildSuggestedTasksForApplications(
  applications: ResearchApplication[],
  existingTasks: PlannerTask[],
  referenceIso: string = getTodayIsoDate()
): Array<{
  title: string;
  category: PlannerTaskCategory;
  dueDate: string;
  applicationId: string;
  programName: string;
  notes: string;
}> {
  const existingKeys = new Set(
    existingTasks.map((t) => `${t.applicationId || ''}:${t.title.toLowerCase()}`)
  );

  const suggestions: Array<{
    title: string;
    category: PlannerTaskCategory;
    dueDate: string;
    applicationId: string;
    programName: string;
    notes: string;
  }> = [];

  for (const app of applications) {
    if (['Submitted', 'Accepted', 'Waitlisted', 'Declined'].includes(app.status)) {
      continue;
    }

    const checklistText = app.checklist.map((c) => c.label.toLowerCase()).join(' ');
    const hasRec = /rec|letter|evaluation|reference/.test(checklistText);
    const hasEssay = /essay|statement|proposal|short/.test(checklistText);
    const hasTranscript = /transcript/.test(checklistText);

    const clampDate = (targetDate: string) =>
      targetDate < referenceIso ? referenceIso : targetDate;

    if (hasRec) {
      const title = `Confirm recommendation letters for ${app.programName}`;
      if (!existingKeys.has(`${app.id}:${title.toLowerCase()}`)) {
        suggestions.push({
          title: title.slice(0, 160),
          category: 'Recommender',
          dueDate: clampDate(addDaysIsoDate(app.deadline, -14)),
          applicationId: app.id,
          programName: app.programName,
          notes: 'Follow up with teachers or mentors two weeks prior to cutoff.',
        });
      }
    }

    if (hasEssay) {
      const title = `Finalize essay drafts for ${app.programName}`;
      if (!existingKeys.has(`${app.id}:${title.toLowerCase()}`)) {
        suggestions.push({
          title: title.slice(0, 160),
          category: 'Essay',
          dueDate: clampDate(addDaysIsoDate(app.deadline, -7)),
          applicationId: app.id,
          programName: app.programName,
          notes: 'Complete final proofread and check word limits.',
        });
      }
    }

    if (hasTranscript) {
      const title = `Request transcript upload for ${app.programName}`;
      if (!existingKeys.has(`${app.id}:${title.toLowerCase()}`)) {
        suggestions.push({
          title: title.slice(0, 160),
          category: 'Transcript',
          dueDate: clampDate(addDaysIsoDate(app.deadline, -10)),
          applicationId: app.id,
          programName: app.programName,
          notes: 'Confirm registrar or school counselor sent academic record.',
        });
      }
    }
  }

  return suggestions.slice(0, 6);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function createApplicationFromProgram(
  program: DirectoryProgram,
  userId: string,
  nowIso: string = new Date().toISOString()
): { application: ResearchApplication; essays: EssayDraft[] } {
  const appId = generateSafeId('app');

  const checklist: ChecklistItem[] = program.requiredMaterials
    .slice(0, 20)
    .map((label, idx) => ({
      id: `chk-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      label: label.slice(0, 160),
      done: false,
    }));

  const application: ResearchApplication = {
    id: appId,
    userId,
    directoryProgramId: program.id,
    programName: program.name.slice(0, 140),
    institution: program.institution.slice(0, 140),
    field: program.field.slice(0, 80),
    level: program.level,
    format: program.format,
    location: program.location.slice(0, 120),
    stipendOrCost: program.stipendOrCost.slice(0, 100),
    deadline: program.deadline,
    programDates: program.programDates.slice(0, 80),
    status: 'Researching',
    priority: 'Target',
    targetLabOrPI: '',
    officialUrl: program.officialUrl.slice(0, 300),
    notes: '',
    checklist,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const essays: EssayDraft[] = program.suggestedEssays.map((template) => ({
    id: generateSafeId('essay'),
    userId,
    applicationId: appId,
    programName: application.programName,
    title: template.title.slice(0, 160),
    prompt: template.prompt.slice(0, 1000),
    wordLimit: template.wordLimit,
    draftText: '',
    status: 'Not Started',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  return { application, essays };
}

export function validateCustomProgramInput(input: CustomProgramFormInput): {
  valid: boolean;
  errors: Partial<Record<keyof CustomProgramFormInput, string>>;
} {
  const errors: Partial<Record<keyof CustomProgramFormInput, string>> = {};

  if (!input.programName.trim()) {
    errors.programName = 'Program name is required.';
  } else if (input.programName.trim().length > 140) {
    errors.programName = 'Program name must be 140 characters or fewer.';
  }

  if (!input.institution.trim()) {
    errors.institution = 'Host institution or lab is required.';
  } else if (input.institution.trim().length > 140) {
    errors.institution = 'Institution must be 140 characters or fewer.';
  }

  if (!input.field.trim()) {
    errors.field = 'Research field is required.';
  }

  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(input.deadline.trim())) {
    errors.deadline = 'Enter a valid deadline date (YYYY-MM-DD).';
  }

  if (input.officialUrl.trim()) {
    try {
      const parsed = new URL(input.officialUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.officialUrl = 'URL must start with https:// or http://';
      }
    } catch {
      errors.officialUrl = 'Enter a valid URL (e.g., https://university.edu/program).';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
