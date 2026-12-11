import React, { useEffect, useState } from 'react';
import { Check, LogOut, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  EssayDraft,
  Recommender,
  ResearchApplication,
  UserProfile,
} from '../types/tracker';
import { computeDashboardMetrics } from '../utils/trackerLogic';

interface ProfileViewProps {
  user: User | null;
  profile: UserProfile | null;
  applications: ResearchApplication[];
  essays: EssayDraft[];
  recommenders: Recommender[];
  onSaveProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'schoolName'
        | 'schoolLevel'
        | 'graduationYear'
        | 'gpa'
        | 'location'
        | 'primaryInterest'
        | 'bio'
      >
    >
  ) => Promise<void>;
  onSignOut: () => void;
}

export function ProfileView({
  user,
  profile,
  applications,
  essays,
  recommenders,
  onSaveProfile,
  onSignOut,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [schoolLevel, setSchoolLevel] = useState<'High School' | 'Undergraduate'>(
    profile?.schoolLevel || 'High School'
  );
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '2027');
  const [gpa, setGpa] = useState(profile?.gpa || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [primaryInterest, setPrimaryInterest] = useState(profile?.primaryInterest || '');
  const [bio, setBio] = useState(profile?.bio || '');

  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setSchoolName(profile.schoolName || '');
      setSchoolLevel(profile.schoolLevel || 'High School');
      setGraduationYear(profile.graduationYear || '2027');
      setGpa(profile.gpa || '');
      setLocation(profile.location || '');
      setPrimaryInterest(profile.primaryInterest || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  const metrics = computeDashboardMetrics(applications, essays, recommenders);
  const email = user?.email || profile?.email || 'Not signed in';
  const photoUrl = user?.photoURL || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!displayName.trim()) {
      setFormError('Full name is required.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        displayName,
        schoolName,
        schoolLevel,
        graduationYear,
        gpa,
        location,
        primaryInterest,
        bio,
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            My Profile
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your student background, academic details, and Google account settings.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Account Overview Card */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {photoUrl && !avatarError ? (
                <img
                  src={photoUrl}
                  alt={displayName || 'User avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-6 h-6 text-slate-500" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-900 truncate">
                {displayName || 'Student Researcher'}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{email}</span>
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Authentication</span>
              <span className="font-medium text-emerald-700 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Google Account</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Academic Level</span>
              <span className="font-medium text-slate-800">{schoolLevel}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Tracked Programs</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {metrics.totalTracked}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Tasks Completed</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {metrics.completedTasks} / {metrics.totalTasks}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Essays Finalized</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {metrics.finalEssays} / {metrics.totalEssays}
              </span>
            </div>
          </div>
        </section>

        {/* Editable Academic & Research Details Form */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-bold text-slate-900">
                Academic & Student Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep your school information, GPA, and research interests saved for quick reference across applications.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Full Name *
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Google Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  disabled
                  className="w-full px-3 py-2 text-sm bg-slate-100 text-slate-500 border border-slate-200 rounded-lg cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-school"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Current School / University
                </label>
                <input
                  id="profile-school"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g., Westlake Preparatory Academy"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  City & State
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., San Jose, CA"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="profile-level"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Academic Level
                </label>
                <select
                  id="profile-level"
                  value={schoolLevel}
                  onChange={(e) =>
                    setSchoolLevel(
                      e.target.value as 'High School' | 'Undergraduate'
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                >
                  <option value="High School">High School</option>
                  <option value="Undergraduate">Undergraduate</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-grad-year"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Graduation Year
                </label>
                <input
                  id="profile-grad-year"
                  type="text"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="e.g., 2027"
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-gpa"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  GPA
                </label>
                <input
                  id="profile-gpa"
                  type="text"
                  value={gpa}
                  onChange={(e) => setGpa(e.target.value)}
                  placeholder="e.g., 4.0 / 4.0"
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-interest"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Primary Research Interests
              </label>
              <input
                id="profile-interest"
                type="text"
                value={primaryInterest}
                onChange={(e) => setPrimaryInterest(e.target.value)}
                placeholder="e.g., Computational Biology, Machine Learning, Robotics"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Research Background & Goals
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Summarize relevant coursework, lab skills (Python, R, wet-lab assays), and summer goals..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              {savedFlag ? (
                <span className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>Profile saved</span>
                </span>
              ) : (
                <span className="text-xs text-slate-400">
                  Changes sync to your Google account
                </span>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
