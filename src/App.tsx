import { useMemo, useState } from 'react';
import { Menu, Plus, Search, User as UserIcon, X } from 'lucide-react';
import { AddDeadlineModal } from './components/AddDeadlineModal';
import { AddProgramModal } from './components/AddProgramModal';
import { ApplicationDetailDrawer } from './components/ApplicationDetailDrawer';
import { ApplicationsView } from './components/ApplicationsView';
import { DeadlinesView } from './components/DeadlinesView';
import { DirectoryView } from './components/DirectoryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleAuthGate } from './components/GoogleAuthGate';
import { MaterialsView } from './components/MaterialsView';
import { OverviewView } from './components/OverviewView';
import { ProfileView } from './components/ProfileView';
import { Sidebar } from './components/Sidebar';
import { DIRECTORY_PROGRAMS } from './data/programs';
import { useTrackerStore } from './hooks/useTrackerStore';
import type { ActiveTab } from './types/tracker';
import type { TodayTaskItem } from './utils/trackerLogic';

function TrackerWorkspace() {
  const store = useTrackerStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deadlineModalOpen, setDeadlineModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  const selectedApplication = useMemo(
    () => store.applications.find((a) => a.id === selectedAppId) || null,
    [store.applications, selectedAppId]
  );

  const selectedAppEssays = useMemo(
    () =>
      selectedApplication
        ? store.essays.filter((e) => e.applicationId === selectedApplication.id)
        : [],
    [store.essays, selectedApplication]
  );

  if (!store.isAuthenticated) {
    return (
      <GoogleAuthGate
        authReady={store.authReady}
        signingIn={store.signingIn}
        authError={store.authError}
        onSignIn={() => void store.signInWithGoogle()}
      />
    );
  }

  const handleToggleTodayTask = async (item: TodayTaskItem) => {
    if (item.source === 'plannerTask' && item.taskId) {
      await store.togglePlannerTask(item.taskId);
    } else if (
      item.source === 'checklist' &&
      item.applicationId &&
      item.checklistItemId
    ) {
      await store.toggleChecklistItem(item.applicationId, item.checklistItemId);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab !== 'directory' && activeTab !== 'applications') {
      setActiveTab('directory');
    }
  };

  const displayName =
    store.userProfile?.displayName ||
    store.user?.displayName ||
    'Student Researcher';
  const photoUrl = store.user?.photoURL || '';

  return (
    <div className="min-h-screen flex bg-[#182235] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        applicationCount={store.applications.length}
        directoryCount={DIRECTORY_PROGRAMS.length}
        essayCount={store.essays.length}
        recommenderCount={store.recommenders.length}
        user={store.user}
        profile={store.userProfile}
        onSignOut={() => void store.signOutUser()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Dark Navy Workspace Bar */}
        <header className="h-14 bg-[#182235] text-white px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
              <label htmlFor="workspace-search" className="sr-only">
                Search programs
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="workspace-search"
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setGlobalSearch(val);
                  if (
                    val.trim() &&
                    activeTab !== 'directory' &&
                    activeTab !== 'applications'
                  ) {
                    setActiveTab('directory');
                  }
                }}
                placeholder="Search summer programs..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#24324B] text-white placeholder:text-slate-400 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add application</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              aria-label="Open My Profile"
              title={displayName}
              className={`w-8 h-8 rounded-full overflow-hidden border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-[#60A5FA] ring-2 ring-[#60A5FA]/40'
                  : 'border-white/20 hover:border-white/50'
              } bg-[#24324B]`}
            >
              {photoUrl && !avatarError ? (
                <img
                  src={photoUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-slate-200" />
              )}
            </button>
          </div>
        </header>

        {/* Rounded White Workspace Sheet Matching Appybara */}
        <div className="flex-1 bg-white lg:rounded-tl-2xl overflow-x-hidden">
          <main className="w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-7 space-y-6">
            {store.authError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-red-700"
              >
                <span>{store.authError}</span>
                <button
                  type="button"
                  onClick={store.clearSyncNotice}
                  aria-label="Dismiss error"
                  className="p-1 hover:bg-red-100 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {store.syncNotice && (
              <div
                role="status"
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-slate-700"
              >
                <span>{store.syncNotice}</span>
                <button
                  type="button"
                  onClick={store.clearSyncNotice}
                  aria-label="Dismiss notice"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {store.cloudLoading ? (
              <div className="space-y-5" aria-busy="true" aria-label="Loading workspace">
                <div className="h-44 bg-slate-100 rounded-2xl animate-pulse" />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 h-64 bg-slate-100 rounded-2xl animate-pulse" />
                  <div className="lg:col-span-5 h-64 bg-slate-100 rounded-2xl animate-pulse" />
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <OverviewView
                    profile={store.userProfile}
                    applications={store.applications}
                    plannerTasks={store.plannerTasks}
                    onNavigate={setActiveTab}
                    onSelectApplication={(appId) => setSelectedAppId(appId)}
                    onOpenAddModal={() => setAddModalOpen(true)}
                    onOpenAddDeadlineModal={() => setDeadlineModalOpen(true)}
                    onToggleTodayTask={handleToggleTodayTask}
                  />
                )}

                {activeTab === 'planner' && (
                  <DeadlinesView
                    applications={store.applications}
                    recommenders={store.recommenders}
                    plannerTasks={store.plannerTasks}
                    onNavigate={setActiveTab}
                    onSelectApplication={(appId) => setSelectedAppId(appId)}
                    onToggleTask={store.togglePlannerTask}
                    onDeleteTask={store.deletePlannerTask}
                    onOpenAddDeadlineModal={() => setDeadlineModalOpen(true)}
                    onSuggestTasks={store.addSuggestedPlannerTasks}
                  />
                )}

                {activeTab === 'profile' && (
                  <ProfileView
                    user={store.user}
                    profile={store.userProfile}
                    applications={store.applications}
                    essays={store.essays}
                    recommenders={store.recommenders}
                    onSaveProfile={store.updateUserProfile}
                    onSignOut={() => void store.signOutUser()}
                  />
                )}

                {activeTab === 'applications' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h1 className="font-display text-2xl font-bold text-slate-900">
                          Program List
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                          Track your summer research applications, checklists, and target labs.
                        </p>
                      </div>
                    </div>
                    <ApplicationsView
                      applications={store.applications}
                      externalSearch={globalSearch}
                      onSelectApplication={(appId) => setSelectedAppId(appId)}
                      onUpdateStatus={store.updateApplicationStatus}
                      onNavigate={setActiveTab}
                      onOpenAddModal={() => setAddModalOpen(true)}
                    />
                  </div>
                )}

                {activeTab === 'directory' && (
                  <div className="space-y-5">
                    <div>
                      <h1 className="font-display text-2xl font-bold text-slate-900">
                        Summer Programs
                      </h1>
                      <p className="text-sm text-slate-500 mt-0.5">
                        Browse vetted high school and undergraduate summer research fellowships and add them to your tracker.
                      </p>
                    </div>
                    <DirectoryView
                      applications={store.applications}
                      externalSearch={globalSearch}
                      onTrackProgram={store.trackDirectoryProgram}
                      onOpenApplication={(appId) => setSelectedAppId(appId)}
                    />
                  </div>
                )}

                {activeTab === 'materials' && (
                  <div className="space-y-5">
                    <div>
                      <h1 className="font-display text-2xl font-bold text-slate-900">
                        Essays & Recs
                      </h1>
                      <p className="text-sm text-slate-500 mt-0.5">
                        Draft research statements with live word counts and manage recommendation letter requests.
                      </p>
                    </div>
                    <MaterialsView
                      applications={store.applications}
                      essays={store.essays}
                      recommenders={store.recommenders}
                      onAddEssay={store.addEssayDraft}
                      onUpdateEssay={store.updateEssayDraft}
                      onDeleteEssay={store.deleteEssayDraft}
                      onAddRecommender={store.addRecommender}
                      onUpdateRecommender={store.updateRecommender}
                      onDeleteRecommender={store.deleteRecommender}
                    />
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Drawers & Modals */}
      <ApplicationDetailDrawer
        application={selectedApplication}
        essays={selectedAppEssays}
        onClose={() => setSelectedAppId(null)}
        onUpdateDetails={store.updateApplicationDetails}
        onUpdateChecklist={store.updateApplicationChecklist}
        onDeleteApplication={store.deleteApplication}
        onAddEssay={store.addEssayDraft}
        onUpdateEssay={store.updateEssayDraft}
      />

      <AddProgramModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={store.addCustomApplication}
      />

      <AddDeadlineModal
        open={deadlineModalOpen}
        applications={store.applications}
        onClose={() => setDeadlineModalOpen(false)}
        onSubmit={store.addPlannerTask}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TrackerWorkspace />
    </ErrorBoundary>
  );
}
