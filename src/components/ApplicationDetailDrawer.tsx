import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import type {
  ApplicationPriority,
  ApplicationStatus,
  ChecklistItem,
  EssayDraft,
  EssayStatus,
  ResearchApplication,
} from '../types/tracker';
import {
  calculateDaysRemaining,
  computeChecklistProgress,
  countWords,
  formatDeadlineUrgency,
} from '../utils/trackerLogic';

interface ApplicationDetailDrawerProps {
  application: ResearchApplication | null;
  essays: EssayDraft[];
  onClose: () => void;
  onUpdateDetails: (
    appId: string,
    patch: Partial<
      Pick<
        ResearchApplication,
        | 'programName'
        | 'institution'
        | 'deadline'
        | 'targetLabOrPI'
        | 'officialUrl'
        | 'notes'
        | 'status'
        | 'priority'
      >
    >
  ) => Promise<void>;
  onUpdateChecklist: (appId: string, checklist: ChecklistItem[]) => Promise<void>;
  onDeleteApplication: (appId: string) => Promise<void>;
  onAddEssay: (input: {
    applicationId: string;
    programName: string;
    title: string;
    prompt: string;
    wordLimit: number;
  }) => Promise<unknown>;
  onUpdateEssay: (
    essayId: string,
    patch: Partial<Pick<EssayDraft, 'draftText' | 'status'>>
  ) => Promise<void>;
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
const ESSAY_STATUSES: EssayStatus[] = ['Not Started', 'Drafting', 'Reviewing', 'Final'];

export function ApplicationDetailDrawer({
  application,
  essays,
  onClose,
  onUpdateDetails,
  onUpdateChecklist,
  onDeleteApplication,
  onAddEssay,
  onUpdateEssay,
}: ApplicationDetailDrawerProps) {
  const [programName, setProgramName] = useState('');
  const [institution, setInstitution] = useState('');
  const [targetLab, setTargetLab] = useState('');
  const [deadline, setDeadline] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [newEssayTitle, setNewEssayTitle] = useState('');
  const [newEssayLimit, setNewEssayLimit] = useState('500');
  const [showEssayForm, setShowEssayForm] = useState(false);
  const [localDrafts, setLocalDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (application) {
      setProgramName(application.programName || '');
      setInstitution(application.institution || '');
      setTargetLab(application.targetLabOrPI || '');
      setDeadline(application.deadline || '');
      setOfficialUrl(application.officialUrl || '');
      setNotes(application.notes || '');
      setConfirmDelete(false);
      setShowEssayForm(false);
      setNewTaskLabel('');
      setSavedNotice(false);
    }
  }, [application?.id]);

  useEffect(() => {
    const draftMap: Record<string, string> = {};
    for (const e of essays) {
      draftMap[e.id] = e.draftText;
    }
    setLocalDrafts(draftMap);
  }, [essays]);

  if (!application) return null;

  const progress = computeChecklistProgress(application.checklist);
  const days = calculateDaysRemaining(application.deadline);
  const urgency = formatDeadlineUrgency(days);

  const handleSaveDetails = async () => {
    await onUpdateDetails(application.id, {
      programName: programName.trim() || application.programName,
      institution: institution.trim() || application.institution,
      targetLabOrPI: targetLab,
      deadline: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(deadline)
        ? deadline
        : application.deadline,
      officialUrl,
      notes,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleToggleChecklist = (itemId: string) => {
    const next = application.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    void onUpdateChecklist(application.id, next);
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTaskLabel.trim();
    if (!label || application.checklist.length >= 25) return;
    const next: ChecklistItem[] = [
      ...application.checklist,
      {
        id: `chk-${Date.now().toString(36)}`,
        label: label.slice(0, 160),
        done: false,
      },
    ];
    setNewTaskLabel('');
    void onUpdateChecklist(application.id, next);
  };

  const handleRemoveChecklistItem = (itemId: string) => {
    const next = application.checklist.filter((item) => item.id !== itemId);
    void onUpdateChecklist(application.id, next);
  };

  const handleCreateEssay = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newEssayTitle.trim();
    if (!title) return;
    const wordLimit = Math.min(5000, Math.max(50, Number(newEssayLimit) || 500));
    await onAddEssay({
      applicationId: application.id,
      programName: application.programName,
      title,
      prompt: '',
      wordLimit,
    });
    setNewEssayTitle('');
    setNewEssayLimit('500');
    setShowEssayForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${application.programName}`}
    >
      <div
        className="fixed inset-0 bg-slate-950/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
              <span>{application.field}</span>
              <span aria-hidden="true">·</span>
              <span>{application.level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{urgency.label}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 truncate">
              {application.programName}
            </h2>
            <p className="text-xs text-slate-500">{application.institution}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application details"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="drawer-program-name"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Program Name
              </label>
              <input
                id="drawer-program-name"
                type="text"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="drawer-institution"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Institution / Organization
              </label>
              <input
                id="drawer-institution"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="drawer-status"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Status
              </label>
              <select
                id="drawer-status"
                value={application.status}
                onChange={(e) =>
                  void onUpdateDetails(application.id, {
                    status: e.target.value as ApplicationStatus,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="drawer-priority"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Priority
              </label>
              <select
                id="drawer-priority"
                value={application.priority}
                onChange={(e) =>
                  void onUpdateDetails(application.id, {
                    priority: e.target.value as ApplicationPriority,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {ALL_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="drawer-deadline"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Deadline
              </label>
              <input
                id="drawer-deadline"
                type="date"
                value={deadline}
                onChange={(e) => {
                  const val = e.target.value;
                  setDeadline(val);
                  if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(val)) {
                    void onUpdateDetails(application.id, { deadline: val });
                  }
                }}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="drawer-lab"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Target Lab, Track, or Principal Investigator
              </label>
              <input
                id="drawer-lab"
                type="text"
                value={targetLab}
                onChange={(e) => setTargetLab(e.target.value)}
                placeholder="e.g., Computational Biology Group"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="drawer-url"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Official Program URL
              </label>
              <div className="flex gap-2">
                <input
                  id="drawer-url"
                  type="url"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                {officialUrl && (
                  <a
                    href={officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open Official Program Portal"
                    className="p-2.5 text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100 rounded-lg shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </section>

          {/* Requirements Checklist */}
          <section className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Required Materials Checklist
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Check off completed requirements or remove items not required by this program.
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500 whitespace-nowrap shrink-0">
                {progress.completed} of {progress.total} ({progress.percent}%)
              </span>
            </div>

            <div className="space-y-2">
              {application.checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => handleToggleChecklist(item.id)}
                      className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer shrink-0"
                    />
                    <span
                      className={`text-sm ${
                        item.done
                          ? 'line-through text-slate-400'
                          : 'text-slate-800'
                      }`}
                    >
                      {item.label}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveChecklistItem(item.id)}
                    aria-label={`Remove requirement "${item.label}"`}
                    className="p-1 text-slate-400 hover:text-[#DC2626] rounded shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddChecklistItem} className="flex gap-2">
              <label htmlFor="new-checklist-task" className="sr-only">
                Add new checklist requirement
              </label>
              <input
                id="new-checklist-task"
                type="text"
                value={newTaskLabel}
                onChange={(e) => setNewTaskLabel(e.target.value)}
                placeholder="Add a requirement (e.g., Cold-email Prof. Chen)..."
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Add Task
              </button>
            </form>
          </section>

          {/* Linked Essays */}
          <section className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Essays & Statements ({essays.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowEssayForm((v) => !v)}
                className="flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Essay</span>
              </button>
            </div>

            {showEssayForm && (
              <form
                onSubmit={handleCreateEssay}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="drawer-new-essay-title"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Essay Title
                    </label>
                    <input
                      id="drawer-new-essay-title"
                      type="text"
                      required
                      value={newEssayTitle}
                      onChange={(e) => setNewEssayTitle(e.target.value)}
                      placeholder="e.g., Statement of Research Purpose"
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="drawer-new-essay-limit"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Word Limit
                    </label>
                    <input
                      id="drawer-new-essay-limit"
                      type="number"
                      min={50}
                      max={5000}
                      value={newEssayLimit}
                      onChange={(e) => setNewEssayLimit(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm font-mono-tabular bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEssayForm(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-md"
                  >
                    Create Draft
                  </button>
                </div>
              </form>
            )}

            {essays.length === 0 ? (
              <p className="text-xs text-slate-500">
                No essays linked yet. Click &ldquo;Add Essay&rdquo; to draft your statement here.
              </p>
            ) : (
              <div className="space-y-4">
                {essays.map((essay) => {
                  const currentText = localDrafts[essay.id] ?? essay.draftText;
                  const words = countWords(currentText);
                  return (
                    <div
                      key={essay.id}
                      className="p-4 border border-slate-200 rounded-lg space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">
                          {essay.title}
                        </p>
                        <select
                          aria-label={`Essay status for ${essay.title}`}
                          value={essay.status}
                          onChange={(e) =>
                            void onUpdateEssay(essay.id, {
                              status: e.target.value as EssayStatus,
                            })
                          }
                          className="px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md"
                        >
                          {ESSAY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      {essay.prompt && (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {essay.prompt}
                        </p>
                      )}
                      <textarea
                        aria-label={`Draft text for ${essay.title}`}
                        rows={4}
                        value={currentText}
                        onChange={(e) =>
                          setLocalDrafts((prev) => ({
                            ...prev,
                            [essay.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          if (currentText !== essay.draftText) {
                            void onUpdateEssay(essay.id, { draftText: currentText });
                          }
                        }}
                        placeholder="Start drafting your response..."
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                      />
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span
                          className={`font-mono-tabular ${
                            words > essay.wordLimit
                              ? 'text-[#DC2626] font-semibold'
                              : ''
                          }`}
                        >
                          {words} / {essay.wordLimit} words
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateEssay(essay.id, { draftText: currentText })
                          }
                          className="text-[#2563EB] font-medium hover:underline"
                        >
                          Save Draft
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Notes */}
          <section className="pt-6 border-t border-slate-200 space-y-2">
            <label
              htmlFor="drawer-notes"
              className="block font-display text-sm font-semibold text-slate-900"
            >
              Research Notes & Outreach Log
            </label>
            <textarea
              id="drawer-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Log faculty papers read, interview questions, or financial aid notes..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </section>
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4 shrink-0">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-xs font-medium text-[#DC2626] hover:underline"
            >
              Remove Program
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600">Remove this program?</span>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteApplication(application.id);
                  onClose();
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#DC2626] rounded-md"
              >
                Confirm Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleSaveDetails()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Save Details
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
