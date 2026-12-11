import React, { useEffect, useState } from 'react';
import { FileText, Plus, Trash2, Users } from 'lucide-react';
import type {
  EssayDraft,
  EssayStatus,
  Recommender,
  RecommenderStatus,
  ResearchApplication,
} from '../types/tracker';
import { countWords, formatDisplayDate } from '../utils/trackerLogic';

interface MaterialsViewProps {
  applications: ResearchApplication[];
  essays: EssayDraft[];
  recommenders: Recommender[];
  onAddEssay: (input: {
    applicationId: string;
    programName: string;
    title: string;
    prompt: string;
    wordLimit: number;
  }) => Promise<EssayDraft>;
  onUpdateEssay: (
    essayId: string,
    patch: Partial<Pick<EssayDraft, 'title' | 'prompt' | 'wordLimit' | 'draftText' | 'status'>>
  ) => Promise<void>;
  onDeleteEssay: (essayId: string) => Promise<void>;
  onAddRecommender: (input: {
    name: string;
    role: string;
    institution: string;
    email: string;
    dueDate: string;
    notes: string;
    linkedApplicationIds: string[];
  }) => Promise<unknown>;
  onUpdateRecommender: (
    recId: string,
    patch: Partial<
      Pick<
        Recommender,
        'name' | 'role' | 'institution' | 'email' | 'status' | 'dueDate' | 'notes' | 'linkedApplicationIds'
      >
    >
  ) => Promise<void>;
  onDeleteRecommender: (recId: string) => Promise<void>;
}

const ESSAY_STATUSES: EssayStatus[] = ['Not Started', 'Drafting', 'Reviewing', 'Final'];
const REC_STATUSES: RecommenderStatus[] = [
  'Not Asked',
  'Requested',
  'In Progress',
  'Submitted',
];

export function MaterialsView({
  applications,
  essays,
  recommenders,
  onAddEssay,
  onUpdateEssay,
  onDeleteEssay,
  onAddRecommender,
  onUpdateRecommender,
  onDeleteRecommender,
}: MaterialsViewProps) {
  const [subTab, setSubTab] = useState<'essays' | 'recommenders'>('essays');
  const [selectedEssayId, setSelectedEssayId] = useState<string | null>(
    essays[0]?.id ?? null
  );

  // Essay editor local state
  const selectedEssay =
    essays.find((e) => e.id === selectedEssayId) || essays[0] || null;
  const [draftText, setDraftText] = useState(selectedEssay?.draftText || '');
  const [essayTitle, setEssayTitle] = useState(selectedEssay?.title || '');
  const [essaySavedMsg, setEssaySavedMsg] = useState<string | null>(null);

  // New essay form
  const [showNewEssay, setShowNewEssay] = useState(false);
  const [newEssayAppId, setNewEssayAppId] = useState(applications[0]?.id || '');
  const [newEssayTitle, setNewEssayTitle] = useState('');
  const [newEssayPrompt, setNewEssayPrompt] = useState('');
  const [newEssayLimit, setNewEssayLimit] = useState('500');
  const [essayFormError, setEssayFormError] = useState<string | null>(null);

  // New recommender form
  const [showNewRec, setShowNewRec] = useState(false);
  const [recName, setRecName] = useState('');
  const [recRole, setRecRole] = useState('');
  const [recInstitution, setRecInstitution] = useState('');
  const [recEmail, setRecEmail] = useState('');
  const [recDueDate, setRecDueDate] = useState('');
  const [recNotes, setRecNotes] = useState('');
  const [recLinkedIds, setRecLinkedIds] = useState<string[]>([]);
  const [recFormError, setRecFormError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedEssay) {
      setDraftText(selectedEssay.draftText);
      setEssayTitle(selectedEssay.title);
    }
  }, [selectedEssay?.id]);

  useEffect(() => {
    if (!newEssayAppId && applications[0]) {
      setNewEssayAppId(applications[0].id);
    }
  }, [applications, newEssayAppId]);

  const handleSaveEssay = async () => {
    if (!selectedEssay) return;
    await onUpdateEssay(selectedEssay.id, {
      title: essayTitle,
      draftText,
    });
    setEssaySavedMsg('Draft saved');
    window.setTimeout(() => setEssaySavedMsg(null), 2000);
  };

  const handleCreateEssay = async (e: React.FormEvent) => {
    e.preventDefault();
    setEssayFormError(null);
    const app = applications.find((a) => a.id === newEssayAppId);
    if (!app) {
      setEssayFormError('Select a tracked program first.');
      return;
    }
    if (!newEssayTitle.trim()) {
      setEssayFormError('Essay title is required.');
      return;
    }
    const created = await onAddEssay({
      applicationId: app.id,
      programName: app.programName,
      title: newEssayTitle,
      prompt: newEssayPrompt,
      wordLimit: Math.min(5000, Math.max(50, Number(newEssayLimit) || 500)),
    });
    setSelectedEssayId(created.id);
    setNewEssayTitle('');
    setNewEssayPrompt('');
    setNewEssayLimit('500');
    setShowNewEssay(false);
  };

  const handleCreateRecommender = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecFormError(null);
    if (!recName.trim() || !recRole.trim()) {
      setRecFormError('Recommender name and role/subject are required.');
      return;
    }
    await onAddRecommender({
      name: recName,
      role: recRole,
      institution: recInstitution,
      email: recEmail,
      dueDate: recDueDate,
      notes: recNotes,
      linkedApplicationIds: recLinkedIds,
    });
    setRecName('');
    setRecRole('');
    setRecInstitution('');
    setRecEmail('');
    setRecDueDate('');
    setRecNotes('');
    setRecLinkedIds([]);
    setShowNewRec(false);
  };

  const toggleLinkedApp = (appId: string) => {
    setRecLinkedIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const wordCount = countWords(draftText);

  return (
    <div className="space-y-6">
      {/* Sub-navigation Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('essays')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'essays'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Essay Workspace ({essays.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recommenders')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'recommenders'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Recommenders ({recommenders.length})</span>
          </button>
        </div>

        {subTab === 'essays' ? (
          <button
            type="button"
            onClick={() => setShowNewEssay((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Essay Draft</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowNewRec((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Recommender</span>
          </button>
        )}
      </div>

      {subTab === 'essays' ? (
        <div className="space-y-4">
          {showNewEssay && (
            <form
              onSubmit={handleCreateEssay}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Create Essay Draft
              </h3>
              {essayFormError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {essayFormError}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="new-essay-program"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Linked Program
                  </label>
                  <select
                    id="new-essay-program"
                    value={newEssayAppId}
                    onChange={(e) => setNewEssayAppId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {applications.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.programName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-essay-title"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Essay Title
                  </label>
                  <input
                    id="new-essay-title"
                    type="text"
                    value={newEssayTitle}
                    onChange={(e) => setNewEssayTitle(e.target.value)}
                    placeholder="e.g., Research Interest Statement"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-essay-limit"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Word Limit
                  </label>
                  <input
                    id="new-essay-limit"
                    type="number"
                    min={50}
                    max={5000}
                    value={newEssayLimit}
                    onChange={(e) => setNewEssayLimit(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-essay-prompt"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Prompt (Optional)
                </label>
                <textarea
                  id="new-essay-prompt"
                  rows={2}
                  value={newEssayPrompt}
                  onChange={(e) => setNewEssayPrompt(e.target.value)}
                  placeholder="Paste the official prompt..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewEssay(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  Create Draft
                </button>
              </div>
            </form>
          )}

          {essays.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                No essay drafts yet
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Track a program from the directory to automatically populate its suggested essay prompts, or create a new draft above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Essay List */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {essays.map((essay) => {
                  const isActive = selectedEssay?.id === essay.id;
                  const words = countWords(essay.draftText);
                  return (
                    <button
                      key={essay.id}
                      type="button"
                      onClick={() => setSelectedEssayId(essay.id)}
                      className={`w-full text-left p-4 transition-colors ${
                        isActive ? 'bg-[#2563EB]/5' : 'hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-medium text-slate-500 truncate">
                        {essay.programName}
                      </p>
                      <p
                        className={`text-sm font-semibold mt-0.5 truncate ${
                          isActive ? 'text-[#2563EB]' : 'text-slate-900'
                        }`}
                      >
                        {essay.title}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                        <span>{essay.status}</span>
                        <span className="font-mono-tabular">
                          {words}/{essay.wordLimit}w
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Essay Editor */}
              {selectedEssay && (
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div className="flex-1 min-w-[200px]">
                      <p className="text-xs text-slate-500">
                        {selectedEssay.programName}
                      </p>
                      <input
                        aria-label="Essay title"
                        type="text"
                        value={essayTitle}
                        onChange={(e) => setEssayTitle(e.target.value)}
                        onBlur={() => void handleSaveEssay()}
                        className="mt-1 w-full font-display text-lg font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label="Essay status"
                        value={selectedEssay.status}
                        onChange={(e) =>
                          void onUpdateEssay(selectedEssay.id, {
                            status: e.target.value as EssayStatus,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        {ESSAY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => void onDeleteEssay(selectedEssay.id)}
                        aria-label={`Delete essay "${selectedEssay.title}"`}
                        className="p-2 text-slate-400 hover:text-[#DC2626] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {selectedEssay.prompt && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <p className="text-xs font-semibold text-slate-700 mb-1">
                        Prompt
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {selectedEssay.prompt}
                      </p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="essay-draft-editor" className="sr-only">
                      Essay draft text
                    </label>
                    <textarea
                      id="essay-draft-editor"
                      rows={12}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      onBlur={() => void handleSaveEssay()}
                      placeholder="Write your essay draft here..."
                      className="w-full p-4 text-sm leading-relaxed bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3 text-xs">
                      <span
                        className={`font-mono-tabular ${
                          wordCount > selectedEssay.wordLimit
                            ? 'text-[#DC2626] font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        {wordCount} / {selectedEssay.wordLimit} words
                      </span>
                      {essaySavedMsg && (
                        <span className="text-[#2563EB] font-medium">
                          {essaySavedMsg}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSaveEssay()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
                    >
                      Save Draft
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Recommenders Tab */
        <div className="space-y-4">
          {showNewRec && (
            <form
              onSubmit={handleCreateRecommender}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Add Recommender
              </h3>
              {recFormError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {recFormError}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rec-name"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="rec-name"
                    type="text"
                    value={recName}
                    onChange={(e) => setRecName(e.target.value)}
                    placeholder="e.g., Dr. Elena Vance"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rec-role"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Role / Subject *
                  </label>
                  <input
                    id="rec-role"
                    type="text"
                    value={recRole}
                    onChange={(e) => setRecRole(e.target.value)}
                    placeholder="e.g., AP Chemistry Teacher"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rec-institution"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    School / Department
                  </label>
                  <input
                    id="rec-institution"
                    type="text"
                    value={recInstitution}
                    onChange={(e) => setRecInstitution(e.target.value)}
                    placeholder="e.g., Westlake High School"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="rec-email"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="rec-email"
                      type="email"
                      value={recEmail}
                      onChange={(e) => setRecEmail(e.target.value)}
                      placeholder="evance@school.edu"
                      className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rec-due"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Earliest Due Date
                    </label>
                    <input
                      id="rec-due"
                      type="date"
                      value={recDueDate}
                      onChange={(e) => setRecDueDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {applications.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-2">
                    Link to Tracked Programs
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {applications.map((app) => {
                      const checked = recLinkedIds.includes(app.id);
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => toggleLinkedApp(app.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            checked
                              ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#2563EB]'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {app.programName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="rec-notes"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Notes (Brag sheet sent, reminder schedule)
                </label>
                <input
                  id="rec-notes"
                  type="text"
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                  placeholder="Shared CV and research summary..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewRec(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  Save Recommender
                </button>
              </div>
            </form>
          )}

          {recommenders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                No recommenders added yet
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Keep track of which teachers, counselors, or research mentors are writing letters and when each portal link is due.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Recommender</th>
                      <th className="py-3 px-4">Programs</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {recommenders.map((rec) => {
                      const linkedNames = rec.linkedApplicationIds
                        .map((id) => applications.find((a) => a.id === id)?.programName)
                        .filter(Boolean);
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-5">
                            <p className="font-semibold text-slate-900">{rec.name}</p>
                            <p className="text-xs text-slate-500">
                              {rec.role}
                              {rec.institution ? ` · ${rec.institution}` : ''}
                            </p>
                            {rec.email && (
                              <p className="text-xs text-slate-400">{rec.email}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[220px]">
                            {linkedNames.length > 0 ? linkedNames.join(', ') : 'Unassigned'}
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                            {rec.dueDate ? formatDisplayDate(rec.dueDate) : '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`Status for ${rec.name}`}
                              value={rec.status}
                              onChange={(e) =>
                                void onUpdateRecommender(rec.id, {
                                  status: e.target.value as RecommenderStatus,
                                })
                              }
                              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md"
                            >
                              {REC_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[220px]">
                            {rec.notes || '—'}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => void onDeleteRecommender(rec.id)}
                              aria-label={`Delete recommender ${rec.name}`}
                              className="p-1.5 text-slate-400 hover:text-[#DC2626] rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
