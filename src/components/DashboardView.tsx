import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  Code2,
  ExternalLink,
  History,
  LogOut,
  MessageSquareCode,
  Play,
  Shield,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Tv,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import {
  getYouTubeThumbnailUrl,
  rankYouTubeRecommendations,
} from '../data/youtube';
import type { AppSection } from './Navbar';
import { PWAInstallButton } from './Navbar';

type YouTubePresetTab = 'overview' | 'subjects' | 'syllabi' | 'channels' | 'library' | 'saved';

interface DashboardViewProps {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
  onOpenYouTube?: (preset?: {
    academyId?: string;
    subject?: string;
    tab?: YouTubePresetTab;
  }) => void;
  onPracticeProblem?: (problemId: string, language?: string) => void;
}

const DASHBOARD_QUICK_SUBJECTS = [
  'C',
  'C++',
  'Java',
  'Python',
  'JavaScript',
  'SQL',
  'Data Structures and Algorithms',
  'DBMS',
  'Operating Systems',
  'Computer Networks',
  'Web Development',
  'Machine Learning',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenAuth,
  onOpenYouTube,
  onPracticeProblem,
}) => {
  const { user, profile, isAdmin, signOut, updateUserPreferences } = useAuth();
  const {
    enrollments,
    codeSubmissions,
    projectSubmissions,
    certificateRecords,
    youtubeCatalog,
    youtubeChannels,
    youtubeProgress,
    problemCatalog,
    problemProgress,
    assessmentResults,
    notifications,
    metrics,
    markNotificationRead,
    dismissNotification,
  } = useLearning();

  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const [targetRole, setTargetRole] = useState(profile?.targetRole || 'Software Development Engineer');
  const [primaryStack, setPrimaryStack] = useState(profile?.primaryStack || 'Full-Stack TypeScript');
  const [dailyGoal, setDailyGoal] = useState(profile?.dailyGoalMinutes || 90);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefMessage, setPrefMessage] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-white">Your Student Dashboard</h1>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          Sign in to track real enrollments, lesson completions, coding submissions, project reviews, free certificates, and notifications synchronized across devices.
        </p>
        <button
          onClick={onOpenAuth}
          className="mt-7 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition-colors cursor-pointer"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  const skillData = [
    { name: 'DSA', score: metrics.dsaScore },
    { name: 'Core CS', score: metrics.coreCsScore },
    { name: 'Projects', score: metrics.projectScore },
    { name: 'Quizzes', score: metrics.quizScore },
    { name: 'Certs', score: metrics.certScore },
  ];

  const openYouTubeHub = (preset?: {
    academyId?: string;
    subject?: string;
    tab?: YouTubePresetTab;
  }) => {
    if (onOpenYouTube) {
      onOpenYouTube(preset);
    } else {
      onNavigate('youtube');
    }
  };

  const progressEntries = Object.values(youtubeProgress).sort(
    (a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)
  );
  const continueWatching = progressEntries
    .filter((entry) => entry.status === 'In Progress')
    .slice(0, 3);
  const recentlyWatched = progressEntries.slice(0, 5);
  const savedVideoRecords = progressEntries.filter((entry) => entry.bookmarked).slice(0, 4);
  const completedVideoIds = progressEntries
    .filter((entry) => entry.status === 'Completed')
    .map((entry) => entry.resourceId);
  const savedVideoIds = progressEntries
    .filter((entry) => entry.bookmarked)
    .map((entry) => entry.resourceId);
  const activeCatalog = youtubeCatalog.filter((r) => r.status === 'Verified Active');
  const recommendedVideos = rankYouTubeRecommendations(activeCatalog, {
    targetRole: profile?.targetRole,
    enrolledAcademyIds: enrollments.map((e) => e.academyId),
    completedResourceIds: completedVideoIds,
    savedResourceIds: savedVideoIds,
    solvedProblemsCount: metrics.solvedProblemsCount,
  }).slice(0, 3);
  const featuredChannels = youtubeChannels.filter((c) => c.published !== false).slice(0, 6);

  // Coding Prep derived state (real records only)
  const publishedProblems = problemCatalog.filter((p) => p.published !== false && !p.archived);
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const dailyChallenge = publishedProblems.length > 0 ? publishedProblems[dayIndex % publishedProblems.length] : null;
  const problemProgressList = Object.values(problemProgress).sort(
    (a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)
  );
  const recentlySolvedProblems = problemProgressList.filter((p) => p.status === 'Solved').slice(0, 4);
  const savedProblemRecords = problemProgressList.filter((p) => p.bookmarked).slice(0, 4);
  const recommendedProblems = publishedProblems
    .filter((p) => problemProgress[p.id]?.status !== 'Solved')
    .sort((a, b) => {
      const aWeak = metrics.weakTopics.includes(a.topic) ? 0 : 1;
      const bWeak = metrics.weakTopics.includes(b.topic) ? 0 : 1;
      return aWeak - bWeak;
    })
    .slice(0, 4);

  const openProblem = (problemId: string) => {
    if (onPracticeProblem) {
      onPracticeProblem(problemId);
    } else {
      onNavigate('coding-lab');
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    setPrefMessage(null);
    try {
      await updateUserPreferences({
        targetRole,
        primaryStack,
        dailyGoalMinutes: Number(dailyGoal) || 60,
      });
      setPrefMessage('Career goals updated.');
    } catch {
      setPrefMessage('Could not save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-400">
            {profile?.targetRole || 'Software Development Engineer'} · {profile?.primaryStack || 'Full-Stack TypeScript'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            Welcome, {profile?.displayName || user.displayName || 'Student'}
          </h1>
          {!user.emailVerified && (
            <p className="mt-2 text-xs text-amber-300">
              Email not yet verified — verify your account to unlock cloud writes.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton compact />
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" /> Admin Console
            </button>
          )}
          <button
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Real Activity KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Readiness Index', value: `${metrics.overallScore}%` },
          { label: 'Lessons Completed', value: String(metrics.completedLessonsCount) },
          { label: 'DSA Problems Solved', value: `${metrics.solvedProblemsCount}/${publishedProblems.length}` },
          { label: 'Assessments Done', value: String(metrics.assessmentsCompletedCount) },
          { label: 'Learning XP', value: String(profile?.totalXp || 0) },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
            <p className="text-xs text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold text-white tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Coding & Interview Shortcuts */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'DSA & LeetCode', sub: `${publishedProblems.length} problems`, icon: Target, action: () => onNavigate('dsa-practice') },
          { label: 'Online Coding Lab', sub: '12 languages', icon: Code2, action: () => onNavigate('coding-lab') },
          { label: 'CSE AI Mentor', sub: 'Hint-first coach', icon: MessageSquareCode, action: () => onNavigate('ai-tutor') },
          { label: 'Assessments', sub: `${assessmentResults.length} runs logged`, icon: Timer, action: () => onNavigate('assessments') },
          { label: 'Interview Prep', sub: 'Placement tracks', icon: Sparkles, action: () => onNavigate('placement') },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={card.action}
              className="text-left rounded-xl border border-slate-800/80 bg-[#0D111A] hover:border-violet-500/50 p-3.5 transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-violet-400 mb-2" />
              <p className="text-xs font-semibold text-white">{card.label}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Daily Coding Challenge + Recommended Problems */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {dailyChallenge && (
          <div className="lg:col-span-5 rounded-2xl border border-violet-500/30 bg-[#0D111A] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-violet-300">
                Daily Coding Challenge
              </p>
              <h2 className="font-display text-xl font-bold text-white">
                {dailyChallenge.leetcodeNumber ? `#${dailyChallenge.leetcodeNumber} ` : ''}
                {dailyChallenge.title}
              </h2>
              <p className="text-xs text-slate-400">
                {dailyChallenge.difficulty} · {dailyChallenge.topic} · {dailyChallenge.pattern}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                {dailyChallenge.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => openProblem(dailyChallenge.id)}
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
              >
                Solve in Coding Lab
              </button>
              <button
                onClick={() => onNavigate('dsa-practice')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                View Library
              </button>
            </div>
          </div>
        )}

        <div className="lg:col-span-7 rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Recommended Interview Problems</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {metrics.bookmarkedProblemsCount} saved
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recommendedProblems.map((p) => (
              <button
                key={p.id}
                onClick={() => openProblem(p.id)}
                className="text-left rounded-xl border border-slate-800 hover:border-cyan-500/45 bg-[#07090F] p-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title}
                  </span>
                  <span
                    className={`text-[10px] font-semibold shrink-0 ${
                      p.difficulty === 'Easy'
                        ? 'text-emerald-400'
                        : p.difficulty === 'Medium'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {p.difficulty}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 truncate">
                  {p.topic} · {p.pattern}
                </p>
              </button>
            ))}
          </div>

          {(recentlySolvedProblems.length > 0 || savedProblemRecords.length > 0 || metrics.weakTopics.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800/70 text-xs">
              <div>
                <p className="text-[11px] font-medium text-emerald-400 mb-1.5">Recently Solved</p>
                {recentlySolvedProblems.length === 0 ? (
                  <p className="text-slate-500">None solved yet</p>
                ) : (
                  <ul className="space-y-1 text-slate-300">
                    {recentlySolvedProblems.slice(0, 3).map((r) => (
                      <li key={r.id} className="truncate">{r.problemTitle}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="text-[11px] font-medium text-cyan-400 mb-1.5">Saved Problems</p>
                {savedProblemRecords.length === 0 ? (
                  <p className="text-slate-500">No bookmarks yet</p>
                ) : (
                  <ul className="space-y-1 text-slate-300">
                    {savedProblemRecords.slice(0, 3).map((r) => (
                      <li key={r.id} className="truncate">{r.problemTitle}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="text-[11px] font-medium text-amber-400 mb-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Weak Topics
                </p>
                {metrics.weakTopics.length === 0 ? (
                  <p className="text-slate-500">Mark Needs Revision in DSA</p>
                ) : (
                  <ul className="space-y-1 text-slate-300">
                    {metrics.weakTopics.slice(0, 3).map((t) => (
                      <li key={t} className="truncate">{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Skill Graph + Enrollments */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
            <h2 className="font-display text-lg font-semibold text-white mb-1">Skill Progress Breakdown</h2>
            <p className="text-xs text-slate-400 mb-5">Computed dynamically from your completed lessons, code runs, projects, quizzes, and certificates.</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#07090F',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#E6E9F2',
                    }}
                  />
                  <Bar dataKey="score" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Enrolled Courses */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white">Enrolled Courses</h2>
              <button
                onClick={() => onNavigate('academies')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Browse Academies
              </button>
            </div>
            {enrollments.length === 0 ? (
              <p className="text-xs text-slate-400">You have not enrolled in any course yet. Open an academy to begin tracking progress.</p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {enrollments.map((enr) => (
                  <div key={enr.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">{enr.courseTitle}</span>
                      <span className="font-mono text-cyan-300 tabular-nums">{enr.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-violet-500 transition-all"
                        style={{ width: `${enr.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Video Learning Hub */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/70 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Video Learning Hub</h2>
                <p className="text-xs text-slate-400 tabular-nums">
                  {activeCatalog.length} verified lectures & playlists · {metrics.savedYouTubeCount} saved · {metrics.completedYouTubeCount} completed
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openYouTubeHub({ tab: 'subjects' })}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/60 text-xs text-slate-200 cursor-pointer"
                >
                  Subject Maps
                </button>
                <button
                  onClick={() => openYouTubeHub({ tab: 'channels' })}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/60 text-xs text-slate-200 cursor-pointer"
                >
                  Channels
                </button>
                <button
                  onClick={() => openYouTubeHub({ tab: 'overview' })}
                  className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer"
                >
                  Open Full Hub
                </button>
              </div>
            </div>

            {continueWatching.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> Continue Watching
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {continueWatching.map((entry) => {
                    const matched = activeCatalog.find((r) => r.id === entry.resourceId);
                    const thumb = matched && !brokenThumbs[matched.id] ? getYouTubeThumbnailUrl(matched) : null;
                    return (
                      <button
                        key={entry.resourceId}
                        onClick={() => openYouTubeHub({ subject: entry.subject, tab: 'library' })}
                        className="text-left rounded-xl border border-slate-800 hover:border-cyan-500/50 bg-[#07090F] overflow-hidden transition-colors cursor-pointer group"
                      >
                        <div className="aspect-video w-full bg-slate-900 relative overflow-hidden">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={entry.resourceTitle}
                              loading="lazy"
                              onError={() =>
                                matched && setBrokenThumbs((prev) => ({ ...prev, [matched.id]: true }))
                              }
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-600">
                              <Play className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <p className="text-xs font-semibold text-white line-clamp-2">{entry.resourceTitle}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{entry.subject} · In Progress</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-violet-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Recommended for You
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recommendedVideos.map(({ item, reason }) => {
                  const thumb = !brokenThumbs[item.id] ? getYouTubeThumbnailUrl(item) : null;
                  return (
                    <button
                      key={item.id}
                      onClick={() => openYouTubeHub({ subject: item.subject, tab: 'subjects' })}
                      className="text-left rounded-xl border border-slate-800 hover:border-violet-500/50 bg-[#07090F] overflow-hidden transition-colors cursor-pointer group"
                    >
                      <div className="aspect-video w-full bg-slate-900 relative overflow-hidden">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={item.title}
                            loading="lazy"
                            onError={() => setBrokenThumbs((prev) => ({ ...prev, [item.id]: true }))}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center px-3 text-center bg-gradient-to-br from-slate-900 to-[#0B0F1A]">
                            <Tv className="w-5 h-5 text-violet-400 mb-1" />
                            <span className="text-[10px] text-slate-400 uppercase tracking-wide">{item.type}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-xs font-semibold text-white line-clamp-2">{item.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.channelName} · {item.subject}
                        </p>
                        <p className="text-[10px] text-cyan-300 truncate">{reason}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
              <p className="text-xs font-medium text-slate-300">Subject-Wise Video Learning</p>
              <div className="flex flex-wrap gap-1.5">
                {DASHBOARD_QUICK_SUBJECTS.map((subj) => (
                  <button
                    key={subj}
                    onClick={() => openYouTubeHub({ subject: subj, tab: 'subjects' })}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#07090F] hover:border-cyan-500/50 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-300">Recommended YouTube Channels</p>
                <button
                  onClick={() => openYouTubeHub({ tab: 'channels' })}
                  className="text-[11px] text-cyan-300 hover:text-white cursor-pointer"
                >
                  View all {youtubeChannels.filter((c) => c.published !== false).length}
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {featuredChannels.map((ch) => (
                  <a
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-slate-800 bg-[#07090F] hover:border-slate-600 p-3 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{ch.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{ch.category}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Submissions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="font-display text-base font-semibold text-white mb-3">Coding Activity</h3>
              {codeSubmissions.length === 0 ? (
                <p className="text-xs text-slate-400">No coding submissions recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {codeSubmissions.slice(0, 5).map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-200 truncate">{s.problemTitle}</span>
                      <span className={s.status === 'Passed' ? 'text-emerald-400 shrink-0' : 'text-slate-400 shrink-0'}>
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="font-display text-base font-semibold text-white mb-3">Project Submissions</h3>
              {projectSubmissions.length === 0 ? (
                <p className="text-xs text-slate-400">No project repositories submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {projectSubmissions.slice(0, 5).map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-200 truncate">{p.projectTitle}</span>
                      <span className={p.status === 'Approved' ? 'text-emerald-400 shrink-0' : 'text-cyan-300 shrink-0'}>
                        {p.status}{typeof p.rubricScore === 'number' ? ` · ${p.rubricScore}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Notifications, Wallet & Career Goals */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-violet-400" /> Notifications
              </h3>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {metrics.unreadNotificationsCount} unread
              </span>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400">You are all caught up.</p>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.read ? 'border-slate-800/70 bg-[#07090F]/50 text-slate-400' : 'border-violet-500/30 bg-violet-500/10 text-slate-200'
                    }`}
                  >
                    <p className="font-semibold text-white">{n.title}</p>
                    <p className="mt-1 leading-relaxed">{n.body}</p>
                    <div className="mt-2 flex items-center gap-3">
                      {!n.read && (
                        <button
                          onClick={() => void markNotificationRead(n.id)}
                          className="inline-flex items-center gap-1 text-cyan-300 hover:text-white cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Mark read
                        </button>
                      )}
                      <button
                        onClick={() => void dismissNotification(n.id)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
                <History className="w-4 h-4 text-cyan-400" /> Recently Watched & Saved
              </h3>
              <button
                onClick={() => openYouTubeHub({ tab: 'saved' })}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Open Saved
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-800 bg-[#07090F] px-3 py-2 flex items-center justify-between">
                <span className="text-slate-400 inline-flex items-center gap-1"><Bookmark className="w-3 h-3" /> Saved</span>
                <span className="font-mono text-white tabular-nums">{metrics.savedYouTubeCount}</span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090F] px-3 py-2 flex items-center justify-between">
                <span className="text-slate-400 inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> Done</span>
                <span className="font-mono text-emerald-300 tabular-nums">{metrics.completedYouTubeCount}</span>
              </div>
            </div>
            {recentlyWatched.length === 0 ? (
              <p className="text-xs text-slate-400">
                Save videos or mark lessons completed inside the Video Learning Hub to track them here.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {recentlyWatched.map((y) => (
                  <button
                    key={y.resourceId}
                    onClick={() => openYouTubeHub({ subject: y.subject, tab: 'saved' })}
                    className="w-full py-2 flex items-center justify-between text-xs gap-2 text-left hover:text-white cursor-pointer"
                  >
                    <span className="text-slate-200 truncate">{y.resourceTitle}</span>
                    <span className={y.status === 'Completed' ? 'text-emerald-400 shrink-0' : 'text-cyan-300 shrink-0'}>
                      {y.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {savedVideoRecords.length > 0 && (
              <div className="pt-2 border-t border-slate-800/70">
                <p className="text-[11px] text-slate-400 mb-1.5">Quick Bookmarks</p>
                <div className="flex flex-wrap gap-1.5">
                  {savedVideoRecords.map((s) => (
                    <button
                      key={`bm-${s.resourceId}`}
                      onClick={() => openYouTubeHub({ subject: s.subject, tab: 'saved' })}
                      className="text-[10px] px-2 py-1 rounded border border-slate-800 bg-[#07090F] text-slate-300 hover:border-violet-500/50 truncate max-w-full cursor-pointer"
                    >
                      {s.resourceTitle}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
            <h3 className="font-display text-base font-semibold text-white mb-3">Certificate Wallet</h3>
            {Object.values(certificateRecords).length === 0 ? (
              <p className="text-xs text-slate-400">Save or complete verified free courses inside the Certificate Centre.</p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {Object.values(certificateRecords).slice(0, 6).map((c) => (
                  <div key={c.certId} className="py-2.5 flex items-center justify-between text-xs gap-2">
                    <span className="text-slate-200 truncate">{c.title}</span>
                    <span className={c.status === 'Completed' ? 'text-emerald-400 shrink-0' : 'text-slate-400 shrink-0'}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={(e) => void handleSavePrefs(e)} className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Career Targets</h3>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Target Role</label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Primary Stack</label>
              <input
                type="text"
                value={primaryStack}
                onChange={(e) => setPrimaryStack(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Daily Study Target (minutes)</label>
              <input
                type="number"
                min={10}
                max={720}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white tabular-nums focus:outline-none focus:border-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingPrefs}
              className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer"
            >
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
            {prefMessage && <p className="text-xs text-emerald-300">{prefMessage}</p>}
          </form>
        </div>
      </div>
    </div>
  );
};
