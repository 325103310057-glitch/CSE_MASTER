import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  Code2,
  Filter,
  StickyNote,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Info,
  Calendar,
  Flame,
  Building2,
  Map as MapIcon,
  Sparkles,
  Award,
  Library,
  ShieldCheck,
} from 'lucide-react';
import {
  ALL_34_DSA_TOPICS,
  IMPORTANCE_TIERS,
  IMPORTANCE_BY_ID,
  TARGET_COMPANIES,
  DSA_ROADMAP_STAGES,
  getProblemImportance,
  getProblemTopics,
  getTodayUtcDateKey,
  computeDeterministicDailySet,
  computeActivityAndStreaks,
  type ExtendedCodingProblem,
  type ImportanceTier,
} from '../data/dsaMetadata';
import { useLearning, type ProblemProgressRecord } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';

interface DSAPracticeViewProps {
  onPracticeProblem: (problemId: string, language?: string) => void;
  onOpenAuth: () => void;
}

type StatusFilter = 'All' | 'Not Started' | 'Attempted' | 'Solved' | 'Needs Revision';
type SubTab = 'library' | 'daily' | 'roadmap' | 'companies';

export const DSAPracticeView: React.FC<DSAPracticeViewProps> = ({
  onPracticeProblem,
  onOpenAuth,
}) => {
  const { user } = useAuth();
  const canWriteData = Boolean(user && user.emailVerified);
  const {
    problemCatalog,
    problemProgress,
    codeSubmissions,
    dailySchedules,
    metrics,
    saveProblemProgress,
  } = useLearning();

  const [subTab, setSubTab] = useState<SubTab>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [importanceFilter, setImportanceFilter] = useState<'All' | ImportanceTier | 'Daily Challenge'>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [companyFilter, setCompanyFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expandedNotesId, setExpandedNotesId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Daily Challenge state anchored to UTC server date
  const [serverTodayKey, setServerTodayKey] = useState<string>(getTodayUtcDateKey(0));
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayUtcDateKey(0));
  const [recentDates, setRecentDates] = useState<string[]>(() =>
    Array.from({ length: 14 }, (_, i) => getTodayUtcDateKey(-i))
  );
  const [singleDailyMode, setSingleDailyMode] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<string>(TARGET_COMPANIES[0].name);

  useEffect(() => {
    let active = true;
    fetch('/api/daily-challenge')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (typeof data?.dateKey === 'string') {
          setServerTodayKey(data.dateKey);
          setSelectedDateKey(data.dateKey);
        }
        if (Array.isArray(data?.recentDates) && data.recentDates.length > 0) {
          setRecentDates(data.recentDates);
        }
      })
      .catch(() => {
        // Fallback to client UTC date string (still deterministic across refreshes)
      });
    return () => {
      active = false;
    };
  }, []);

  const solvedFromSubmissions = useMemo(() => {
    const set = new Set<string>();
    for (const sub of codeSubmissions) {
      if (sub.status === 'Passed') set.add(sub.problemId);
    }
    return set;
  }, [codeSubmissions]);

  const getEffectiveStatus = (problem: ExtendedCodingProblem): ProblemProgressRecord['status'] => {
    const rec = problemProgress[problem.id];
    if (rec?.status) return rec.status;
    if (solvedFromSubmissions.has(problem.id)) return 'Solved';
    return 'Not Started';
  };

  const publishedProblems = useMemo(
    () => problemCatalog.filter((p) => p.published !== false && !p.archived),
    [problemCatalog]
  );

  const problemById = useMemo(
    () => new Map(publishedProblems.map((p) => [p.id, p])),
    [publishedProblems]
  );

  const todayDailySet = useMemo(
    () => computeDeterministicDailySet(serverTodayKey, publishedProblems, dailySchedules[serverTodayKey] || null),
    [serverTodayKey, publishedProblems, dailySchedules]
  );

  const activeDailySet = useMemo(
    () => computeDeterministicDailySet(selectedDateKey, publishedProblems, dailySchedules[selectedDateKey] || null),
    [selectedDateKey, publishedProblems, dailySchedules]
  );

  const todayDailyIds = useMemo(() => {
    const set = new Set<string>();
    if (todayDailySet.easy) set.add(todayDailySet.easy.id);
    if (todayDailySet.medium) set.add(todayDailySet.medium.id);
    if (todayDailySet.hard) set.add(todayDailySet.hard.id);
    return set;
  }, [todayDailySet]);

  const activity = useMemo(
    () => computeActivityAndStreaks(codeSubmissions, problemProgress),
    [codeSubmissions, problemProgress]
  );

  const stats = useMemo(() => {
    let easyTotal = 0;
    let mediumTotal = 0;
    let hardTotal = 0;
    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;
    let mustSolveTotal = 0;
    let mustSolveSolved = 0;
    let bookmarked = 0;
    let revision = 0;

    for (const p of publishedProblems) {
      const status = getEffectiveStatus(p);
      const imp = getProblemImportance(p);
      if (imp === 'Must Solve') {
        mustSolveTotal += 1;
        if (status === 'Solved') mustSolveSolved += 1;
      }
      if (p.difficulty === 'Easy') {
        easyTotal += 1;
        if (status === 'Solved') easySolved += 1;
      } else if (p.difficulty === 'Medium') {
        mediumTotal += 1;
        if (status === 'Solved') mediumSolved += 1;
      } else {
        hardTotal += 1;
        if (status === 'Solved') hardSolved += 1;
      }
      if (problemProgress[p.id]?.bookmarked) bookmarked += 1;
      if (status === 'Needs Revision') revision += 1;
    }

    return {
      total: publishedProblems.length,
      solved: easySolved + mediumSolved + hardSolved,
      easyTotal,
      easySolved,
      mediumTotal,
      mediumSolved,
      hardTotal,
      hardSolved,
      mustSolveTotal,
      mustSolveSolved,
      bookmarked,
      revision,
    };
  }, [publishedProblems, problemProgress, solvedFromSubmissions]);

  // Progress-aware next recommendation (no fabricated AI claims)
  const nextRecommendation = useMemo(() => {
    const unsolved = publishedProblems.filter((p) => getEffectiveStatus(p) !== 'Solved');
    if (unsolved.length === 0) return null;

    const weakMatch = unsolved.find((p) =>
      getProblemTopics(p).some((t) => metrics.weakTopics.includes(t))
    );
    if (weakMatch) {
      return {
        problem: weakMatch,
        reason: `Targets a topic currently marked Needs Revision (${weakMatch.topic}).`,
      };
    }

    const mustSolveEasy = unsolved.find((p) => getProblemImportance(p) === 'Must Solve' && p.difficulty === 'Easy');
    if (mustSolveEasy) {
      return {
        problem: mustSolveEasy,
        reason: 'Must Solve foundation recommended before harder patterns.',
      };
    }

    const mustSolveNext = unsolved.find((p) => getProblemImportance(p) === 'Must Solve');
    if (mustSolveNext) {
      return {
        problem: mustSolveNext,
        reason: 'Highest-priority unsolved interview essential.',
      };
    }

    return {
      problem: unsolved[0],
      reason: 'Next unsolved problem in catalog progression.',
    };
  }, [publishedProblems, metrics.weakTopics, problemProgress, solvedFromSubmissions]);

  const companyMetaMap = useMemo(
    () => new Map(TARGET_COMPANIES.map((c) => [c.name, c])),
    []
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedProblems.filter((p) => {
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      if (importanceFilter === 'Daily Challenge') {
        if (!todayDailyIds.has(p.id)) return false;
      } else if (importanceFilter !== 'All' && getProblemImportance(p) !== importanceFilter) {
        return false;
      }
      if (topicFilter !== 'All' && !getProblemTopics(p).includes(topicFilter)) return false;
      if (companyFilter !== 'All') {
        const verified = p.verifiedCompanyTags?.includes(companyFilter);
        const cInfo = companyMetaMap.get(companyFilter);
        const topicMatch = cInfo ? getProblemTopics(p).some((t) => cInfo.recommendedTopics.includes(t)) : false;
        if (!verified && !topicMatch) return false;
      }
      const st = getEffectiveStatus(p);
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (bookmarkedOnly && !problemProgress[p.id]?.bookmarked) return false;
      if (q) {
        const hay = `${p.leetcodeNumber ?? ''} ${p.title} ${getProblemTopics(p).join(' ')} ${p.pattern} ${p.description} ${getProblemImportance(p)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    publishedProblems,
    difficultyFilter,
    importanceFilter,
    todayDailyIds,
    topicFilter,
    companyFilter,
    companyMetaMap,
    statusFilter,
    bookmarkedOnly,
    searchQuery,
    problemProgress,
    solvedFromSubmissions,
  ]);

  const handleStatusChange = async (problem: ExtendedCodingProblem, status: ProblemProgressRecord['status']) => {
    if (!user || !canWriteData) {
      onOpenAuth();
      return;
    }
    setSavingId(problem.id);
    try {
      await saveProblemProgress({ problem, status });
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleBookmark = async (problem: ExtendedCodingProblem) => {
    if (!user || !canWriteData) {
      onOpenAuth();
      return;
    }
    const current = Boolean(problemProgress[problem.id]?.bookmarked);
    setSavingId(problem.id);
    try {
      await saveProblemProgress({ problem, bookmarked: !current });
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNote = async (problem: ExtendedCodingProblem) => {
    if (!user || !canWriteData) {
      onOpenAuth();
      return;
    }
    setSavingId(problem.id);
    try {
      await saveProblemProgress({ problem, notes: noteDrafts[problem.id] ?? '' });
      setExpandedNotesId(null);
    } finally {
      setSavingId(null);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDifficultyFilter('All');
    setImportanceFilter('All');
    setTopicFilter('All');
    setCompanyFilter('All');
    setStatusFilter('All');
    setBookmarkedOnly(false);
  };

  const pct = stats.total > 0 ? Math.round((stats.solved / stats.total) * 100) : 0;

  // Active Company Prep data
  const activeCompanyInfo = companyMetaMap.get(selectedCompany) || TARGET_COMPANIES[0];
  const companyProblems = useMemo(() => {
    const verified = publishedProblems.filter((p) => p.verifiedCompanyTags?.includes(selectedCompany));
    const targeted = publishedProblems.filter(
      (p) =>
        !p.verifiedCompanyTags?.includes(selectedCompany) &&
        getProblemTopics(p).some((t) => activeCompanyInfo.recommendedTopics.includes(t))
    );
    return { verified, targeted };
  }, [publishedProblems, selectedCompany, activeCompanyInfo]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-violet-300">
            Interview Problem Library &amp; Daily Challenges
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
            DSA &amp; LeetCode Practice
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Independent curated catalog covering {ALL_34_DSA_TOPICS.length} DSA topics with priority tiers, deterministic UTC daily challenges, a 13-stage roadmap, company-targeted prep, official source links, and a hint-first coding lab.
          </p>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0D111A] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs text-slate-400">Overall Solved</p>
              <p className="text-2xl font-display font-bold text-white tabular-nums mt-0.5">
                {stats.solved} <span className="text-sm font-normal text-slate-500">/ {stats.total}</span>
              </p>
            </div>
            <div className="text-right">
              <span className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">{pct}%</span>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Must Solve: {stats.mustSolveSolved}/{stats.mustSolveTotal}
              </p>
            </div>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-2 text-xs pt-1">
            <div>
              <p className="text-emerald-400 font-medium">Easy</p>
              <p className="text-slate-200 font-mono tabular-nums mt-0.5">{stats.easySolved}/{stats.easyTotal}</p>
            </div>
            <div>
              <p className="text-amber-400 font-medium">Medium</p>
              <p className="text-slate-200 font-mono tabular-nums mt-0.5">{stats.mediumSolved}/{stats.mediumTotal}</p>
            </div>
            <div>
              <p className="text-rose-400 font-medium">Hard</p>
              <p className="text-slate-200 font-mono tabular-nums mt-0.5">{stats.hardSolved}/{stats.hardTotal}</p>
            </div>
            <div>
              <p className="text-cyan-400 font-medium">Streak</p>
              <p className="text-slate-200 font-mono tabular-nums mt-0.5">{activity.currentStreak}d</p>
            </div>
          </div>
        </div>
      </div>

      {/* Internal Module Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {(
          [
            { id: 'library', label: 'Problem Library', icon: Library },
            { id: 'daily', label: 'Daily Challenge', icon: Calendar },
            { id: 'roadmap', label: '13-Stage Roadmap', icon: MapIcon },
            { id: 'companies', label: 'Company Prep', icon: Building2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'border-violet-500/60 bg-violet-950/40 text-white'
                  : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Transparency Notice */}
      <div className="rounded-xl border border-slate-800/80 bg-[#0A0E17] px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-400">
        <Info className="w-4 h-4 text-cyan-400 shrink-0" />
        <span>
          Independent curated catalog linking to official LeetCode pages (not a live sync of all LeetCode problems). Importance tiers reflect documented CS/interview pattern coverage — no scraped statements or fabricated company frequency statistics.
        </span>
      </div>

      {/* ==================== TAB 1: PROBLEM LIBRARY ==================== */}
      {subTab === 'library' && (
        <div className="space-y-5">
          {/* AI Progress-Aware Next Recommendation */}
          {nextRecommendation && (
            <div className="rounded-2xl border border-violet-500/30 bg-[#0D111A] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-violet-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Recommended Next Based on Your Progress
                </p>
                <p className="text-sm font-semibold text-white truncate">
                  {nextRecommendation.problem.leetcodeNumber ? `#${nextRecommendation.problem.leetcodeNumber} ` : ''}
                  {nextRecommendation.problem.title}
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    ({nextRecommendation.problem.difficulty} · {nextRecommendation.problem.topic})
                  </span>
                </p>
                <p className="text-xs text-slate-400">{nextRecommendation.reason}</p>
              </div>
              <button
                type="button"
                onClick={() => onPracticeProblem(nextRecommendation.problem.id)}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open in Lab
              </button>
            </div>
          )}

          {/* Priority Classification Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {IMPORTANCE_TIERS.map((tier) => {
              const selected = importanceFilter === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setImportanceFilter(selected ? 'All' : tier.id)}
                  className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                    selected
                      ? 'border-violet-500/60 bg-violet-950/25'
                      : 'border-slate-800/80 bg-[#0D111A] hover:border-slate-700'
                  }`}
                >
                  <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${tier.badgeClass}`}>
                    {tier.shortLabel}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">{tier.description}</p>
                </button>
              );
            })}
          </div>

          {/* Filter Bar */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-3 relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search #, title, topic, pattern..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
                />
              </div>

              <div className="lg:col-span-2">
                <select
                  value={importanceFilter}
                  onChange={(e) => setImportanceFilter(e.target.value as 'All' | ImportanceTier | 'Daily Challenge')}
                  aria-label="Filter by priority"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
                >
                  <option value="All">All Priorities</option>
                  <option value="Daily Challenge">Today&apos;s Daily Challenge</option>
                  {IMPORTANCE_TIERS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                  aria-label="Filter by topic"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
                >
                  <option value="All">All {ALL_34_DSA_TOPICS.length} Topics</option>
                  {ALL_34_DSA_TOPICS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  aria-label="Filter by company"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
                >
                  <option value="All">All Companies</option>
                  {TARGET_COMPANIES.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as 'All' | 'Easy' | 'Medium' | 'Hard')}
                  aria-label="Filter by difficulty"
                  className="w-full px-2 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
                >
                  <option value="All">Level</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div className="lg:col-span-2 flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  aria-label="Filter by status"
                  className="flex-1 min-w-0 px-2 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
                >
                  <option value="All">All Status</option>
                  <option value="Not Started">Not Started</option>
                  <option value="Attempted">Attempted</option>
                  <option value="Solved">Solved</option>
                  <option value="Needs Revision">Needs Revision</option>
                </select>

                <button
                  type="button"
                  onClick={() => setBookmarkedOnly((v) => !v)}
                  title="Bookmarked only"
                  className={`px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1 transition-colors shrink-0 ${
                    bookmarkedOnly
                      ? 'border-cyan-500/50 bg-cyan-950/35 text-cyan-200'
                      : 'border-slate-800 bg-[#07090F] text-slate-400 hover:text-white'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-cyan-300' : ''}`} />
                  <span className="tabular-nums">{stats.bookmarked}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  Showing <strong className="text-slate-200 tabular-nums">{filtered.length}</strong> of{' '}
                  <span className="tabular-nums">{stats.total}</span> problems
                  {stats.revision > 0 && ` · ${stats.revision} Needs Revision`}
                </span>
              </div>
              {(searchQuery || difficultyFilter !== 'All' || importanceFilter !== 'All' || topicFilter !== 'All' || companyFilter !== 'All' || statusFilter !== 'All' || bookmarkedOnly) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-medium"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Problem List Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-hidden">
            <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-3 border-b border-slate-800 bg-[#0A0E17] text-[11px] font-mono uppercase tracking-wider text-slate-500">
              <div className="col-span-5">Problem &amp; Priority</div>
              <div className="col-span-2">Topic &amp; Pattern</div>
              <div className="col-span-1">Level</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No problems match your current filters. Try clearing filters or selecting All Topics.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {filtered.map((problem) => {
                  const status = getEffectiveStatus(problem);
                  const impMeta = IMPORTANCE_BY_ID[getProblemImportance(problem)];
                  const rec = problemProgress[problem.id];
                  const isBookmarked = Boolean(rec?.bookmarked);
                  const isNotesOpen = expandedNotesId === problem.id;
                  const isDaily = todayDailyIds.has(problem.id);
                  const preferredLang = problem.topic === 'Database & SQL Problems' ? 'sql' : undefined;

                  const diffColor =
                    problem.difficulty === 'Easy'
                      ? 'text-emerald-400'
                      : problem.difficulty === 'Medium'
                        ? 'text-amber-400'
                        : 'text-rose-400';

                  return (
                    <div key={problem.id} className="hover:bg-slate-900/40 transition-colors">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 px-4 md:px-5 py-3.5 items-center">
                        {/* Title + Priority */}
                        <div className="md:col-span-5 min-w-0 flex items-start gap-2.5">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              status === 'Solved'
                                ? 'text-emerald-400'
                                : status === 'Attempted'
                                  ? 'text-amber-400'
                                  : status === 'Needs Revision'
                                    ? 'text-violet-400'
                                    : 'text-slate-700'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onPracticeProblem(problem.id, preferredLang)}
                                className="text-left font-medium text-sm text-slate-100 hover:text-violet-300 transition-colors"
                              >
                                {problem.leetcodeNumber ? (
                                  <span className="font-mono text-slate-500 mr-1.5 tabular-nums">
                                    #{problem.leetcodeNumber}
                                  </span>
                                ) : null}
                                {problem.title}
                              </button>
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${impMeta.badgeClass}`}>
                                {impMeta.shortLabel}
                              </span>
                              {isDaily && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-950/35 text-amber-300">
                                  Daily
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                              <span className="md:hidden">{problem.topic}</span>
                              {problem.leetcodeUrl && (
                                <a
                                  href={problem.leetcodeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-cyan-400/90 hover:text-cyan-300"
                                >
                                  {problem.sourceLabel || 'Official LeetCode'}
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {problem.testCases.length > 0 && (
                                <span className="text-emerald-400/80">{problem.testCases.length} JS tests</span>
                              )}
                              {problem.verifiedCompanyTags && problem.verifiedCompanyTags.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-cyan-300">
                                  <ShieldCheck className="w-3 h-3" />
                                  {problem.verifiedCompanyTags.slice(0, 2).join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Topic & Pattern */}
                        <div className="hidden md:block md:col-span-2 min-w-0">
                          <p className="text-xs text-slate-200 truncate">{problem.topic}</p>
                          <p className="text-[11px] text-slate-500 truncate">{problem.pattern}</p>
                        </div>

                        {/* Difficulty */}
                        <div className="md:col-span-1">
                          <span className={`text-xs font-semibold ${diffColor}`}>{problem.difficulty}</span>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-2">
                          <select
                            value={status}
                            disabled={savingId === problem.id}
                            onChange={(e) => handleStatusChange(problem, e.target.value as ProblemProgressRecord['status'])}
                            aria-label={`Status for ${problem.title}`}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/50"
                          >
                            <option value="Not Started">Not Started</option>
                            <option value="Attempted">Attempted</option>
                            <option value="Solved">Solved</option>
                            <option value="Needs Revision">Needs Revision</option>
                          </select>
                        </div>

                        {/* Actions */}
                        <div className="md:col-span-2 flex items-center md:justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(problem)}
                            title={isBookmarked ? 'Remove bookmark' : 'Bookmark problem'}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              isBookmarked
                                ? 'border-cyan-500/40 bg-cyan-950/30 text-cyan-300'
                                : 'border-slate-800 text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-cyan-300' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isNotesOpen) {
                                setExpandedNotesId(null);
                              } else {
                                setNoteDrafts((d) => ({ ...d, [problem.id]: rec?.notes || '' }));
                                setExpandedNotesId(problem.id);
                              }
                            }}
                            title="Revision notes"
                            className={`p-1.5 rounded-lg border transition-colors ${
                              rec?.notes
                                ? 'border-violet-500/40 bg-violet-950/30 text-violet-300'
                                : 'border-slate-800 text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {isNotesOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : rec?.notes ? (
                              <StickyNote className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onPracticeProblem(problem.id, preferredLang)}
                            className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            Practice
                          </button>
                        </div>
                      </div>

                      {isNotesOpen && (
                        <div className="px-5 pb-4 pt-1 bg-[#080C14] border-t border-slate-800/60 space-y-2">
                          <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                            Revision Notes — {problem.title}
                          </label>
                          <textarea
                            rows={3}
                            value={noteDrafts[problem.id] ?? ''}
                            onChange={(e) => setNoteDrafts((d) => ({ ...d, [problem.id]: e.target.value }))}
                            placeholder="Record intuition, edge cases, mistakes made, and complexity..."
                            className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedNotesId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingId === problem.id}
                              onClick={() => handleSaveNote(problem)}
                              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white disabled:opacity-50"
                            >
                              Save Note
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Submission History */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Submission History</h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {codeSubmissions.length} saved run{codeSubmissions.length === 1 ? '' : 's'}
              </span>
            </div>
            {codeSubmissions.length === 0 ? (
              <p className="text-xs text-slate-400">
                No code submissions recorded yet. Open any problem in the Online Coding Lab to run and save attempts.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-500 text-[11px] font-mono uppercase">
                    <tr>
                      <th className="py-2 pr-4">Problem</th>
                      <th className="py-2 pr-4">Language</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Tests</th>
                      <th className="py-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {codeSubmissions.slice(0, 15).map((sub) => (
                      <tr key={sub.id}>
                        <td className="py-2.5 pr-4">
                          <button
                            type="button"
                            onClick={() => onPracticeProblem(sub.problemId, sub.language)}
                            className="text-slate-200 hover:text-violet-300 font-medium text-left"
                          >
                            {sub.problemTitle}
                          </button>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-400">{sub.language}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`font-semibold ${
                              sub.status === 'Passed'
                                ? 'text-emerald-400'
                                : sub.status === 'Compiled'
                                  ? 'text-cyan-400'
                                  : sub.status === 'Partial'
                                    ? 'text-amber-400'
                                    : 'text-rose-400'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-400 tabular-nums">
                          {sub.totalCount > 0 ? `${sub.passedCount}/${sub.totalCount}` : '—'}
                        </td>
                        <td className="py-2.5 text-right font-mono text-slate-500 tabular-nums">
                          {sub.executionTimeMs !== undefined ? `${sub.executionTimeMs}ms` : sub.createdAtLabel || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: DAILY CODING CHALLENGE ==================== */}
      {subTab === 'daily' && (
        <div className="space-y-6">
          {/* Real Streak & Activity Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Current Streak', value: `${activity.currentStreak} day${activity.currentStreak === 1 ? '' : 's'}`, icon: Flame, color: 'text-amber-400' },
              { label: 'Longest Streak', value: `${activity.longestStreak} day${activity.longestStreak === 1 ? '' : 's'}`, icon: Award, color: 'text-violet-400' },
              { label: 'Total Solved', value: String(activity.totalSolved), icon: CheckCircle2, color: 'text-emerald-400' },
              { label: 'Eval Accuracy', value: `${activity.accuracyPercent}%`, icon: Sparkles, color: 'text-cyan-400' },
              { label: 'Today (UTC)', value: serverTodayKey, icon: Calendar, color: 'text-slate-300' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-1">
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${k.color}`} />
                    {k.label}
                  </p>
                  <p className="text-xl font-display font-bold text-white tabular-nums">{k.value}</p>
                </div>
              );
            })}
          </div>

          {/* Active Day Challenge Cards */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-violet-300">
                  {activeDailySet.source === 'admin_scheduled' ? 'Admin-Scheduled Set' : 'Deterministic UTC Schedule'}
                </p>
                <h2 className="text-xl font-display font-bold text-white">
                  Daily Challenge — {selectedDateKey}
                  {selectedDateKey === serverTodayKey && (
                    <span className="ml-2 text-xs font-medium text-emerald-400">(Today)</span>
                  )}
                </h2>
                {activeDailySet.note && (
                  <p className="text-xs text-slate-400 mt-0.5">{activeDailySet.note}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSingleDailyMode((v) => !v)}
                className="px-3.5 py-2 rounded-xl border border-slate-700 bg-[#07090F] text-xs font-medium text-slate-200 hover:border-violet-500/60 cursor-pointer"
              >
                {singleDailyMode ? 'Show Easy + Medium + Hard' : 'Focus on Single Daily Problem'}
              </button>
            </div>

            <div className={`grid gap-4 ${singleDailyMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
              {(singleDailyMode
                ? [{ label: 'Daily Focus Problem', problem: activeDailySet.medium || activeDailySet.easy }]
                : [
                    { label: 'Easy Warm-Up', problem: activeDailySet.easy },
                    { label: 'Medium Core', problem: activeDailySet.medium },
                    { label: 'Hard Challenge (Optional)', problem: activeDailySet.hard },
                  ]
              ).map(({ label, problem }) => {
                if (!problem) return null;
                const status = getEffectiveStatus(problem);
                const impMeta = IMPORTANCE_BY_ID[getProblemImportance(problem)];
                return (
                  <div
                    key={problem.id}
                    className="rounded-xl border border-slate-800 bg-[#07090F] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-slate-400">{label}</span>
                        <span
                          className={`font-semibold ${
                            problem.difficulty === 'Easy'
                              ? 'text-emerald-400'
                              : problem.difficulty === 'Medium'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {problem.difficulty}
                        </span>
                      </div>
                      <h3 className="text-base font-display font-bold text-white">
                        {problem.leetcodeNumber ? `#${problem.leetcodeNumber} ` : ''}
                        {problem.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${impMeta.badgeClass}`}>
                          {impMeta.shortLabel}
                        </span>
                        <span className="text-[11px] text-slate-400">{problem.topic}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                        {problem.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800/70">
                      <span
                        className={`text-xs font-medium ${
                          status === 'Solved' ? 'text-emerald-400' : status === 'Attempted' ? 'text-amber-400' : 'text-slate-500'
                        }`}
                      >
                        {status}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPracticeProblem(problem.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        Solve in Lab
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 12-Week Real Activity Calendar */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">Coding Activity Calendar (Last 12 Weeks)</h3>
              <span className="text-[11px] text-slate-500">
                Counts real saved submissions &amp; solved dates only — zero fabricated streaks.
              </span>
            </div>
            <div className="grid grid-cols-12 sm:grid-cols-[repeat(21,minmax(0,1fr))] lg:grid-cols-[repeat(28,minmax(0,1fr))] gap-1.5">
              {activity.calendarDays.map((day) => {
                const bg =
                  day.count === 0
                    ? 'bg-slate-800/70'
                    : day.count === 1
                      ? 'bg-emerald-900'
                      : day.count <= 3
                        ? 'bg-emerald-600'
                        : 'bg-emerald-400';
                return (
                  <div
                    key={day.dateKey}
                    title={`${day.dateKey}: ${day.count} saved activity event${day.count === 1 ? '' : 's'}`}
                    className={`aspect-square rounded-sm ${bg}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Previous 14 Daily Challenges */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Previous Daily Challenges (Practice Missed Days)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {recentDates.map((dKey) => {
                const daySet = computeDeterministicDailySet(dKey, publishedProblems, dailySchedules[dKey] || null);
                const solvedInDay = [daySet.easy, daySet.medium, daySet.hard].filter(
                  (p) => p && getEffectiveStatus(p) === 'Solved'
                ).length;
                const active = dKey === selectedDateKey;
                return (
                  <button
                    key={dKey}
                    type="button"
                    onClick={() => setSelectedDateKey(dKey)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-violet-500/70 bg-violet-950/35 text-white'
                        : 'border-slate-800 bg-[#07090F] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <p className="font-mono text-[11px]">{dKey.slice(5)}</p>
                    <p className={`text-[10px] mt-1 ${solvedInDay > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {solvedInDay}/3 solved
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: 13-STAGE ROADMAP ==================== */}
      {subTab === 'roadmap' && (
        <div className="space-y-4">
          {DSA_ROADMAP_STAGES.map((stage) => {
            const allStageIds = Array.from(new Set([...stage.essentialIds, ...stage.recommendedIds]));
            const stageProblems = allStageIds
              .map((id) => problemById.get(id))
              .filter((p): p is ExtendedCodingProblem => Boolean(p));
            const solvedCount = stageProblems.filter((p) => getEffectiveStatus(p) === 'Solved').length;
            const stagePct = stageProblems.length > 0 ? Math.round((solvedCount / stageProblems.length) * 100) : 0;

            return (
              <div key={stage.stage} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-violet-300">
                      Stage {stage.stage} of {DSA_ROADMAP_STAGES.length}
                    </p>
                    <h3 className="text-lg font-display font-bold text-white">{stage.title}</h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-emerald-400 tabular-nums">{solvedCount}/{stageProblems.length} solved</span>
                    <span className="text-slate-500 tabular-nums">{stagePct}%</span>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${stagePct}%` }} />
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {stage.concepts.map((c) => (
                    <span key={c} className="px-2 py-1 rounded-lg bg-[#07090F] border border-slate-800 text-slate-300">
                      {c}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {stageProblems.map((p) => {
                    const solved = getEffectiveStatus(p) === 'Solved';
                    const isEssential = stage.essentialIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onPracticeProblem(p.id)}
                        className="text-left rounded-xl border border-slate-800 hover:border-violet-500/50 bg-[#07090F] px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate flex items-center gap-1.5">
                            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${solved ? 'text-emerald-400' : 'text-slate-700'}`} />
                            <span className="truncate">{p.title}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 pl-5">
                            {p.difficulty}{isEssential ? ' · Essential' : ''}
                          </p>
                        </div>
                        <Code2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-slate-400 border-t border-slate-800/70 pt-2.5">
                  <strong className="text-slate-300">Revision exercise:</strong> {stage.revisionNote}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 4: COMPANY-WISE PREP ==================== */}
      {subTab === 'companies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-2 max-h-[680px] overflow-y-auto">
            <p className="text-xs font-semibold text-white px-2 pb-1">Select Target Company ({TARGET_COMPANIES.length})</p>
            {TARGET_COMPANIES.map((c) => {
              const active = c.name === selectedCompany;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCompany(c.name)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-violet-500/60 bg-violet-950/35 text-white'
                      : 'border-slate-800/60 bg-[#07090F] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{c.name}</span>
                    <span className="text-[10px] font-normal text-slate-500">{c.tier}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{c.recommendedTopics.slice(0, 3).join(' · ')}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">{activeCompanyInfo.tier}</p>
                  <h2 className="text-2xl font-display font-bold text-white">{activeCompanyInfo.name} Preparation Track</h2>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {companyProblems.verified.length} verified · {companyProblems.targeted.length} topic-aligned
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{activeCompanyInfo.prepFocus}</p>
              <div className="flex flex-wrap gap-1.5">
                {activeCompanyInfo.recommendedTopics.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-slate-800 text-[11px] text-slate-300">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {companyProblems.verified.length > 0 && (
              <div className="rounded-2xl border border-emerald-500/30 bg-[#0D111A] p-5 space-y-3">
                <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Admin-Verified Historical Questions ({companyProblems.verified.length})
                </p>
                <div className="divide-y divide-slate-800/70">
                  {companyProblems.verified.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <span className="text-white font-medium">{p.title}</span>
                      <button
                        type="button"
                        onClick={() => onPracticeProblem(p.id)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
                      >
                        Practice
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-white">
                  General Company-Targeted Practice ({companyProblems.targeted.length})
                </p>
                <span className="text-[11px] text-slate-500">Matched by core topic focus (not proprietary interview claims)</span>
              </div>
              <div className="divide-y divide-slate-800/70">
                {companyProblems.targeted.slice(0, 20).map((p) => {
                  const status = getEffectiveStatus(p);
                  return (
                    <div key={p.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="text-slate-100 font-medium">
                          {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title}
                        </span>
                        <span className="ml-2 text-slate-500">{p.topic} · {p.difficulty}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={status === 'Solved' ? 'text-emerald-400' : 'text-slate-500'}>{status}</span>
                        <button
                          type="button"
                          onClick={() => onPracticeProblem(p.id, p.topic === 'Database & SQL Problems' ? 'sql' : undefined)}
                          className="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
                        >
                          Practice
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
