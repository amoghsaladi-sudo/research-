import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChecklistFromRequirements,
  buildPlannerTimeline,
  buildSuggestedTasksForApplications,
  calculateDaysRemaining,
  computeChecklistProgress,
  computeDashboardMetrics,
  countWords,
  createApplicationFromProgram,
  DEFAULT_REQUIREMENT_OPTIONS,
  filterDirectoryPrograms,
  formatDeadlineUrgency,
  formatRelativeDaysLabel,
  getTodayTasks,
  validateCustomProgramInput,
} from './trackerLogic';
import {
  DIRECTORY_PROGRAMS,
  INITIAL_GUEST_APPLICATIONS,
  INITIAL_GUEST_ESSAYS,
  INITIAL_GUEST_PLANNER_TASKS,
  INITIAL_GUEST_RECOMMENDERS,
} from '../data/programs';

test('calculateDaysRemaining computes exact day delta across dates', () => {
  assert.equal(calculateDaysRemaining('2026-12-22', '2026-12-10'), 12);
  assert.equal(calculateDaysRemaining('2026-12-10', '2026-12-10'), 0);
  assert.equal(calculateDaysRemaining('2026-12-08', '2026-12-10'), -2);
});

test('formatDeadlineUrgency and formatRelativeDaysLabel return accurate labels', () => {
  assert.deepEqual(formatDeadlineUrgency(-3), { label: '3d overdue', tone: 'overdue' });
  assert.deepEqual(formatDeadlineUrgency(0), { label: 'Due today', tone: 'urgent' });
  assert.deepEqual(formatDeadlineUrgency(5), { label: '5d left', tone: 'urgent' });
  assert.deepEqual(formatDeadlineUrgency(14), { label: '14d left', tone: 'soon' });
  assert.deepEqual(formatDeadlineUrgency(45), { label: '45d left', tone: 'normal' });

  assert.equal(formatRelativeDaysLabel(-82), '82 days ago');
  assert.equal(formatRelativeDaysLabel(0), 'Today');
  assert.equal(formatRelativeDaysLabel(25), 'in 25 days');
  assert.equal(formatRelativeDaysLabel(60), 'in 2 months');
});

test('buildChecklistFromRequirements respects clicked-off requirements like rec letters', () => {
  const withoutRecLetters = DEFAULT_REQUIREMENT_OPTIONS.map((opt) =>
    opt.key === 'rec-letters' ? { ...opt, enabled: false } : opt
  );
  const checklist = buildChecklistFromRequirements(withoutRecLetters, ['Portfolio link']);
  assert.equal(
    checklist.some((item) => item.label.toLowerCase().includes('recommendation')),
    false
  );
  assert.equal(
    checklist.some((item) => item.label === 'Portfolio link'),
    true
  );
});

test('computeChecklistProgress calculates completion percentage accurately', () => {
  assert.deepEqual(computeChecklistProgress([]), { completed: 0, total: 0, percent: 0 });
  assert.deepEqual(
    computeChecklistProgress([
      { id: '1', label: 'A', done: true },
      { id: '2', label: 'B', done: false },
      { id: '3', label: 'C', done: true },
      { id: '4', label: 'D', done: false },
    ]),
    { completed: 2, total: 4, percent: 50 }
  );
});

test('countWords handles whitespace and empty strings', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n  '), 0);
  assert.equal(countWords('Equivariant graph neural networks work well.'), 6);
});

test('filterDirectoryPrograms filters by level, funding, and search query', () => {
  const results = filterDirectoryPrograms(DIRECTORY_PROGRAMS, {
    search: 'MIT',
    field: 'All',
    level: 'High School',
    funding: 'Free',
    sortBy: 'deadline',
  });
  assert.ok(results.length >= 2);
  assert.ok(results.every((p) => p.fundingCategory === 'Free'));
  assert.ok(results.every((p) => p.level === 'High School' || p.level === 'Both'));
});

test('createApplicationFromProgram populates checklist and suggested essays', () => {
  const rsi = DIRECTORY_PROGRAMS[0];
  const { application, essays } = createApplicationFromProgram(rsi, 'user-123');
  assert.equal(application.userId, 'user-123');
  assert.equal(application.directoryProgramId, rsi.id);
  assert.equal(application.checklist.length, rsi.requiredMaterials.length);
  assert.equal(essays.length, rsi.suggestedEssays.length);
  assert.equal(essays[0].applicationId, application.id);
});

test('validateCustomProgramInput catches missing required fields and malformed URLs', () => {
  const invalid = validateCustomProgramInput({
    programName: '',
    institution: '',
    field: 'Computer Science & AI',
    level: 'High School',
    format: 'Residential',
    location: '',
    stipendOrCost: '',
    deadline: 'invalid',
    programDates: '',
    priority: 'Target',
    targetLabOrPI: '',
    officialUrl: 'not-a-url',
    notes: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.programName);
  assert.ok(invalid.errors.institution);
  assert.ok(invalid.errors.deadline);
  assert.ok(invalid.errors.officialUrl);

  const valid = validateCustomProgramInput({
    programName: 'BioAI Summer Lab',
    institution: 'Johns Hopkins University',
    field: 'Biomedical & Life Sciences',
    level: 'Undergraduate',
    format: 'Residential',
    location: 'Baltimore, MD',
    stipendOrCost: '$5,500 stipend',
    deadline: '2027-02-15',
    programDates: 'Jun 1 – Aug 7, 2027',
    priority: 'Target',
    targetLabOrPI: 'Dr. Rivera',
    officialUrl: 'https://jhu.edu/bioai',
    notes: 'Strong match',
  });
  assert.equal(valid.valid, true);
});

test('computeDashboardMetrics aggregates active deadlines and readiness', () => {
  const metrics = computeDashboardMetrics(
    INITIAL_GUEST_APPLICATIONS,
    INITIAL_GUEST_ESSAYS,
    INITIAL_GUEST_RECOMMENDERS,
    '2026-12-10'
  );
  assert.equal(metrics.totalTracked, 4);
  assert.equal(metrics.dueSoonCount, 2); // Dec 18 and Dec 22 relative to Dec 10
  assert.equal(metrics.submittedOrDecidedCount, 1); // NASA OSTEM is Submitted
  assert.equal(metrics.submittedRecs, 1);
  assert.equal(metrics.upcomingDeadlines.length, 3);
});

test('buildPlannerTimeline orders chronologically and flags overdue items', () => {
  const timeline = buildPlannerTimeline(
    INITIAL_GUEST_APPLICATIONS,
    INITIAL_GUEST_RECOMMENDERS,
    INITIAL_GUEST_PLANNER_TASKS,
    '2026-12-11'
  );
  assert.ok(timeline.length >= 6);
  for (let i = 1; i < timeline.length; i++) {
    assert.ok(timeline[i - 1].date <= timeline[i].date);
  }
  const overdueTasks = timeline.filter((e) => e.isOverdue);
  assert.ok(overdueTasks.length >= 1);
});

test('buildSuggestedTasksForApplications skips recommender task when program has no rec requirement', () => {
  const noRecApp = {
    ...INITIAL_GUEST_APPLICATIONS[2],
    id: 'app-no-rec',
    programName: 'Direct Lab Internship',
    deadline: '2027-02-20',
    checklist: [
      { id: 'c1', label: 'Personal Statement', done: false },
      { id: 'c2', label: 'Official Transcript', done: false },
    ],
  };
  const suggested = buildSuggestedTasksForApplications([noRecApp], [], '2026-12-11');
  assert.equal(
    suggested.some((s) => s.category === 'Recommender'),
    false
  );
  assert.equal(
    suggested.some((s) => s.category === 'Essay'),
    true
  );
});

test('getTodayTasks merges planner tasks and checklist tasks cleanly', () => {
  const todayItems = getTodayTasks(INITIAL_GUEST_APPLICATIONS, INITIAL_GUEST_PLANNER_TASKS);
  assert.ok(todayItems.length > 0 && todayItems.length <= 5);
});
