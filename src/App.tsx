import React, { useState, useCallback } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { LearningProvider } from './contexts/LearningContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, OfflineIndicator, type AppSection } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { AcademiesView } from './components/AcademiesView';
import { CertificationsView } from './components/CertificationsView';
import { DSAPracticeView } from './components/DSAPracticeView';
import { CodingLabView } from './components/CodingLabView';
import { AssessmentsView } from './components/AssessmentsView';
import { ProjectLabView } from './components/ProjectLabView';
import { AITutorView } from './components/AITutorView';
import { PlacementView } from './components/PlacementView';
import { DashboardView } from './components/DashboardView';
import { AdminView } from './components/AdminView';
import { YouTubeView } from './components/YouTubeView';

function CSEMasterShell() {
  const [section, setSection] = useState<AppSection>('home');
  const [authOpen, setAuthOpen] = useState(false);
  const [selectedAcademyId, setSelectedAcademyId] = useState<string | null>(null);
  const [activeProblemId, setActiveProblemId] = useState<string | undefined>(undefined);
  const [activeLanguage, setActiveLanguage] = useState<string | undefined>(undefined);
  const [youtubePreset, setYoutubePreset] = useState<{
    academyId?: string;
    subject?: string;
    tab?: 'overview' | 'subjects' | 'syllabi' | 'channels' | 'library' | 'saved';
  } | null>(null);

  const navigate = useCallback((next: AppSection) => {
    setSection(next);
    if (next !== 'academies') {
      setSelectedAcademyId(null);
    }
    if (next !== 'youtube') {
      setYoutubePreset(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectAcademy = useCallback((academyId: string) => {
    setSelectedAcademyId(academyId);
    setSection('academies');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenYouTube = useCallback(
    (preset?: {
      academyId?: string;
      subject?: string;
      tab?: 'overview' | 'subjects' | 'syllabi' | 'channels' | 'library' | 'saved';
    }) => {
      setYoutubePreset(preset || null);
      setSection('youtube');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handlePracticeProblem = useCallback((problemId: string, language?: string) => {
    setActiveProblemId(problemId);
    if (language) setActiveLanguage(language);
    setSection('coding-lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAskAI = useCallback(() => {
    setSection('ai-tutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const inPracticeSuite =
    section === 'dsa-practice' ||
    section === 'coding-lab' ||
    section === 'assessments' ||
    section === 'project-lab' ||
    section === 'ai-tutor';

  return (
    <div className="min-h-screen bg-[#07090F] text-[#E6E9F2] flex flex-col">
      <Navbar
        activeSection={section}
        onNavigate={navigate}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {/* Contextual Practice Suite Sub-Navigation */}
      {inPracticeSuite && (
        <div className="border-b border-slate-800/70 bg-[#0A0D15]">
          <div className="max-w-[1400px] mx-auto px-5 md:px-8 h-12 flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'dsa-practice', label: 'DSA Practice' },
                { id: 'coding-lab', label: 'Online Coding Lab' },
                { id: 'ai-tutor', label: 'CSE AI Mentor' },
                { id: 'assessments', label: 'Assessments' },
                { id: 'project-lab', label: 'Project Lab' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigate(tab.id)}
                className={`h-full relative text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === tab.id ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
                {section === tab.id && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-cyan-400" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="flex-1">
        {section === 'home' && (
          <HomeView
            onNavigate={navigate}
            onSelectAcademy={handleSelectAcademy}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {section === 'academies' && (
          <AcademiesView
            initialAcademyId={selectedAcademyId}
            onAskAI={handleAskAI}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {section === 'youtube' && (
          <YouTubeView
            initialAcademyId={youtubePreset?.academyId}
            initialSubject={youtubePreset?.subject}
            initialTab={youtubePreset?.tab}
            onOpenAuth={() => setAuthOpen(true)}
            onOpenAcademy={handleSelectAcademy}
            onOpenCodingLab={() => navigate('coding-lab')}
            onOpenProjectLab={() => navigate('project-lab')}
          />
        )}
        {section === 'certificates' && (
          <CertificationsView onOpenAuth={() => setAuthOpen(true)} />
        )}
        {section === 'dsa-practice' && (
          <DSAPracticeView
            onPracticeProblem={handlePracticeProblem}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {section === 'coding-lab' && (
          <CodingLabView
            onOpenAuth={() => setAuthOpen(true)}
            initialProblemId={activeProblemId}
            initialLanguage={activeLanguage}
            onOpenDSA={() => navigate('dsa-practice')}
          />
        )}
        {section === 'assessments' && (
          <AssessmentsView
            onPracticeProblem={handlePracticeProblem}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {section === 'project-lab' && (
          <ProjectLabView onOpenAuth={() => setAuthOpen(true)} />
        )}
        {section === 'ai-tutor' && (
          <AITutorView
            onOpenAuth={() => setAuthOpen(true)}
            onPracticeProblem={handlePracticeProblem}
          />
        )}
        {section === 'placement' && <PlacementView onNavigate={navigate} />}
        {section === 'dashboard' && (
          <DashboardView
            onNavigate={navigate}
            onOpenAuth={() => setAuthOpen(true)}
            onOpenYouTube={handleOpenYouTube}
            onPracticeProblem={handlePracticeProblem}
          />
        )}
        {section === 'admin' && <AdminView />}
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LearningProvider>
          <CSEMasterShell />
        </LearningProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
