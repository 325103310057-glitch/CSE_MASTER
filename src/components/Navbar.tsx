import React, { useState } from 'react';
import { Menu, X, Download, Smartphone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export type AppSection =
  | 'home'
  | 'academies'
  | 'youtube'
  | 'certificates'
  | 'dsa-practice'
  | 'coding-lab'
  | 'assessments'
  | 'project-lab'
  | 'ai-tutor'
  | 'placement'
  | 'dashboard'
  | 'admin';

interface NavbarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className={`inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs font-medium' : 'px-4 py-2 text-xs font-medium'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Install on iOS
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-[#0D111A] p-6">
              <h3 className="text-lg font-semibold text-white font-display">Install CSE MASTER</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                1. Tap the <strong className="text-white">Share</strong> icon in Safari.
                <br />
                2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-violet-600 hover:bg-violet-500 py-2.5 text-sm font-medium text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 rounded-lg border border-amber-500/40 bg-[#1A160B] px-3.5 py-2 text-xs font-medium text-amber-200">
      Offline mode — showing cached content
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({ activeSection, onNavigate, onOpenAuth }) => {
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'academies', label: 'Academies' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'certificates', label: 'Certificates' },
    { id: 'dsa-practice', label: 'Practice' },
    { id: 'placement', label: 'Placement' },
  ];

  const isLabsActive =
    activeSection === 'dsa-practice' ||
    activeSection === 'coding-lab' ||
    activeSection === 'assessments' ||
    activeSection === 'project-lab' ||
    activeSection === 'ai-tutor';

  const handleNav = (id: AppSection) => {
    onNavigate(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#07090F]/90 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          onClick={() => handleNav('home')}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-violet-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          CSE MASTER
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const active = item.id === 'dsa-practice' ? isLabsActive : activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-violet-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              onClick={() => handleNav(activeSection === 'dashboard' && isAdmin ? 'admin' : 'dashboard')}
              className="px-4 py-2 text-xs font-medium text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {(user.displayName || 'Workspace').split(' ')[0]}
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-medium text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Learning
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 -mr-2 text-slate-300 hover:text-white transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#0A0E17] px-5 py-4 space-y-2">
          {[
            { id: 'home' as AppSection, label: 'Home' },
            { id: 'academies' as AppSection, label: '12 Academies' },
            { id: 'youtube' as AppSection, label: 'YouTube Learning Centre' },
            { id: 'certificates' as AppSection, label: 'Free Certificates' },
            { id: 'dsa-practice' as AppSection, label: 'DSA & LeetCode Practice' },
            { id: 'coding-lab' as AppSection, label: 'Online Coding Lab' },
            { id: 'ai-tutor' as AppSection, label: 'CSE AI Mentor' },
            { id: 'assessments' as AppSection, label: 'Coding Assessments' },
            { id: 'project-lab' as AppSection, label: 'Project Lab' },
            { id: 'placement' as AppSection, label: 'Placement Prep' },
            { id: 'dashboard' as AppSection, label: 'Dashboard' },
            ...(isAdmin ? [{ id: 'admin' as AppSection, label: 'Admin Console' }] : []),
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeSection === item.id
                  ? 'bg-violet-600/20 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-3">
            {!user && (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="flex-1 py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white"
              >
                Sign In
              </button>
            )}
            <PWAInstallButton compact />
          </div>
        </div>
      )}
    </header>
  );
};
