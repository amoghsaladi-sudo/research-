import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { DIRECTORY_PROGRAMS, RESEARCH_FIELDS } from '../data/programs';
import type {
  ApplicationPriority,
  ChecklistItem,
  CustomProgramFormInput,
  ProgramFormat,
  RequirementToggleOption,
  StudentLevel,
} from '../types/tracker';
import {
  buildChecklistFromRequirements,
  DEFAULT_REQUIREMENT_OPTIONS,
  validateCustomProgramInput,
} from '../utils/trackerLogic';

interface AddProgramModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    input: CustomProgramFormInput,
    checklistItems: ChecklistItem[]
  ) => Promise<unknown>;
}

const INITIAL_FORM: CustomProgramFormInput = {
  programName: '',
  institution: '',
  field: RESEARCH_FIELDS[0],
  level: 'High School',
  format: 'Residential',
  location: '',
  stipendOrCost: '',
  deadline: '',
  programDates: '',
  priority: 'Target',
  targetLabOrPI: '',
  officialUrl: '',
  notes: '',
};

export function AddProgramModal({
  open,
  onClose,
  onSubmit,
}: AddProgramModalProps) {
  const [form, setForm] = useState<CustomProgramFormInput>(INITIAL_FORM);
  const [requirements, setRequirements] = useState<RequirementToggleOption[]>(() =>
    DEFAULT_REQUIREMENT_OPTIONS.map((o) => ({ ...o }))
  );
  const [customReqs, setCustomReqs] = useState<string[]>([]);
  const [newCustomReq, setNewCustomReq] = useState('');
  const [errors, setErrors] = useState<
    Partial<Record<keyof CustomProgramFormInput, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const resetAll = () => {
    setForm(INITIAL_FORM);
    setRequirements(DEFAULT_REQUIREMENT_OPTIONS.map((o) => ({ ...o })));
    setCustomReqs([]);
    setNewCustomReq('');
    setErrors({});
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handlePrefillDirectory = (programId: string) => {
    const found = DIRECTORY_PROGRAMS.find((p) => p.id === programId);
    if (!found) return;
    setForm({
      programName: found.name,
      institution: found.institution,
      field: found.field,
      level: found.level,
      format: found.format,
      location: found.location,
      stipendOrCost: found.stipendOrCost,
      deadline: found.deadline,
      programDates: found.programDates,
      priority: 'Target',
      targetLabOrPI: '',
      officialUrl: found.officialUrl,
      notes: found.description,
    });
    const mats = found.requiredMaterials.join(' ').toLowerCase();
    setRequirements(
      DEFAULT_REQUIREMENT_OPTIONS.map((opt) => {
        if (opt.key === 'rec-letters') {
          return { ...opt, enabled: /rec|letter|evaluation|reference/.test(mats) };
        }
        if (opt.key === 'personal-statement') {
          return { ...opt, enabled: /essay|statement|short|cover/.test(mats) };
        }
        if (opt.key === 'transcript') {
          return { ...opt, enabled: /transcript/.test(mats) };
        }
        if (opt.key === 'resume') {
          return { ...opt, enabled: /resume|cv/.test(mats) };
        }
        if (opt.key === 'test-scores') {
          return { ...opt, enabled: /score|psat|sat|act|ap/.test(mats) };
        }
        if (opt.key === 'research-proposal') {
          return { ...opt, enabled: /proposal|problem/.test(mats) };
        }
        if (opt.key === 'financial-aid') {
          return { ...opt, enabled: /financial|aid/.test(mats) };
        }
        return { ...opt };
      })
    );
    setErrors({});
  };

  const toggleRequirement = (key: string) => {
    setRequirements((prev) =>
      prev.map((opt) =>
        opt.key === key ? { ...opt, enabled: !opt.enabled } : opt
      )
    );
  };

  const handleAddCustomRequirement = () => {
    const val = newCustomReq.trim();
    if (!val) return;
    setCustomReqs((prev) => [...prev, val.slice(0, 140)]);
    setNewCustomReq('');
  };

  const handleRemoveCustomRequirement = (index: number) => {
    setCustomReqs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCustomProgramInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const checklistItems = buildChecklistFromRequirements(
        requirements,
        customReqs
      );
      await onSubmit(form, checklistItems);
      resetAll();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const enabledCount =
    requirements.filter((r) => r.enabled).length + customReqs.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-program-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/50"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl bg-white border border-slate-200 rounded-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2
              id="add-program-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Add Application
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your summer program details and toggle what the application requires
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5" noValidate>
          {/* Optional Directory Quick-Fill */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <label
              htmlFor="prefill-directory"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Optional: Prefill from Summer Program Directory
            </label>
            <select
              id="prefill-directory"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handlePrefillDirectory(e.target.value);
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="">Type your own custom program below, or select a template...</option>
              {DIRECTORY_PROGRAMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.institution}
                </option>
              ))}
            </select>
          </div>

          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-program-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Name of Program *
              </label>
              <input
                id="custom-program-name"
                type="text"
                value={form.programName}
                onChange={(e) => {
                  setForm({ ...form, programName: e.target.value });
                  if (errors.programName) setErrors((prev) => ({ ...prev, programName: undefined }));
                }}
                placeholder="e.g., BioAI Summer Research Lab"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
              {errors.programName && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.programName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="custom-institution"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Institution / Host Lab *
              </label>
              <input
                id="custom-institution"
                type="text"
                value={form.institution}
                onChange={(e) => {
                  setForm({ ...form, institution: e.target.value });
                  if (errors.institution) setErrors((prev) => ({ ...prev, institution: undefined }));
                }}
                placeholder="e.g., Johns Hopkins University"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
              {errors.institution && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.institution}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="custom-deadline"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Application Deadline *
              </label>
              <input
                id="custom-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => {
                  setForm({ ...form, deadline: e.target.value });
                  if (errors.deadline) setErrors((prev) => ({ ...prev, deadline: undefined }));
                }}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
              {errors.deadline && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.deadline}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="custom-field"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Research Field
              </label>
              <select
                id="custom-field"
                value={form.field}
                onChange={(e) => setForm({ ...form, field: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {RESEARCH_FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-priority"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Priority Tier
              </label>
              <select
                id="custom-priority"
                value={form.priority}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value as ApplicationPriority,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="Reach">Reach</option>
                <option value="Target">Target</option>
                <option value="Safety">Safety</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="custom-level"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Eligibility Level
              </label>
              <select
                id="custom-level"
                value={form.level}
                onChange={(e) =>
                  setForm({ ...form, level: e.target.value as StudentLevel })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="High School">High School</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Both">Both</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-format"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Format
              </label>
              <select
                id="custom-format"
                value={form.format}
                onChange={(e) =>
                  setForm({ ...form, format: e.target.value as ProgramFormat })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="Residential">Residential</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-stipend"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Stipend or Cost
              </label>
              <input
                id="custom-stipend"
                type="text"
                value={form.stipendOrCost}
                onChange={(e) => setForm({ ...form, stipendOrCost: e.target.value })}
                placeholder="e.g., $6,000 stipend"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-location"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Location
              </label>
              <input
                id="custom-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Baltimore, MD"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label
                htmlFor="custom-pi"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Target Lab / Principal Investigator
              </label>
              <input
                id="custom-pi"
                type="text"
                value={form.targetLabOrPI}
                onChange={(e) => setForm({ ...form, targetLabOrPI: e.target.value })}
                placeholder="e.g., Prof. Elena Rivera"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-dates"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Program Dates
              </label>
              <input
                id="custom-dates"
                type="text"
                value={form.programDates}
                onChange={(e) => setForm({ ...form, programDates: e.target.value })}
                placeholder="e.g., Jun 15 – Aug 7, 2027"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label
                htmlFor="custom-url"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Application Portal URL
              </label>
              <input
                id="custom-url"
                type="url"
                value={form.officialUrl}
                onChange={(e) => {
                  setForm({ ...form, officialUrl: e.target.value });
                  if (errors.officialUrl) setErrors((prev) => ({ ...prev, officialUrl: undefined }));
                }}
                placeholder="https://university.edu/summer-program"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
              {errors.officialUrl && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.officialUrl}
                </p>
              )}
            </div>
          </div>

          {/* Interactive Click-Off Program Requirements */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">
                  Program Requirements
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any item on or off depending on what this program requires (e.g., click off Recommendation Letters if none are needed).
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-[#2563EB] whitespace-nowrap shrink-0 pt-0.5">
                {enabledCount} selected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {requirements.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={opt.enabled}
                  onClick={() => toggleRequirement(opt.key)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                    opt.enabled
                      ? 'bg-[#EFF6FF] border-[#2563EB] text-slate-900'
                      : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold truncate ${
                        opt.enabled ? 'text-slate-900' : 'text-slate-500 line-through'
                      }`}
                    >
                      {opt.label}
                    </p>
                    {opt.detail && (
                      <p className="text-[11px] text-slate-500 truncate">
                        {opt.enabled ? opt.detail : 'Not required (clicked off)'}
                      </p>
                    )}
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                      opt.enabled
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>

            {customReqs.length > 0 && (
              <div className="space-y-1.5">
                {customReqs.map((req, idx) => (
                  <div
                    key={`${req}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-[#EFF6FF] border border-[#2563EB]/40 rounded-lg text-xs text-slate-800"
                  >
                    <span>{req}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomRequirement(idx)}
                      aria-label={`Remove ${req}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <label htmlFor="modal-custom-req" className="sr-only">
                Add custom requirement
              </label>
              <input
                id="modal-custom-req"
                type="text"
                value={newCustomReq}
                onChange={(e) => setNewCustomReq(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomRequirement();
                  }
                }}
                placeholder="Add another requirement (e.g., Portfolio link or Writing sample)..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
              <button
                type="button"
                onClick={handleAddCustomRequirement}
                className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-notes"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Notes
            </label>
            <textarea
              id="custom-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Faculty contacts, stipend details, or submission reminders..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
