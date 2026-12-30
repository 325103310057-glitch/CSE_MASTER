import React, { useMemo, useState, useEffect } from 'react';
import {
  Play,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  ExternalLink,
  Search,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Code2,
  FolderGit2,
  Globe,
  Sparkles,
  Tv,
  ListVideo,
  StickyNote,
  Clock,
  X,
  History,
  Layers,
} from 'lucide-react';
import { ACADEMIES } from '../data/academies';
import {
  CSE_SUBJECT_GROUPS,
  SUBJECT_VIDEO_SYLLABI,
  getSafeYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  rankYouTubeRecommendations,
  type YouTubeResourceItem,
  type YouTubeLanguage,
  type YouTubeDifficulty,
  type YouTubeTier,
  type SyllabusVideoSlot,
} from '../data/youtube';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';

type YouTubeTab =
  | 'overview'
  | 'subjects'
  | 'syllabi'
  | 'channels'
  | 'library'
  | 'saved';

interface YouTubeViewProps {
  initialAcademyId?: string;
  initialSubject?: string;
  initialTab?: YouTubeTab;
  onOpenAuth: () => void;
  onOpenAcademy: (academyId: string) => void;
  onOpenCodingLab: (problemId?: string) => void;
  onOpenProjectLab: (projectId?: string) => void;
}

const ACADEMY_LABELS: Record<string, string> = Object.fromEntries(
  ACADEMIES.map((a) => [a.id, a.title])
);

const TIER_ACCENT: Record<YouTubeTier, string> = {
  'Beginner Recommendation': 'text-emerald-300',
  'Best Detailed Explanation': 'text-cyan-300',
  'Advanced / Interview Preparation': 'text-violet-300',
};

const PROGRAMMING_SUBJECT_SET = new Set([
  'C',
  'C++',
  'Java',
  'Python',
  'JavaScript',
  'SQL',
  'HTML and CSS',
]);

export const YouTubeView: React.FC<YouTubeViewProps> = ({
  initialAcademyId,
  initialSubject,
  initialTab,
  onOpenAuth,
  onOpenAcademy,
  onOpenCodingLab,
  onOpenProjectLab,
}) => {
  const { user, profile } = useAuth();
  const {
    enrollments,
    youtubeCatalog,
    youtubeChannels,
    youtubeProgress,
    metrics,
    saveYouTubeState,
  } = useLearning();

  const [tab, setTab] = useState<YouTubeTab>(initialTab || 'overview');
  const [search, setSearch] = useState('');
  const [academyFilter, setAcademyFilter] = useState<string>(initialAcademyId || 'all');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubject || 'all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | YouTubeDifficulty>('all');
  const [tierFilter, setTierFilter] = useState<'all' | YouTubeTier>('all');
  const [languageFilter, setLanguageFilter] = useState<'all' | YouTubeLanguage>('all');
  const [selectedSubjectHub, setSelectedSubjectHub] = useState<string>(initialSubject || 'Java');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const [selectedResource, setSelectedResource] = useState<YouTubeResourceItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialAcademyId) setAcademyFilter(initialAcademyId);
  }, [initialAcademyId]);

  useEffect(() => {
    if (initialSubject) {
      setSubjectFilter(initialSubject);
      setSelectedSubjectHub(initialSubject);
    }
  }, [initialSubject]);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (selectedResource) {
      setNoteDraft(youtubeProgress[selectedResource.id]?.note || '');
      setActionFeedback(null);
    }
  }, [selectedResource, youtubeProgress]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    youtubeCatalog.forEach((r) => set.add(r.subject));
    return Array.from(set).sort();
  }, [youtubeCatalog]);

  const recommendedList = useMemo(() => {
    const enrolledAcademyIds = enrollments.map((e) => e.academyId);
    const completedResourceIds = Object.values(youtubeProgress)
      .filter((p) => p.status === 'Completed')
      .map((p) => p.resourceId);
    const savedResourceIds = Object.values(youtubeProgress)
      .filter((p) => p.bookmarked)
      .map((p) => p.resourceId);

    return rankYouTubeRecommendations(youtubeCatalog, {
      targetRole: profile?.targetRole,
      experienceLevel: profile?.experienceLevel,
      enrolledAcademyIds,
      completedResourceIds,
      savedResourceIds,
      solvedProblemsCount: metrics.solvedProblemsCount,
    });
  }, [youtubeCatalog, enrollments, youtubeProgress, profile, metrics.solvedProblemsCount]);

  const matchesFilters = (item: YouTubeResourceItem) => {
    if (academyFilter !== 'all' && item.academyId !== academyFilter) return false;
    if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;
    if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
    if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
    if (languageFilter !== 'all' && item.language !== languageFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${item.title} ${item.channelName} ${item.subject} ${item.unit || ''} ${item.topic || ''} ${item.qualityNotes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };

  const filteredResources = useMemo(
    () => youtubeCatalog.filter((r) => r.status === 'Verified Active' && matchesFilters(r)),
    [youtubeCatalog, academyFilter, subjectFilter, difficultyFilter, tierFilter, languageFilter, search]
  );

  const popularLectures = useMemo(
    () => youtubeCatalog.filter((r) => r.status === 'Verified Active' && r.featured).slice(0, 6),
    [youtubeCatalog]
  );

  const programmingTutorials = useMemo(
    () =>
      youtubeCatalog
        .filter((r) => r.status === 'Verified Active' && PROGRAMMING_SUBJECT_SET.has(r.subject))
        .slice(0, 6),
    [youtubeCatalog]
  );

  const continueWatching = useMemo(
    () => youtubeCatalog.filter((r) => youtubeProgress[r.id]?.status === 'In Progress'),
    [youtubeCatalog, youtubeProgress]
  );

  const recentlyWatched = useMemo(() => {
    return Object.values(youtubeProgress)
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))
      .map((p) => youtubeCatalog.find((r) => r.id === p.resourceId))
      .filter((r): r is YouTubeResourceItem => Boolean(r))
      .slice(0, 6);
  }, [youtubeCatalog, youtubeProgress]);

  const savedOnlyResources = useMemo(
    () => youtubeCatalog.filter((r) => Boolean(youtubeProgress[r.id]?.bookmarked)),
    [youtubeCatalog, youtubeProgress]
  );

  const completedResources = useMemo(
    () => youtubeCatalog.filter((r) => youtubeProgress[r.id]?.status === 'Completed'),
    [youtubeCatalog, youtubeProgress]
  );

  const subjectHubUnits = useMemo(() => {
    const items = youtubeCatalog.filter(
      (r) => r.status === 'Verified Active' && r.subject === selectedSubjectHub
    );
    const map = new Map<string, YouTubeResourceItem[]>();
    items.forEach((item) => {
      const unitKey = item.unit || 'Core Lessons';
      const arr = map.get(unitKey) || [];
      arr.push(item);
      map.set(unitKey, arr);
    });
    return Array.from(map.entries()).map(([unitName, videos]) => ({
      unitName,
      videos: videos.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)),
    }));
  }, [youtubeCatalog, selectedSubjectHub]);

  const filteredChannels = useMemo(() => {
    return youtubeChannels.filter((ch) => {
      if (academyFilter !== 'all' && ch.academyId !== academyFilter) return false;
      if (languageFilter !== 'all' && !ch.languages.includes(languageFilter)) return false;
      if (tierFilter !== 'all' && ch.tier !== tierFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return `${ch.name} ${ch.handle} ${ch.category} ${ch.bestFor} ${ch.teachingStrength}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [youtubeChannels, academyFilter, languageFilter, tierFilter, search]);

  const activeQueue = useMemo(() => {
    if (tab === 'subjects') {
      return subjectHubUnits.flatMap((u) => u.videos);
    }
    if (tab === 'saved') {
      return Array.from(new Map([...savedOnlyResources, ...completedResources, ...recentlyWatched].map((r) => [r.id, r])).values());
    }
    if (tab === 'overview') return recommendedList.map((r) => r.item);
    return filteredResources;
  }, [tab, subjectHubUnits, savedOnlyResources, completedResources, recentlyWatched, recommendedList, filteredResources]);

  const selectedIndex = selectedResource
    ? activeQueue.findIndex((r) => r.id === selectedResource.id)
    : -1;

  const handleSelectResource = async (item: YouTubeResourceItem) => {
    setSelectedResource(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (user?.emailVerified) {
      const existing = youtubeProgress[item.id];
      if (!existing || existing.status === 'Saved') {
        try {
          await saveYouTubeState({ resource: item, status: 'In Progress' });
        } catch {
          // Non-blocking
        }
      }
    }
  };

  const handleToggleBookmark = async (item: YouTubeResourceItem) => {
    if (!user?.emailVerified) {
      onOpenAuth();
      return;
    }
    const curr = youtubeProgress[item.id];
    try {
      await saveYouTubeState({ resource: item, bookmarked: !curr?.bookmarked });
      setActionFeedback(!curr?.bookmarked ? 'Saved to your Video Learning Hub.' : 'Removed from saved videos.');
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : 'Could not update saved state.');
    }
  };

  const handleToggleComplete = async (item: YouTubeResourceItem) => {
    if (!user?.emailVerified) {
      onOpenAuth();
      return;
    }
    const curr = youtubeProgress[item.id];
    const nextStatus = curr?.status === 'Completed' ? 'In Progress' : 'Completed';
    try {
      await saveYouTubeState({ resource: item, status: nextStatus });
      setActionFeedback(
        nextStatus === 'Completed'
          ? 'Marked completed (self-confirmed, +30 XP on first completion).'
          : 'Moved back to In Progress.'
      );
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : 'Could not update completion status.');
    }
  };

  const handleSaveNote = async () => {
    if (!selectedResource) return;
    if (!user?.emailVerified) {
      onOpenAuth();
      return;
    }
    setSavingNote(true);
    try {
      await saveYouTubeState({ resource: selectedResource, note: noteDraft });
      setActionFeedback('Study notes saved to your account.');
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : 'Failed to save notes.');
    } finally {
      setSavingNote(false);
    }
  };

  const renderResourceCard = (item: YouTubeResourceItem, reason?: string) => {
    const prog = youtubeProgress[item.id];
    const isCompleted = prog?.status === 'Completed';
    const isBookmarked = Boolean(prog?.bookmarked);
    const hasEmbed = Boolean(getSafeYouTubeEmbedUrl(item));
    const isActive = selectedResource?.id === item.id;
    const thumb = !brokenThumbs[item.id] ? getYouTubeThumbnailUrl(item) : null;

    return (
      <article
        key={item.id}
        className={`flex flex-col justify-between overflow-hidden rounded-xl border transition-colors ${
          isActive
            ? 'border-violet-400/70 bg-violet-500/10'
            : 'border-white/10 bg-[#0D111A] hover:border-white/25'
        }`}
      >
        {/* Thumbnail / Playlist Preview */}
        <button
          type="button"
          onClick={() => handleSelectResource(item)}
          className="group relative aspect-video w-full overflow-hidden bg-[#07090F] text-left cursor-pointer border-b border-white/10"
        >
          {thumb ? (
            <img
              src={thumb}
              alt={item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setBrokenThumbs((p) => ({ ...p, [item.id]: true }))}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-90"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0E1322] via-[#131930] to-[#0B0F1A] p-4 text-center">
              {item.type === 'playlist' ? (
                <ListVideo className="h-8 w-8 text-cyan-300/90" />
              ) : (
                <Tv className="h-8 w-8 text-violet-300/90" />
              )}
              <span className="mt-2 font-mono text-[11px] uppercase tracking-wider text-slate-300">
                {item.type === 'playlist' ? 'Complete Playlist' : 'Official Channel'}
              </span>
              <span className="mt-0.5 text-xs text-slate-400">{item.channelName}</span>
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-violet-600/95 text-white shadow-lg">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </span>
          </div>
          {item.duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
              {item.duration}
            </span>
          )}
          {isCompleted && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-emerald-600/95 px-2 py-0.5 text-[10px] font-medium text-white">
              <CheckCircle2 className="h-3 w-3" /> Completed
            </span>
          )}
        </button>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-wide text-slate-400">
                <span className={TIER_ACCENT[item.tier]}>
                  {item.type === 'playlist' ? 'Playlist' : item.type === 'video' ? 'Video' : 'Channel'}
                </span>
                <span className="mx-1.5 text-slate-600">·</span>
                <span>{item.subject}</span>
                <span className="mx-1.5 text-slate-600">·</span>
                <span>{item.language}</span>
              </p>
              <button
                type="button"
                onClick={() => handleToggleBookmark(item)}
                aria-label={isBookmarked ? 'Remove saved video' : 'Save video'}
                className="shrink-0 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                {isBookmarked ? (
                  <BookmarkCheck className="h-4 w-4 text-cyan-300" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>
            </div>

            <h3 className="mt-1.5 font-display text-[15px] font-semibold leading-snug text-white line-clamp-2">
              {item.title}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {item.channelName}
              <span className="mx-1.5 text-slate-600">·</span>
              {item.difficulty}
            </p>
            {reason && (
              <p className="mt-2 text-xs text-cyan-300/90 flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 shrink-0" />
                {reason}
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => handleSelectResource(item)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              {hasEmbed ? 'Watch Inside' : 'Open Guide'}
            </button>
            <button
              type="button"
              onClick={() => handleToggleComplete(item)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isCompleted
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {isCompleted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
              {isCompleted ? 'Done' : 'Complete'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderSyllabusSlot = (entry?: SyllabusVideoSlot) => {
    if (!entry) return <span className="text-slate-600">—</span>;
    const matched = entry.resourceId
      ? youtubeCatalog.find((r) => r.id === entry.resourceId)
      : undefined;
    if (matched) {
      const done = youtubeProgress[matched.id]?.status === 'Completed';
      return (
        <button
          type="button"
          onClick={() => handleSelectResource(matched)}
          className="text-left group cursor-pointer"
        >
          <span className="font-medium text-white group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
            {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> : <Play className="h-3 w-3 text-violet-300 shrink-0" />}
            <span>{entry.label}</span>
          </span>
          <span className="block text-[11px] text-slate-500 mt-0.5">
            {entry.channelName}
            {entry.duration ? ` · ${entry.duration}` : ''}
          </span>
        </button>
      );
    }
    return (
      <a href={entry.url} target="_blank" rel="noopener noreferrer" className="group block">
        <span className="font-medium text-slate-200 group-hover:text-cyan-300 inline-flex items-center gap-1 transition-colors">
          {entry.label}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </span>
        <span className="block text-[11px] text-slate-500 mt-0.5">{entry.channelName}</span>
      </a>
    );
  };

  const embedUrl = selectedResource ? getSafeYouTubeEmbedUrl(selectedResource) : null;
  const selectedProgress = selectedResource ? youtubeProgress[selectedResource.id] : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">
            Embedded Public YouTube Learning · Zero API Keys
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Video Learning Hub
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Watch curated Computer Science lectures, programming tutorials, and complete playlists directly inside CSE MASTER across all 24 subjects — organized by Subject → Unit → Topic → Videos → Practice.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border border-white/10 bg-[#0D111A] rounded-xl px-5 py-3.5 text-center shrink-0">
          <div>
            <p className="font-mono text-xl font-bold text-white tabular-nums">
              {youtubeChannels.length}
            </p>
            <p className="text-[11px] text-slate-400">Channels</p>
          </div>
          <div className="border-x border-white/10 px-4">
            <p className="font-mono text-xl font-bold text-cyan-300 tabular-nums">
              {youtubeCatalog.filter((r) => Boolean(r.embedId)).length}
            </p>
            <p className="text-[11px] text-slate-400">Embedded Series</p>
          </div>
          <div>
            <p className="font-mono text-xl font-bold text-emerald-300 tabular-nums">
              {metrics.completedYouTubeCount}
            </p>
            <p className="text-[11px] text-slate-400">Completed</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <nav className="mt-5 flex flex-wrap items-center gap-2 border-b border-white/10 pb-3" aria-label="Video hub navigation">
        {(
          [
            { id: 'overview', label: 'Video Hub', icon: Sparkles },
            { id: 'subjects', label: 'Subject-Wise (24)', icon: Layers },
            { id: 'syllabi', label: 'Unit → Topic Maps', icon: BookOpen },
            { id: 'library', label: 'All Lectures', icon: ListVideo },
            { id: 'channels', label: 'Channels', icon: Tv },
            { id: 'saved', label: `Saved & History (${savedOnlyResources.length + completedResources.length})`, icon: Bookmark },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === id
                ? 'bg-violet-500/20 text-white border border-violet-400/50'
                : 'text-slate-300 border border-transparent hover:bg-white/5 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </nav>

      {/* Filters */}
      {(tab === 'library' || tab === 'channels') && (
        <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0D111A] p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, topic, unit, or educator..."
              className="w-full rounded-lg border border-white/10 bg-[#07090F] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <select
            value={academyFilter}
            onChange={(e) => setAcademyFilter(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
          >
            <option value="all">All 12 Academies</option>
            {ACADEMIES.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as 'all' | YouTubeTier)}
            className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
          >
            <option value="all">All Tiers</option>
            <option value="Beginner Recommendation">Beginner Recommendation</option>
            <option value="Best Detailed Explanation">Best Detailed Explanation</option>
            <option value="Advanced / Interview Preparation">Advanced / Interview Preparation</option>
          </select>

          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value as 'all' | YouTubeLanguage)}
            className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
          >
            <option value="all">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Telugu">Telugu</option>
            <option value="Other">Other</option>
          </select>
        </div>
      )}

      {/* Embedded Video Player Workspace */}
      {selectedResource && (
        <section className="mt-6 rounded-2xl border border-violet-400/40 bg-[#0D111A] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                {selectedResource.subject}
                {selectedResource.unit ? ` · ${selectedResource.unit}` : ''}
                {` · ${selectedResource.language}`}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                {selectedResource.title}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {selectedResource.channelName}
                <span className="mx-1.5 text-slate-600">·</span>
                {selectedResource.tier}
                <span className="mx-1.5 text-slate-600">·</span>
                {selectedResource.difficulty}
                {selectedResource.duration ? ` · ${selectedResource.duration}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedIndex >= 0 && activeQueue.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={selectedIndex <= 0}
                    onClick={() => handleSelectResource(activeQueue[selectedIndex - 1])}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev Lesson
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex >= activeQueue.length - 1}
                    onClick={() => handleSelectResource(activeQueue[selectedIndex + 1])}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    Next Lesson
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedResource(null)}
                aria-label="Close video player"
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {embedUrl ? (
                <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                  <iframe
                    src={embedUrl}
                    title={selectedResource.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#07090F] p-8 text-center">
                  <Tv className="h-10 w-10 text-cyan-300" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    Open Original YouTube Resource
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                    This verified resource is a channel hub or cannot be embedded directly. Open it on YouTube to browse playlists and lectures.
                  </p>
                  <a
                    href={selectedResource.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition-colors"
                  >
                    Open on YouTube
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(selectedResource)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    {selectedProgress?.bookmarked ? (
                      <BookmarkCheck className="h-3.5 w-3.5 text-cyan-300" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                    {selectedProgress?.bookmarked ? 'Saved' : 'Save Video'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(selectedResource)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      selectedProgress?.status === 'Completed'
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {selectedProgress?.status === 'Completed' ? 'Completed' : 'Mark Topic Completed'}
                  </button>
                </div>

                <a
                  href={selectedResource.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  Open original on YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {actionFeedback && <p className="mt-2 text-xs text-emerald-300">{actionFeedback}</p>}

              <p className="mt-2 text-[11px] text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3 w-3" />
                Playback uses official YouTube player controls. If a video is unavailable or embedding is disabled by the creator, use the original YouTube link above.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <div className="rounded-xl border border-white/10 bg-[#07090F] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Lesson Summary
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {selectedResource.qualityNotes || 'Curated educator covering core Computer Science concepts.'}
                </p>
                {selectedResource.topic && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Topic: <span className="text-slate-200">{selectedResource.topic}</span>
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#07090F] p-4">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <StickyNote className="h-3.5 w-3.5 text-cyan-300" />
                  Personal Notes
                </label>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={4}
                  placeholder={user ? 'Record timestamps, key ideas, or questions...' : 'Sign in to save personal notes to your account.'}
                  className="mt-2 w-full rounded-lg border border-white/10 bg-[#0D111A] p-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingNote}
                  onClick={handleSaveNote}
                  className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {user ? (savingNote ? 'Saving...' : 'Save Notes') : 'Sign In to Save Notes'}
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#07090F] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Related Practice
                </h3>
                <div className="mt-2.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAcademy(selectedResource.academyId)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D111A] px-3 py-2 text-xs text-slate-200 hover:border-violet-400/50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen className="h-3.5 w-3.5 text-violet-300" />
                      {ACADEMY_LABELS[selectedResource.academyId] || 'Open Academy'}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCodingLab(selectedResource.relatedProblemId)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D111A] px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Code2 className="h-3.5 w-3.5 text-cyan-300" />
                      Practice in Coding Lab
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProjectLab(selectedResource.relatedProjectId)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D111A] px-3 py-2 text-xs text-slate-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FolderGit2 className="h-3.5 w-3.5 text-emerald-300" />
                      Open Project Lab
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB: VIDEO HUB OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 space-y-10">
          {continueWatching.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold text-white">Continue Watching</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {continueWatching.slice(0, 3).map((item) => renderResourceCard(item, 'In progress'))}
              </div>
            </section>
          )}

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Recommended for You</h2>
                <p className="text-xs text-slate-400">
                  Personalized by your target role ({profile?.targetRole || 'Software Engineer'}), level, and active academies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('subjects')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Browse All 24 Subjects →
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommendedList.slice(0, 6).map(({ item, reason }) => renderResourceCard(item, reason))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Popular CSE Lectures</h2>
              <button type="button" onClick={() => setTab('library')} className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer">
                View all →
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {popularLectures.map((item) => renderResourceCard(item))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-white">Programming Tutorials</h2>
            <p className="text-xs text-slate-400">Hands-on full courses in C, C++, Java, Python, JavaScript, SQL, HTML & CSS.</p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {programmingTutorials.map((item) => renderResourceCard(item))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-white">Subject-Wise Quick Access</h2>
              <button type="button" onClick={() => setTab('syllabi')} className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer">
                Open Unit → Topic Maps →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {CSE_SUBJECT_GROUPS.map(({ group, subjects: groupSubjects }) => (
                <div key={group} className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-cyan-300 mb-3">
                    {group}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {groupSubjects.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setSelectedSubjectHub(subj);
                          setTab('subjects');
                        }}
                        className="rounded-lg border border-white/10 bg-[#07090F] px-2.5 py-1.5 text-xs text-slate-200 hover:border-violet-400/60 hover:text-white transition-colors cursor-pointer"
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-white">Recommended YouTube Channels</h2>
              <button type="button" onClick={() => setTab('channels')} className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer">
                All {youtubeChannels.length} Channels →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {youtubeChannels.slice(0, 12).map((ch) => (
                <a
                  key={ch.id}
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/10 bg-[#0D111A] p-4 hover:border-cyan-400/50 transition-colors"
                >
                  <p className="font-display text-sm font-semibold text-white flex items-center justify-between">
                    {ch.name}
                    <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono text-cyan-300">{ch.handle}</p>
                  <p className="mt-2 text-[11px] text-slate-400 line-clamp-2">{ch.bestFor}</p>
                </a>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: SUBJECT-WISE LEARNING (ALL 24 SUBJECTS) */}
      {tab === 'subjects' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">
          <aside className="space-y-4">
            {CSE_SUBJECT_GROUPS.map(({ group, subjects: groupSubjects }) => (
              <div key={group} className="rounded-xl border border-white/10 bg-[#0D111A] p-3.5">
                <h3 className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-2">
                  {group}
                </h3>
                <div className="space-y-1">
                  {groupSubjects.map((subj) => {
                    const count = youtubeCatalog.filter(
                      (r) => r.status === 'Verified Active' && r.subject === subj
                    ).length;
                    const active = selectedSubjectHub === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSelectedSubjectHub(subj)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-violet-600/25 text-white font-medium border border-violet-400/40'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="truncate">{subj}</span>
                        <span className="font-mono text-[10px] text-slate-500 tabular-nums ml-2">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>

          <div className="lg:col-span-3 space-y-6">
            <div className="rounded-xl border border-white/10 bg-[#0D111A] p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                  Subject → Unit → Topic → Videos → Practice
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedSubjectHub}
                </h2>
              </div>
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selectedSubjectHub + ' full course tutorial')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:bg-white/10"
              >
                Search more on YouTube
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {subjectHubUnits.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#0D111A] p-8 text-center">
                <p className="text-sm text-slate-300">
                  No direct playlists assigned to {selectedSubjectHub} yet.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Admins can add verified playlists or videos for this subject anytime inside the Admin Console.
                </p>
              </div>
            ) : (
              subjectHubUnits.map(({ unitName, videos }) => (
                <section key={unitName} className="space-y-3">
                  <h3 className="font-display text-base font-semibold text-white border-b border-white/10 pb-2">
                    {unitName}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {videos.map((v) => renderResourceCard(v, v.topic))}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: UNIT → TOPIC MAPS */}
      {tab === 'syllabi' && (
        <div className="mt-6 space-y-6">
          {SUBJECT_VIDEO_SYLLABI.map((syl) => (
            <section key={syl.id} className="rounded-2xl border border-white/10 bg-[#0D111A] p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">{syl.group}</p>
                  <h2 className="font-display text-xl font-bold text-white">{syl.subject}</h2>
                  <p className="mt-1 text-xs text-slate-400">{syl.overview}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAcademy(syl.academyId)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Open Academy →
                </button>
              </div>

              {syl.units.map((unit) => (
                <div key={unit.unitName} className="space-y-3">
                  <h3 className="font-display text-sm font-semibold text-violet-300">
                    {unit.unitName}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                          <th className="py-2 pr-4 w-[24%]">Topic & Explanation</th>
                          <th className="py-2 pr-4 text-emerald-300">Beginner Video</th>
                          <th className="py-2 pr-4 text-cyan-300">Best Detailed Lecture</th>
                          <th className="py-2 pr-4 text-amber-300">Practical / Coding</th>
                          <th className="py-2 pr-4 text-violet-300">Advanced</th>
                          <th className="py-2">Practice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {unit.topics.map((t) => (
                          <tr key={t.topic} className="align-top">
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-white">{t.topic}</p>
                              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{t.explanation}</p>
                            </td>
                            <td className="py-3 pr-4">{renderSyllabusSlot(t.beginner)}</td>
                            <td className="py-3 pr-4">{renderSyllabusSlot(t.detailed)}</td>
                            <td className="py-3 pr-4">{renderSyllabusSlot(t.practical)}</td>
                            <td className="py-3 pr-4">{renderSyllabusSlot(t.advanced)}</td>
                            <td className="py-3 text-[11px] text-slate-300">{t.practiceHint}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {/* TAB: ALL LECTURES */}
      {tab === 'library' && (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              Showing {filteredResources.length} curated resources (sorted by admin order)
            </p>
            <div className="flex items-center gap-2">
              {(['all', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    difficultyFilter === lvl
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                      : 'text-slate-400 hover:text-white border border-white/10'
                  }`}
                >
                  {lvl === 'all' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>
          </div>
          {filteredResources.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0D111A] p-8 text-center text-sm text-slate-400">
              No lectures match the current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((item) => renderResourceCard(item))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CHANNELS */}
      {tab === 'channels' && (
        <div className="mt-6">
          <p className="mb-3 text-xs text-slate-400 font-mono tabular-nums">
            {filteredChannels.length} recommended educational YouTube channels
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredChannels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0D111A] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        {ch.category}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-white">{ch.name}</h3>
                      <p className="text-xs font-mono text-cyan-300">{ch.handle}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Globe className="h-3 w-3" />
                      {ch.languages.join(', ')}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-slate-300">{ch.bestFor}</p>
                  <p className="mt-2 text-xs text-slate-400">{ch.teachingStrength}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className={`text-[11px] font-medium ${TIER_ACCENT[ch.tier]}`}>
                    {ch.tier}
                  </span>
                  <a
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors"
                  >
                    Open Channel
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SAVED, RECENTLY WATCHED & COMPLETED */}
      {tab === 'saved' && (
        <div className="mt-6 space-y-8">
          {!user ? (
            <div className="rounded-xl border border-white/10 bg-[#0D111A] p-8 text-center">
              <p className="text-sm text-slate-300">
                Sign in with your CSE MASTER account to sync saved videos, recently watched history, study notes, and completed lessons across devices.
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 cursor-pointer"
              >
                Sign In to Sync Progress
              </button>
            </div>
          ) : (
            <>
              <section>
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <History className="h-4 w-4 text-cyan-300" />
                  Recently Watched ({recentlyWatched.length})
                </h2>
                {recentlyWatched.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">Videos you open inside the player will appear here.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {recentlyWatched.map((r) =>
                      renderResourceCard(r, youtubeProgress[r.id]?.updatedAtLabel || 'Recent')
                    )}
                  </div>
                )}
              </section>

              <section>
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-violet-300" />
                  Saved Videos ({savedOnlyResources.length})
                </h2>
                {savedOnlyResources.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">Bookmark any video or playlist to watch later.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {savedOnlyResources.map((r) => renderResourceCard(r, 'Saved for later'))}
                  </div>
                )}
              </section>

              <section>
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Completed Lessons ({completedResources.length})
                </h2>
                {completedResources.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">Mark topics completed as you finish them.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {completedResources.map((r) => renderResourceCard(r, 'Completed'))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
};
