import React, { useState } from 'react';
import { Calendar, CheckCircle2, FileText, FolderKanban } from 'lucide-react';
import emblemSrc from '../assets/images/labbara_emblem_1796954962750.jpg';
import morningBannerSrc from '../assets/images/dashboard_morning_banner_1797030058640.jpg';

interface GoogleAuthGateProps {
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  onSignIn: () => void;
}

const EMBLEM_SRC = emblemSrc;
const BANNER_SRC = morningBannerSrc;

export function GoogleAuthGate({
  authReady,
  signingIn,
  authError,
  onSignIn,
}: GoogleAuthGateProps) {
  const [emblemError, setEmblemError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#182235] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 w-full max-w-md text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 mx-auto animate-pulse" />
          <p className="font-display text-base font-semibold text-slate-900">
            Loading LabBara...
          </p>
          <p className="text-xs text-slate-500">Checking your Google session</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#182235] flex flex-col lg:flex-row">
      {/* Left Narrative Column */}
      <div className="lg:w-7/12 p-8 sm:p-12 lg:p-16 flex flex-col justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            {!emblemError ? (
              <img
                src={EMBLEM_SRC}
                alt="LabBara emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display text-sm font-bold text-white">LB</span>
            )}
          </div>
          <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
            LabBara
          </span>
        </div>

        <div className="max-w-xl py-10 space-y-6">
          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance leading-tight">
              Your summer research applications, deadlines, and essays in one planner
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Built for high school and undergraduate students applying to STEM labs, fellowships, and summer institutes. Track custom requirements, timelines, essays, and teacher recommendations with cloud sync.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <FolderKanban className="w-4 h-4 text-[#60A5FA]" />
                <span>Custom Requirements</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Toggle off recommendation letters, test scores, or essays for each program you add.
              </p>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calendar className="w-4 h-4 text-[#60A5FA]" />
                <span>Visual Planner Timeline</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                See overdue items, today&apos;s priorities, and upcoming cutoffs on a chronological track.
              </p>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <FileText className="w-4 h-4 text-[#60A5FA]" />
                <span>Essays & Recommenders</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Draft statements with word-limit tracking and follow up on teacher letters on time.
              </p>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
                <span>18 Curated Programs</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Browse RSI, SIMR, MITES, Caltech SURF, NIH SIP, NASA OSTEM, and more.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Private to your Google account · Synced automatically with Cloud Firestore
        </p>
      </div>

      {/* Right Sign-In Card Column */}
      <div className="lg:w-5/12 bg-white flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 h-40">
            {!bannerError ? (
              <img
                src={BANNER_SRC}
                alt="Morning hills illustration with capybara scholar"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover object-right"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-amber-50 to-blue-50" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Sign in to continue
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in or create your LabBara workspace with your Google account to save applications, planner tasks, and profile details.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <p className="text-xs text-slate-500 text-center">
            Your applications, essays, and deadlines remain strictly private to your signed-in account.
          </p>
        </div>
      </div>
    </div>
  );
}
