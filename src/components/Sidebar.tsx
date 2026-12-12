import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  FolderKanban,
  Home,
  LogOut,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import emblemSrc from '../assets/images/labbara_emblem_1796954962750.jpg';
import type { ActiveTab, UserProfile } from '../types/tracker';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  applicationCount: number;
  directoryCount: number;
  essayCount: number;
  recommenderCount: number;
  user: User | null;
  profile: UserProfile | null;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const EMBLEM_SRC = emblemSrc;

export function Sidebar({
  activeTab,
  onSelectTab,
  applicationCount,
  directoryCount,
  essayCount,
  recommenderCount,
  user,
  profile,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [emblemError, setEmblemError] = useState(false);

  const primaryNav: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'planner', label: 'Planner', icon: Calendar },
  ];

  const myAppNav: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    {
      id: 'applications',
      label: 'Program List',
      icon: FolderKanban,
      count: applicationCount,
    },
    {
      id: 'materials',
      label: 'Essays & Recs',
      icon: FileText,
      count: essayCount + recommenderCount,
    },
  ];

  const discoverNav: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'directory',
      label: 'Summer Programs',
      icon: BookOpen,
      count: directoryCount,
    },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const renderNavButton = (item: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
          isActive
            ? 'bg-[#2B3950] text-white'
            : 'text-slate-300 hover:text-white hover:bg-white/5'
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate whitespace-nowrap">{item.label}</span>
        </span>
        {typeof item.count === 'number' && (
          <span
            className={`font-mono-tabular text-xs ml-2 shrink-0 ${
              isActive ? 'text-slate-200 font-semibold' : 'text-slate-400'
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  const displayName =
    profile?.displayName || user?.displayName || 'Student Researcher';
  const email = user?.email || profile?.email || '';

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#182235] text-slate-200 w-60 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-lg"
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/15 bg-white/10 shrink-0 flex items-center justify-center">
            {!emblemError ? (
              <img
                src={EMBLEM_SRC}
                alt="LabBara emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display font-bold text-xs text-white">LB</span>
            )}
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            LabBara
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav aria-label="Primary" className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
        <div className="space-y-1">
          {primaryNav.map(renderNavButton)}
        </div>

        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400">
            My Application
          </p>
          <div className="space-y-1">{myAppNav.map(renderNavButton)}</div>
        </div>

        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400">
            Discover
          </p>
          <div className="space-y-1">{discoverNav.map(renderNavButton)}</div>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('profile')}
          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/5 transition-colors"
        >
          <p className="text-xs font-semibold text-white truncate">{displayName}</p>
          {email && <p className="text-xs text-slate-400 truncate">{email}</p>}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
