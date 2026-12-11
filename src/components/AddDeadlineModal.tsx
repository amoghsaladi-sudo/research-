import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { PlannerTaskCategory, ResearchApplication } from '../types/tracker';

interface AddDeadlineModalProps {
  open: boolean;
  applications: ResearchApplication[];
  onClose: () => void;
  onSubmit: (input: {
    title: string;
    category: PlannerTaskCategory;
    dueDate: string;
    applicationId?: string;
    programName?: string;
    notes?: string;
  }) => Promise<unknown>;
}

const CATEGORIES: PlannerTaskCategory[] = [
  'Recommender',
  'Essay',
  'Transcript',
  'Financial aid',
  'Milestone',
  'Application',
];

export function AddDeadlineModal({
  open,
  applications,
  onClose,
  onSubmit,
}: AddDeadlineModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlannerTaskCategory>('Milestone');
  const [dueDate, setDueDate] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Task or deadline title is required.');
      return;
    }
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dueDate.trim())) {
      setError('Select a valid due date.');
      return;
    }
    setSubmitting(true);
    try {
      const linkedApp = applications.find((a) => a.id === applicationId);
      await onSubmit({
        title: title.trim(),
        category,
        dueDate: dueDate.trim(),
        applicationId: linkedApp?.id,
        programName: linkedApp?.programName,
        notes: notes.trim(),
      });
      setTitle('');
      setCategory('Milestone');
      setDueDate('');
      setApplicationId('');
      setNotes('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-deadline-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/50"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2
            id="add-deadline-modal-title"
            className="font-display text-base font-bold text-slate-900"
          >
            Add Deadline or Milestone
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deadline modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {error && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="planner-task-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Title *
            </label>
            <input
              id="planner-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ask two teachers for rec letters"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="planner-task-category"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Category
              </label>
              <select
                id="planner-task-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as PlannerTaskCategory)
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="planner-task-date"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Due Date *
              </label>
              <input
                id="planner-task-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {applications.length > 0 && (
            <div>
              <label
                htmlFor="planner-task-app"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Linked Program (Optional)
              </label>
              <select
                id="planner-task-app"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="">General milestone (no specific program)</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.programName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="planner-task-notes"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Notes (Optional)
            </label>
            <input
              id="planner-task-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Portal link or reminder details..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg"
            >
              {submitting ? 'Saving...' : 'Save Deadline'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
