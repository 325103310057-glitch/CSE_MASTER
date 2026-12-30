import React, { useEffect, useState, useCallback } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  doc,
  updateDoc,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';
import {
  Shield,
  RefreshCw,
  Search,
  CheckCircle2,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Pencil,
  Tv,
  X,
  CalendarDays,
  Upload,
  Trash2,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import { ACADEMIES } from '../data/academies';
import { DSA_TOPICS } from '../data/problems';
import {
  ALL_34_DSA_TOPICS,
  IMPORTANCE_BY_ID,
  IMPORTANCE_TIERS,
  TARGET_COMPANIES,
  getProblemImportance,
  getTodayUtcDateKey,
  type ExtendedCodingProblem,
  type ImportanceTier,
} from '../data/dsaMetadata';
import {
  ALL_CSE_SUBJECTS,
  parseYouTubeUrlClient,
  type YouTubeResourceItem,
  type YouTubeResourceType,
  type YouTubeDifficulty,
  type YouTubeTier,
  type YouTubeLanguage,
  type YouTubeStatus,
} from '../data/youtube';

interface AdminYouTubeChannelRow {
  id: string;
  name: string;
  handle?: string;
  url: string;
  category: string;
  academyId: string;
  languageLabel?: string;
  bestFor?: string;
  teachingStrength?: string;
  tier: YouTubeTier;
  published: boolean;
}

interface AdminUserRow {
  uid: string;
  displayName: string;
  email: string;
  role: string;
  status: 'active' | 'suspended';
  totalXp?: number;
}

interface AdminSubmissionRow {
  id: string;
  userId: string;
  projectTitle: string;
  repoUrl: string;
  status: 'Submitted' | 'In Review' | 'Approved' | 'Needs Revision';
  rubricScore?: number;
  feedback?: string;
}

interface AuditLogRow {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  details?: string;
}

export const AdminView: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const {
    createCustomCourse,
    refreshCatalog,
    saveYouTubeResource,
    deleteYouTubeResource,
    saveYouTubeChannel,
    deleteYouTubeChannel,
    problemCatalog,
    saveCodingProblemAdmin,
    deleteCodingProblemAdmin,
    dailySchedules,
    saveDailyScheduleAdmin,
    deleteDailyScheduleAdmin,
  } = useLearning();
  const [tab, setTab] = useState<'overview' | 'users' | 'projects' | 'courses' | 'certificates' | 'youtube' | 'problems' | 'integrations' | 'audit'>('overview');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [submissions, setSubmissions] = useState<AdminSubmissionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Course creation state
  const [cAcademy, setCAcademy] = useState(ACADEMIES[0].id);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cDiff, setCDiff] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [cDuration, setCDuration] = useState('12 hours');

  // External cert form state
  const [certTitle, setCertTitle] = useState('');
  const [certProvider, setCertProvider] = useState('');
  const [certUrl, setCertUrl] = useState('');
  const [certSubject, setCertSubject] = useState('Programming');
  const [certFree, setCertFree] = useState(true);

  // Project review inputs
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});

  // Keyless YouTube video & playlist management state
  const [ytRows, setYtRows] = useState<YouTubeResourceItem[]>([]);
  const [ytRowFilter, setYtRowFilter] = useState('');
  const [editingYtId, setEditingYtId] = useState<string | null>(null);
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannelName, setYtChannelName] = useState('');
  const [ytChannelUrl, setYtChannelUrl] = useState('');
  const [ytType, setYtType] = useState<YouTubeResourceType>('video');
  const [ytEmbedId, setYtEmbedId] = useState('');
  const [ytAcademy, setYtAcademy] = useState(ACADEMIES[0].id);
  const [ytSubject, setYtSubject] = useState('Java');
  const [ytCustomSubject, setYtCustomSubject] = useState('');
  const [ytUnit, setYtUnit] = useState('');
  const [ytTopic, setYtTopic] = useState('');
  const [ytDuration, setYtDuration] = useState('');
  const [ytSortOrder, setYtSortOrder] = useState<number>(100);
  const [ytDifficulty, setYtDifficulty] = useState<YouTubeDifficulty>('Beginner');
  const [ytTier, setYtTier] = useState<YouTubeTier>('Beginner Recommendation');
  const [ytLanguage, setYtLanguage] = useState<YouTubeLanguage>('English');
  const [ytStatus, setYtStatus] = useState<YouTubeStatus>('Verified Active');
  const [ytFeatured, setYtFeatured] = useState(false);
  const [ytQualityNotes, setYtQualityNotes] = useState('');
  const [ytVerifyMsg, setYtVerifyMsg] = useState<string | null>(null);
  const [ytBusy, setYtBusy] = useState(false);

  // Recommended YouTube channel management state
  const [ytChannelRows, setYtChannelRows] = useState<AdminYouTubeChannelRow[]>([]);
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chUrl, setChUrl] = useState('');
  const [chCategory, setChCategory] = useState('Core Computer Science');
  const [chAcademy, setChAcademy] = useState(ACADEMIES[0].id);
  const [chLanguageLabel, setChLanguageLabel] = useState('English');
  const [chBestFor, setChBestFor] = useState('');
  const [chStrength, setChStrength] = useState('');
  const [chTier, setChTier] = useState<YouTubeTier>('Best Detailed Explanation');
  const [chPublished, setChPublished] = useState(true);

  // Read-only server provider status (never exposes secrets)
  const [healthStatus, setHealthStatus] = useState<{
    aiMentor: boolean;
    aiProvider?: string;
    aiModel?: string;
    aiBlockedReason?: string;
    codeSandbox: boolean;
    judge0AuthMode?: 'api_key' | 'keyless_self_hosted' | 'none';
    supportedLanguagesLocal?: string[];
    services?: Array<{
      id: string;
      name: string;
      connectionStatus: string;
      configRequired: boolean;
      dependencyType: string;
      configStatus: string;
      notes: string;
    }>;
  } | null>(null);

  // Coding problem CRUD state
  const [editingProblemId, setEditingProblemId] = useState<string | null>(null);
  const [probTitle, setProbTitle] = useState('');
  const [probLcNum, setProbLcNum] = useState('');
  const [probLcUrl, setProbLcUrl] = useState('');
  const [probDifficulty, setProbDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [probTopic, setProbTopic] = useState<string>(DSA_TOPICS[0]);
  const [probPattern, setProbPattern] = useState('');
  const [probDesc, setProbDesc] = useState('');
  const [probInputFmt, setProbInputFmt] = useState('');
  const [probOutputFmt, setProbOutputFmt] = useState('');
  const [probConstraints, setProbConstraints] = useState('');
  const [probHints, setProbHints] = useState('');
  const [probApproach, setProbApproach] = useState('');
  const [probComplexity, setProbComplexity] = useState('');
  const [probFnName, setProbFnName] = useState('solve');
  const [probStarterJs, setProbStarterJs] = useState('function solve() {\n  // TODO\n}\n');
  const [probPublished, setProbPublished] = useState(true);
  const [probArchived, setProbArchived] = useState(false);
  const [probImportance, setProbImportance] = useState<ImportanceTier>('Important Practice');
  const [probVerifiedCompanies, setProbVerifiedCompanies] = useState('');
  const [probExtraTopics, setProbExtraTopics] = useState('');
  const [probSourceLabel, setProbSourceLabel] = useState('Curated CSE MASTER Catalog');
  const [probSourceVerified, setProbSourceVerified] = useState(false);
  const [probFilter, setProbFilter] = useState('');

  // Permitted JSON bulk dataset import state
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importPreview, setImportPreview] = useState<{
    valid: Array<{
      title: string;
      slug?: string;
      leetcodeNumber?: number;
      leetcodeUrl?: string;
      difficulty: 'Easy' | 'Medium' | 'Hard';
      topic: string;
      pattern?: string;
      description: string;
      inputFormat?: string;
      outputFormat?: string;
      constraintsText?: string;
      hintsText?: string;
      approachText?: string;
      complexityText?: string;
      functionName?: string;
      starterJs?: string;
      importance?: ImportanceTier;
      verifiedCompanyTags?: string[];
      extraTopics?: string[];
      sourceLabel?: string;
      sourceVerified?: boolean;
      published: boolean;
    }>;
    errors: string[];
  } | null>(null);

  // Daily Challenge Scheduler state
  const [schedDate, setSchedDate] = useState(() => getTodayUtcDateKey());
  const [schedEasyId, setSchedEasyId] = useState('');
  const [schedMediumId, setSchedMediumId] = useState('');
  const [schedHardId, setSchedHardId] = useState('');
  const [schedNote, setSchedNote] = useState('');
  const [schedBusy, setSchedBusy] = useState(false);

  const logAudit = useCallback(
    async (action: string, target: string, details: string) => {
      if (!user) return;
      await addDoc(collection(db, 'auditLogs'), {
        actorUid: user.uid,
        actorEmail: user.email || 'admin',
        action,
        target,
        details: details.slice(0, 1000),
        createdAt: serverTimestamp(),
      }).catch(() => {});
    },
    [user]
  );

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [uSnap, pSnap, aSnap, ySnap, cSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'projectSubmissions'), limit(100))),
        getDocs(query(collection(db, 'auditLogs'), limit(50))),
        getDocs(query(collection(db, 'youtubeResources'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'youtubeChannels'), limit(100))).catch(() => null),
      ]);
      setUsers(uSnap.docs.map((d) => d.data() as AdminUserRow));
      setSubmissions(
        pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminSubmissionRow, 'id'>) }))
      );
      setAuditLogs(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRow, 'id'>) })));
      if (ySnap) {
        const sorted = ySnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<YouTubeResourceItem, 'id'>),
            fromFirestore: true,
          }))
          .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
        setYtRows(sorted);
      }
      if (cSnap) {
        setYtChannelRows(
          cSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AdminYouTubeChannelRow, 'id'>),
          }))
        );
      }
      fetch('/api/health')
        .then((r) => r.json())
        .then((data) => {
          const info = data?.integrations ?? data ?? {};
          setHealthStatus({
            aiMentor: info?.aiMentor === 'configured' || info?.aiMentor === true,
            aiProvider: info?.aiProvider,
            aiModel: info?.aiModel,
            aiBlockedReason: info?.aiBlockedReason || undefined,
            codeSandbox:
              info?.codeSandbox === 'judge0_configured' ||
              info?.codeSandbox === 'configured' ||
              info?.codeSandbox === true,
            judge0AuthMode: info?.judge0AuthMode || 'none',
            supportedLanguagesLocal: Array.isArray(info?.supportedLanguagesLocal)
              ? info.supportedLanguagesLocal
              : [],
            services: Array.isArray(data?.services) ? data.services : [],
          });
        })
        .catch(() => {});
    } catch (err) {
      setError('Admin verification failed on the server. Confirm your account has verified admin privileges.');
      try {
        handleFirestoreError(err, OperationType.LIST, 'admin-console');
      } catch {
        // logged cleanly
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-24 text-center">
        <Shield className="w-8 h-8 text-amber-400 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-semibold text-white">Restricted Admin Console</h1>
        <p className="mt-2 text-sm text-slate-400">
          All administrative reads and mutations are strictly enforced by server-side database rules. Sign in with an authorized administrator account.
        </p>
      </div>
    );
  }

  const toggleUserStatus = async (row: AdminUserRow) => {
    const nextStatus = row.status === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', row.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) => prev.map((u) => (u.uid === row.uid ? { ...u, status: nextStatus } : u)));
      await logAudit('user_status_update', row.email, `Changed status to ${nextStatus}`);
      setNotice(`Updated ${row.displayName} to ${nextStatus}.`);
    } catch {
      setError('Could not update user status.');
    }
  };

  const evaluateProject = async (row: AdminSubmissionRow, nextStatus: 'Approved' | 'Needs Revision') => {
    const rubricScore = Math.max(0, Math.min(100, Number(scores[row.id] ?? row.rubricScore ?? 80)));
    const feedback = (feedbacks[row.id] ?? row.feedback ?? '').slice(0, 2000);
    try {
      await updateDoc(doc(db, 'projectSubmissions', row.id), {
        status: nextStatus,
        rubricScore,
        feedback,
        updatedAt: serverTimestamp(),
      });
      setSubmissions((prev) =>
        prev.map((s) => (s.id === row.id ? { ...s, status: nextStatus, rubricScore, feedback } : s))
      );
      await logAudit('project_evaluation', row.projectTitle, `${nextStatus} (${rubricScore}/100)`);
      setNotice(`Evaluated "${row.projectTitle}" as ${nextStatus}.`);
    } catch {
      setError('Failed to save project evaluation.');
    }
  };

  const handlePublishCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCustomCourse({
        academyId: cAcademy,
        title: cTitle,
        description: cDesc,
        difficulty: cDiff,
        duration: cDuration,
        published: true,
      });
      await logAudit('course_published', cTitle, `Academy: ${cAcademy}`);
      setCTitle('');
      setCDesc('');
      setNotice('Course published across the academy catalog.');
    } catch {
      setError('Failed to publish course.');
    }
  };

  const handleAddCert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'externalCertOverrides'), {
        title: certTitle.trim().slice(0, 180),
        provider: certProvider.trim().slice(0, 100),
        officialUrl: certUrl.trim().slice(0, 400),
        subject: certSubject,
        difficulty: 'Beginner',
        duration: 'Self-paced',
        isCourseFree: true,
        isCertificateFree: certFree,
        eligibility: 'Verified by CSE MASTER Admin',
        assessment: 'See official provider page',
        status: 'Verified Active',
        lastVerifiedAt: serverTimestamp(),
        updatedBy: user?.email || 'admin',
      });
      await logAudit('external_cert_added', certTitle, certUrl);
      await refreshCatalog();
      setCertTitle('');
      setCertProvider('');
      setCertUrl('');
      setNotice('External certification listing added and verified.');
    } catch {
      setError('Failed to save certification listing (verify HTTPS URL).');
    }
  };

  const resetYouTubeForm = () => {
    setEditingYtId(null);
    setYtUrl('');
    setYtTitle('');
    setYtChannelName('');
    setYtChannelUrl('');
    setYtType('video');
    setYtEmbedId('');
    setYtSubject('Java');
    setYtCustomSubject('');
    setYtUnit('');
    setYtTopic('');
    setYtDuration('');
    setYtSortOrder(100);
    setYtDifficulty('Beginner');
    setYtTier('Beginner Recommendation');
    setYtLanguage('English');
    setYtStatus('Verified Active');
    setYtFeatured(false);
    setYtQualityNotes('');
    setYtVerifyMsg(null);
  };

  const handleYtUrlInputChange = (raw: string) => {
    setYtUrl(raw);
    const parsed = parseYouTubeUrlClient(raw);
    if (parsed.valid) {
      setYtType(parsed.type);
      if (parsed.embedId) {
        setYtEmbedId(parsed.embedId);
      }
    }
  };

  const handleVerifyYouTubeUrl = async () => {
    if (!ytUrl.trim()) return;
    setYtBusy(true);
    setYtVerifyMsg(null);
    const clientParsed = parseYouTubeUrlClient(ytUrl.trim());
    if (clientParsed.valid) {
      setYtType(clientParsed.type);
      if (clientParsed.embedId) setYtEmbedId(clientParsed.embedId);
    }
    try {
      const resp = await fetch('/api/youtube/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ytUrl.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setYtVerifyMsg(data.error || 'Verification failed.');
        return;
      }
      if (data.type) setYtType(data.type);
      if (typeof data.embedId === 'string') setYtEmbedId(data.embedId);
      if (data.title && !ytTitle) setYtTitle(data.title);
      if (data.authorName && !ytChannelName) setYtChannelName(data.authorName);
      if (data.authorUrl && !ytChannelUrl) setYtChannelUrl(data.authorUrl);
      setYtVerifyMsg(
        data.status === 'verified_oembed'
          ? `Verified via public YouTube oEmbed (${data.type}, embed ID: ${data.embedId}). No API key required.`
          : data.status === 'channel_url_format_valid'
            ? 'Official YouTube channel URL format valid (non-embeddable hub).'
            : `Check result: ${data.status}. Confirm manually before publishing.`
      );
    } catch {
      setYtVerifyMsg('Unable to reach public oEmbed verification endpoint.');
    } finally {
      setYtBusy(false);
    }
  };

  const handleSaveYouTubeForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const finalSubject = ytSubject === '__custom__' ? ytCustomSubject.trim() : ytSubject;
    if (!finalSubject) {
      setError('Please select or enter a subject.');
      return;
    }
    const parsed = parseYouTubeUrlClient(ytUrl.trim());
    const finalEmbedId = ytEmbedId.trim() || (parsed.valid ? parsed.embedId : '');
    try {
      await saveYouTubeResource(
        {
          id: editingYtId || undefined,
          type: ytType,
          title: ytTitle.trim(),
          channelName: ytChannelName.trim(),
          channelUrl: (ytChannelUrl || ytUrl).trim(),
          officialUrl: ytUrl.trim(),
          embedId: finalEmbedId,
          academyId: ytAcademy,
          subject: finalSubject,
          unit: ytUnit.trim() || undefined,
          topic: ytTopic.trim() || undefined,
          duration: ytDuration.trim() || undefined,
          sortOrder: Number.isFinite(Number(ytSortOrder)) ? Math.max(0, Math.min(9999, Number(ytSortOrder))) : 100,
          difficulty: ytDifficulty,
          tier: ytTier,
          language: ytLanguage,
          qualityNotes: ytQualityNotes.trim() || undefined,
          status: ytStatus,
          featured: ytFeatured,
        },
        user?.email || 'admin'
      );
      await logAudit(
        editingYtId ? 'youtube_resource_updated' : 'youtube_resource_created',
        ytTitle,
        `Status: ${ytStatus} · ${finalSubject}${ytUnit ? ` / ${ytUnit}` : ''}`
      );
      await loadAdminData();
      setNotice(
        editingYtId
          ? `Updated "${ytTitle.trim()}" live on the platform.`
          : `Saved "${ytTitle.trim()}" with status "${ytStatus}".`
      );
      resetYouTubeForm();
    } catch {
      setError('Failed to save YouTube resource. Check that URLs use https:// and required fields are filled.');
    }
  };

  const handleEditYtRow = (row: YouTubeResourceItem) => {
    setEditingYtId(row.id);
    setYtUrl(row.officialUrl);
    setYtTitle(row.title);
    setYtChannelName(row.channelName);
    setYtChannelUrl(row.channelUrl || '');
    setYtType(row.type);
    setYtEmbedId(row.embedId || '');
    setYtAcademy(row.academyId || ACADEMIES[0].id);
    if (ALL_CSE_SUBJECTS.includes(row.subject)) {
      setYtSubject(row.subject);
      setYtCustomSubject('');
    } else {
      setYtSubject('__custom__');
      setYtCustomSubject(row.subject);
    }
    setYtUnit(row.unit || '');
    setYtTopic(row.topic || '');
    setYtDuration(row.duration || '');
    setYtSortOrder(row.sortOrder ?? 100);
    setYtDifficulty(row.difficulty);
    setYtTier(row.tier);
    setYtLanguage(row.language);
    setYtStatus(row.status);
    setYtFeatured(Boolean(row.featured));
    setYtQualityNotes(row.qualityNotes || '');
    setYtVerifyMsg(`Editing existing record (${row.id}).`);
  };

  const handleUpdateYtRowStatus = async (
    row: YouTubeResourceItem,
    nextStatus: YouTubeStatus,
    nextFeatured?: boolean,
    nextSortOrder?: number
  ) => {
    try {
      await saveYouTubeResource(
        {
          id: row.id,
          type: row.type,
          title: row.title,
          channelName: row.channelName,
          channelUrl: row.channelUrl,
          officialUrl: row.officialUrl,
          embedId: row.embedId || '',
          academyId: row.academyId,
          subject: row.subject,
          unit: row.unit,
          topic: row.topic,
          sortOrder: nextSortOrder ?? row.sortOrder ?? 100,
          difficulty: row.difficulty,
          tier: row.tier,
          language: row.language,
          duration: row.duration,
          qualityNotes: row.qualityNotes,
          status: nextStatus,
          featured: nextFeatured ?? row.featured,
        },
        user?.email || 'admin'
      );
      await logAudit(
        'youtube_resource_modified',
        row.title,
        `Status=${nextStatus}, Featured=${nextFeatured ?? row.featured}, Order=${nextSortOrder ?? row.sortOrder ?? 100}`
      );
      await loadAdminData();
      setNotice(`Updated "${row.title}".`);
    } catch {
      setError('Failed to update YouTube resource.');
    }
  };

  const handleReorderYtRow = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= ytRows.length) return;
    const current = ytRows[index];
    const neighbor = ytRows[targetIndex];
    const currentOrder = current.sortOrder ?? (index + 1) * 10;
    const neighborOrder = neighbor.sortOrder ?? (targetIndex + 1) * 10;
    const newCurrentOrder = currentOrder === neighborOrder ? (direction < 0 ? Math.max(0, neighborOrder - 1) : neighborOrder + 1) : neighborOrder;
    const newNeighborOrder = currentOrder === neighborOrder ? neighborOrder : currentOrder;
    try {
      await Promise.all([
        saveYouTubeResource(
          {
            id: current.id,
            type: current.type,
            title: current.title,
            channelName: current.channelName,
            channelUrl: current.channelUrl,
            officialUrl: current.officialUrl,
            embedId: current.embedId || '',
            academyId: current.academyId,
            subject: current.subject,
            unit: current.unit,
            topic: current.topic,
            sortOrder: newCurrentOrder,
            difficulty: current.difficulty,
            tier: current.tier,
            language: current.language,
            duration: current.duration,
            qualityNotes: current.qualityNotes,
            status: current.status,
            featured: current.featured,
          },
          user?.email || 'admin'
        ),
        saveYouTubeResource(
          {
            id: neighbor.id,
            type: neighbor.type,
            title: neighbor.title,
            channelName: neighbor.channelName,
            channelUrl: neighbor.channelUrl,
            officialUrl: neighbor.officialUrl,
            embedId: neighbor.embedId || '',
            academyId: neighbor.academyId,
            subject: neighbor.subject,
            unit: neighbor.unit,
            topic: neighbor.topic,
            sortOrder: newNeighborOrder,
            difficulty: neighbor.difficulty,
            tier: neighbor.tier,
            language: neighbor.language,
            duration: neighbor.duration,
            qualityNotes: neighbor.qualityNotes,
            status: neighbor.status,
            featured: neighbor.featured,
          },
          user?.email || 'admin'
        ),
      ]);
      await logAudit('youtube_reordered', current.title, `Swapped order with ${neighbor.title}`);
      await loadAdminData();
      setNotice(`Reordered "${current.title}".`);
    } catch {
      setError('Failed to reorder resources.');
    }
  };

  const handleDeleteYtRow = async (row: YouTubeResourceItem) => {
    try {
      await deleteYouTubeResource(row.id);
      if (editingYtId === row.id) resetYouTubeForm();
      await logAudit('youtube_resource_deleted', row.title, row.id);
      await loadAdminData();
      setNotice(`Deleted "${row.title}".`);
    } catch {
      setError('Failed to delete YouTube resource.');
    }
  };

  const resetChannelForm = () => {
    setEditingChannelId(null);
    setChName('');
    setChHandle('');
    setChUrl('');
    setChCategory('Core Computer Science');
    setChAcademy(ACADEMIES[0].id);
    setChLanguageLabel('English');
    setChBestFor('');
    setChStrength('');
    setChTier('Best Detailed Explanation');
    setChPublished(true);
  };

  const handleSaveChannelForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await saveYouTubeChannel({
        id: editingChannelId || undefined,
        name: chName.trim(),
        handle: chHandle.trim() || undefined,
        url: chUrl.trim(),
        category: chCategory.trim() || 'Core Computer Science',
        academyId: chAcademy,
        languageLabel: chLanguageLabel.trim() || 'English',
        bestFor: chBestFor.trim() || undefined,
        teachingStrength: chStrength.trim() || undefined,
        tier: chTier,
        published: chPublished,
      });
      await logAudit(
        editingChannelId ? 'youtube_channel_updated' : 'youtube_channel_added',
        chName.trim(),
        `Published=${chPublished} · ${chUrl.trim()}`
      );
      await loadAdminData();
      setNotice(
        editingChannelId
          ? `Updated channel "${chName.trim()}".`
          : `Added recommended channel "${chName.trim()}".`
      );
      resetChannelForm();
    } catch {
      setError('Failed to save channel. Ensure the URL is a valid https:// YouTube link.');
    }
  };

  const handleEditChannelRow = (ch: AdminYouTubeChannelRow) => {
    setEditingChannelId(ch.id);
    setChName(ch.name);
    setChHandle(ch.handle || '');
    setChUrl(ch.url);
    setChCategory(ch.category);
    setChAcademy(ch.academyId || ACADEMIES[0].id);
    setChLanguageLabel(ch.languageLabel || 'English');
    setChBestFor(ch.bestFor || '');
    setChStrength(ch.teachingStrength || '');
    setChTier(ch.tier);
    setChPublished(ch.published);
  };

  const handleToggleChannelPublished = async (ch: AdminYouTubeChannelRow) => {
    try {
      await saveYouTubeChannel({
        ...ch,
        published: !ch.published,
      });
      await logAudit('youtube_channel_visibility', ch.name, `Published=${!ch.published}`);
      await loadAdminData();
      setNotice(`${ch.name} is now ${!ch.published ? 'published' : 'hidden'}.`);
    } catch {
      setError('Failed to update channel visibility.');
    }
  };

  const handleDeleteChannelRow = async (ch: AdminYouTubeChannelRow) => {
    try {
      await deleteYouTubeChannel(ch.id);
      if (editingChannelId === ch.id) resetChannelForm();
      await logAudit('youtube_channel_deleted', ch.name, ch.id);
      await loadAdminData();
      setNotice(`Deleted channel "${ch.name}".`);
    } catch {
      setError('Failed to delete channel.');
    }
  };

  const filteredYtRows = ytRows.filter((row) => {
    const q = ytRowFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      row.title.toLowerCase().includes(q) ||
      row.channelName.toLowerCase().includes(q) ||
      row.subject.toLowerCase().includes(q) ||
      (row.unit || '').toLowerCase().includes(q) ||
      (row.topic || '').toLowerCase().includes(q)
    );
  });

  const publishedYtCount = ytRows.filter((r) => r.status === 'Verified Active').length;
  const pendingYtCount = ytRows.filter((r) => r.status === 'Pending Review').length;

  const resetProblemForm = () => {
    setEditingProblemId(null);
    setProbTitle('');
    setProbLcNum('');
    setProbLcUrl('');
    setProbDifficulty('Easy');
    setProbTopic(DSA_TOPICS[0]);
    setProbPattern('');
    setProbDesc('');
    setProbInputFmt('');
    setProbOutputFmt('');
    setProbConstraints('');
    setProbHints('');
    setProbApproach('');
    setProbComplexity('');
    setProbFnName('solve');
    setProbStarterJs('function solve() {\n  // TODO\n}\n');
    setProbPublished(true);
    setProbArchived(false);
    setProbImportance('Important Practice');
    setProbVerifiedCompanies('');
    setProbExtraTopics('');
    setProbSourceLabel('Curated CSE MASTER Catalog');
    setProbSourceVerified(false);
  };

  const handleEditProblem = (p: ExtendedCodingProblem) => {
    setEditingProblemId(p.id);
    setProbTitle(p.title);
    setProbLcNum(p.leetcodeNumber ? String(p.leetcodeNumber) : '');
    setProbLcUrl(p.leetcodeUrl || '');
    setProbDifficulty(p.difficulty);
    setProbTopic(p.topic);
    setProbPattern(p.pattern || '');
    setProbDesc(p.description);
    setProbInputFmt(p.inputFormat || '');
    setProbOutputFmt(p.outputFormat || '');
    setProbConstraints((p.constraints || []).join('\n'));
    setProbHints((p.hints || []).join('\n'));
    setProbApproach(p.editorial?.approach || '');
    setProbComplexity(p.editorial?.complexity || '');
    setProbFnName(p.functionName || 'solve');
    setProbStarterJs(p.starterCode?.javascript || 'function solve() {\n  // TODO\n}\n');
    setProbPublished(p.published !== false);
    setProbArchived(Boolean(p.archived));
    setProbImportance(getProblemImportance(p));
    setProbVerifiedCompanies((p.verifiedCompanyTags || []).join(', '));
    setProbExtraTopics((p.extraTopics || []).join(', '));
    setProbSourceLabel(p.sourceLabel || 'Curated CSE MASTER Catalog');
    setProbSourceVerified(Boolean(p.sourceVerified));
  };

  const toggleCompanyTagInInput = (companyName: string) => {
    const current = probVerifiedCompanies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.includes(companyName);
    const next = exists ? current.filter((c) => c !== companyName) : [...current, companyName];
    setProbVerifiedCompanies(next.join(', '));
  };

  const isSafeHttpsUrl = (raw: string): boolean => {
    if (!raw.trim()) return true;
    try {
      const parsed = new URL(raw.trim());
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleSaveProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!probTitle.trim() || !probDesc.trim()) {
      setError('Problem title and description are required.');
      return;
    }
    if (probLcUrl.trim() && !isSafeHttpsUrl(probLcUrl)) {
      setError('Official problem URL must start with https://');
      return;
    }
    const verifiedCompanyTags = probVerifiedCompanies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    const extraTopics = probExtraTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      await saveCodingProblemAdmin({
        id: editingProblemId || undefined,
        title: probTitle.trim(),
        leetcodeNumber: probLcNum.trim() ? Number(probLcNum) : undefined,
        leetcodeUrl: probLcUrl.trim() || undefined,
        difficulty: probDifficulty,
        topic: probTopic,
        pattern: probPattern.trim() || undefined,
        description: probDesc.trim(),
        inputFormat: probInputFmt.trim() || undefined,
        outputFormat: probOutputFmt.trim() || undefined,
        constraintsText: probConstraints,
        hintsText: probHints,
        approachText: probApproach,
        complexityText: probComplexity,
        functionName: probFnName.trim() || 'solve',
        starterJs: probStarterJs,
        importance: probImportance,
        verifiedCompanyTags,
        extraTopics,
        sourceLabel: probSourceLabel.trim() || undefined,
        sourceVerified: probSourceVerified,
        published: probPublished,
        archived: probArchived,
      });
      await logAudit(
        editingProblemId ? 'problem_updated' : 'problem_created',
        probTitle.trim(),
        `${probDifficulty} · ${probTopic} · ${probImportance}`
      );
      resetProblemForm();
      setNotice('Coding problem saved cleanly.');
    } catch {
      setError('Failed to save coding problem.');
    }
  };

  const handleDeleteProblem = async (p: ExtendedCodingProblem) => {
    try {
      await deleteCodingProblemAdmin(p.id);
      if (editingProblemId === p.id) resetProblemForm();
      await logAudit('problem_deleted', p.title, p.id);
      setNotice(`Deleted Firestore problem "${p.title}".`);
    } catch {
      setError('Failed to delete problem (built-in catalog items can be edited & archived instead).');
    }
  };

  const handleValidateImportJson = () => {
    setImportError(null);
    setImportPreview(null);
    if (!importJsonText.trim()) {
      setImportError('Paste a JSON array of permitted problem records first.');
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(importJsonText);
    } catch {
      setImportError('Invalid JSON syntax. Please provide a valid JSON array.');
      return;
    }
    if (!Array.isArray(parsed)) {
      setImportError('Top-level JSON must be an array of problem objects.');
      return;
    }
    if (parsed.length === 0) {
      setImportError('JSON array is empty.');
      return;
    }
    if (parsed.length > 50) {
      setImportError('Maximum 50 problems per import batch to stay within quota.');
      return;
    }
    const validTiers = new Set<string>(IMPORTANCE_TIERS.map((t) => t.id));
    const valid: NonNullable<typeof importPreview>['valid'] = [];
    const errors: string[] = [];

    parsed.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') {
        errors.push(`Row ${idx + 1}: expected an object.`);
        return;
      }
      const item = raw as Record<string, unknown>;
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const difficulty = item.difficulty;
      const topic = typeof item.topic === 'string' ? item.topic.trim() : '';
      const description = typeof item.description === 'string' ? item.description.trim() : '';
      const lcUrl = typeof item.leetcodeUrl === 'string' ? item.leetcodeUrl.trim() : '';

      if (!title || !topic || !description) {
        errors.push(`Row ${idx + 1}: missing required title, topic, or description.`);
        return;
      }
      if (difficulty !== 'Easy' && difficulty !== 'Medium' && difficulty !== 'Hard') {
        errors.push(`Row ${idx + 1} (${title}): difficulty must be Easy, Medium, or Hard.`);
        return;
      }
      if (lcUrl && !isSafeHttpsUrl(lcUrl)) {
        errors.push(`Row ${idx + 1} (${title}): leetcodeUrl must use https://.`);
        return;
      }
      const impRaw = typeof item.importance === 'string' ? item.importance.trim() : '';
      const importance: ImportanceTier | undefined = validTiers.has(impRaw)
        ? (impRaw as ImportanceTier)
        : undefined;
      const verifiedCompanyTags = Array.isArray(item.verifiedCompanyTags)
        ? item.verifiedCompanyTags.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim()).slice(0, 20)
        : undefined;
      const extraTopics = Array.isArray(item.extraTopics)
        ? item.extraTopics.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim()).slice(0, 12)
        : undefined;

      valid.push({
        title: title.slice(0, 160),
        slug: typeof item.slug === 'string' ? item.slug.trim() : undefined,
        leetcodeNumber: typeof item.leetcodeNumber === 'number' && Number.isFinite(item.leetcodeNumber) ? Math.floor(item.leetcodeNumber) : undefined,
        leetcodeUrl: lcUrl || undefined,
        difficulty,
        topic: topic.slice(0, 80),
        pattern: typeof item.pattern === 'string' ? item.pattern.trim() : undefined,
        description: description.slice(0, 3000),
        inputFormat: typeof item.inputFormat === 'string' ? item.inputFormat.trim() : undefined,
        outputFormat: typeof item.outputFormat === 'string' ? item.outputFormat.trim() : undefined,
        constraintsText: Array.isArray(item.constraints)
          ? item.constraints.filter((x): x is string => typeof x === 'string').join('\n')
          : typeof item.constraintsText === 'string'
            ? item.constraintsText
            : undefined,
        hintsText: Array.isArray(item.hints)
          ? item.hints.filter((x): x is string => typeof x === 'string').join('\n')
          : typeof item.hintsText === 'string'
            ? item.hintsText
            : undefined,
        approachText: typeof item.approach === 'string' ? item.approach.trim() : typeof item.approachText === 'string' ? item.approachText.trim() : undefined,
        complexityText: typeof item.complexity === 'string' ? item.complexity.trim() : typeof item.complexityText === 'string' ? item.complexityText.trim() : undefined,
        functionName: typeof item.functionName === 'string' ? item.functionName.trim() : 'solve',
        starterJs: typeof item.starterJs === 'string' ? item.starterJs : 'function solve() {\n  // TODO\n}\n',
        importance,
        verifiedCompanyTags,
        extraTopics,
        sourceLabel: typeof item.sourceLabel === 'string' ? item.sourceLabel.trim() : 'Admin JSON Import',
        sourceVerified: Boolean(item.sourceVerified),
        published: item.published !== false,
      });
    });

    setImportPreview({ valid, errors });
  };

  const handleCommitImport = async () => {
    if (!importPreview || importPreview.valid.length === 0) return;
    setImportBusy(true);
    setImportError(null);
    setNotice(null);
    let importedCount = 0;
    try {
      for (const row of importPreview.valid) {
        await saveCodingProblemAdmin(row);
        importedCount += 1;
      }
      await logAudit('problem_bulk_import', `${importedCount} problems`, `Skipped: ${importPreview.errors.length}`);
      setNotice(`Imported ${importedCount} permitted problem record${importedCount === 1 ? '' : 's'} into Firestore.`);
      setImportJsonText('');
      setImportPreview(null);
    } catch {
      setImportError(`Import stopped after ${importedCount} item(s). Check permissions and retry remaining rows.`);
    } finally {
      setImportBusy(false);
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setImportError('JSON file must be smaller than 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportJsonText(reader.result);
        setImportPreview(null);
        setImportError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleSaveDailySchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(schedDate)) {
      setError('Date key must use YYYY-MM-DD (UTC) format.');
      return;
    }
    if (!schedEasyId && !schedMediumId && !schedHardId) {
      setError('Select at least one Easy, Medium, or Hard problem to override the deterministic schedule.');
      return;
    }
    setSchedBusy(true);
    try {
      await saveDailyScheduleAdmin({
        dateKey: schedDate,
        easyId: schedEasyId || undefined,
        mediumId: schedMediumId || undefined,
        hardId: schedHardId || undefined,
        note: schedNote.trim() || undefined,
      });
      await logAudit('daily_schedule_saved', schedDate, `E=${schedEasyId || 'auto'}, M=${schedMediumId || 'auto'}, H=${schedHardId || 'auto'}`);
      setNotice(`Saved Daily Coding Challenge schedule for ${schedDate} (UTC).`);
    } catch {
      setError('Failed to save daily challenge schedule.');
    } finally {
      setSchedBusy(false);
    }
  };

  const handleDeleteDailySchedule = async (dateKey: string) => {
    setError(null);
    setNotice(null);
    try {
      await deleteDailyScheduleAdmin(dateKey);
      await logAudit('daily_schedule_deleted', dateKey, 'Reverted to deterministic UTC schedule');
      setNotice(`Removed custom schedule for ${dateKey}; deterministic rotation now applies.`);
    } catch {
      setError('Failed to delete daily challenge schedule.');
    }
  };

  const filteredProblems = problemCatalog.filter((p) => {
    const q = probFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.topic.toLowerCase().includes(q) ||
      String(p.leetcodeNumber ?? '').includes(q) ||
      getProblemImportance(p).toLowerCase().includes(q)
    );
  });

  const sortedScheduleRows = Object.values(dailySchedules).sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey)
  );
  const easyProblems = problemCatalog.filter((p) => p.difficulty === 'Easy' && !p.archived);
  const mediumProblems = problemCatalog.filter((p) => p.difficulty === 'Medium' && !p.archived);
  const hardProblems = problemCatalog.filter((p) => p.difficulty === 'Hard' && !p.archived);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs text-cyan-400">Server-Verified Role Access</p>
          <h1 className="font-display text-3xl font-semibold text-white">Admin Console</h1>
        </div>
        <button
          onClick={() => void loadAdminData()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs text-slate-200 cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['overview', 'users', 'projects', 'courses', 'certificates', 'youtube', 'problems', 'integrations', 'audit'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
              tab === t ? 'bg-violet-600 text-white' : 'bg-[#0D111A] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">{notice}</div>}

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6">
              <p className="text-xs text-slate-400">Registered Students</p>
              <p className="mt-2 font-display text-3xl font-semibold text-white tabular-nums">{users.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6">
              <p className="text-xs text-slate-400">Project Submissions</p>
              <p className="mt-2 font-display text-3xl font-semibold text-white tabular-nums">{submissions.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6">
              <p className="text-xs text-slate-400">Audit Events Logged</p>
              <p className="mt-2 font-display text-3xl font-semibold text-white tabular-nums">{auditLogs.length}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">Runtime Provider Status (Read-Only)</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Secrets are managed strictly in server environment variables and never exposed to browsers or Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('integrations')}
                className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/60 text-[11px] text-cyan-300 cursor-pointer"
              >
                Open Full Integrations View
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#07090F] p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">Google Gemini AI (Central Engine)</span>
                  <span className={healthStatus?.aiMentor ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                    {healthStatus?.aiMentor ? 'Configured' : 'Not Configured'}
                  </span>
                </div>
                <p className="text-slate-400 font-mono text-[11px]">
                  Provider: {healthStatus?.aiProvider || 'google-gemini'} · Model: {healthStatus?.aiModel || 'gemini-helium'}
                </p>
                {healthStatus?.aiBlockedReason && (
                  <p className="text-amber-300/90 text-[11px]">{healthStatus.aiBlockedReason}</p>
                )}
                {!healthStatus?.aiMentor && !healthStatus?.aiBlockedReason && (
                  <p className="text-slate-500 text-[11px]">
                    Check GEMINI_API_KEY in Settings &gt; Secrets (optional GEMINI_MODEL override on server).
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#07090F] p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">Judge0 CE Remote Execution</span>
                  <span className={healthStatus?.codeSandbox ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                    {healthStatus?.codeSandbox
                      ? healthStatus?.judge0AuthMode === 'keyless_self_hosted'
                        ? 'Self-Hosted Active'
                        : 'Configured'
                      : 'Local Sandboxes Only'}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">
                  Local Sandboxes Active: {(healthStatus?.supportedLanguagesLocal || ['javascript', 'sql', 'html', 'css']).join(', ')}
                </p>
                {!healthStatus?.codeSandbox && (
                  <p className="text-slate-500 text-[11px]">
                    Set JUDGE0_API_URL to a free self-hosted Judge0 CE server (no API key required) to run C, C++, Java, Python, Go, Rust, Kotlin, and PHP remotely.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="px-5 py-3 text-white font-medium">{u.displayName}</td>
                  <td className="px-5 py-3 text-slate-400">{u.email}</td>
                  <td className="px-5 py-3 text-slate-300 capitalize">{u.role}</td>
                  <td className={`px-5 py-3 capitalize ${u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'}`}>{u.status}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => void toggleUserStatus(u)}
                      className="text-cyan-300 hover:text-white cursor-pointer"
                    >
                      {u.status === 'active' ? 'Suspend' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'projects' && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-400">No project submissions awaiting review.</p>
          ) : (
            submissions.map((s) => (
              <div key={s.id} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{s.projectTitle}</h3>
                    <a href={s.repoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-300 hover:underline break-all">
                      {s.repoUrl}
                    </a>
                  </div>
                  <span className="text-xs text-slate-300">{s.status}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Score (0-100)"
                    value={scores[s.id] ?? s.rubricScore ?? ''}
                    onChange={(e) => setScores((p) => ({ ...p, [s.id]: Number(e.target.value) }))}
                    className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Review feedback..."
                    value={feedbacks[s.id] ?? s.feedback ?? ''}
                    onChange={(e) => setFeedbacks((p) => ({ ...p, [s.id]: e.target.value }))}
                    className="md:col-span-3 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => void evaluateProject(s, 'Approved')} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer">
                    Approve
                  </button>
                  <button onClick={() => void evaluateProject(s, 'Needs Revision')} className="px-4 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:border-amber-500 cursor-pointer">
                    Request Revision
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'courses' && (
        <form onSubmit={(e) => void handlePublishCourse(e)} className="max-w-xl rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Publish New Course</h2>
          <select value={cAcademy} onChange={(e) => setCAcademy(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
            {ACADEMIES.map((a) => (
              <option key={a.id} value={a.id}>{a.number}. {a.title}</option>
            ))}
          </select>
          <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Course title" className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
          <textarea required rows={3} value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Course syllabus overview..." className="w-full rounded-lg border border-slate-700 bg-[#07090F] p-3 text-xs text-white" />
          <div className="grid grid-cols-2 gap-3">
            <select value={cDiff} onChange={(e) => setCDiff(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
              <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
            </select>
            <input required value={cDuration} onChange={(e) => setCDuration(e.target.value)} placeholder="Duration (e.g. 16 hours)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer">
            Publish Course
          </button>
        </form>
      )}

      {tab === 'certificates' && (
        <form onSubmit={(e) => void handleAddCert(e)} className="max-w-xl rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Add Verified External Certificate</h2>
          <input required value={certTitle} onChange={(e) => setCertTitle(e.target.value)} placeholder="Official Course Title" className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
          <input required value={certProvider} onChange={(e) => setCertProvider(e.target.value)} placeholder="Provider (e.g. IBM SkillsBuild)" className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
          <input required type="url" value={certUrl} onChange={(e) => setCertUrl(e.target.value)} placeholder="https://official-provider.example/course" className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
          <div className="flex items-center justify-between gap-4">
            <input value={certSubject} onChange={(e) => setCertSubject(e.target.value)} placeholder="Subject" className="flex-1 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
            <label className="inline-flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={certFree} onChange={(e) => setCertFree(e.target.checked)} />
              Certificate is 100% free
            </label>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer">
            Save Verified Listing
          </button>
        </form>
      )}

      {tab === 'youtube' && (
        <div className="space-y-6">
          {/* Quick stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4">
              <p className="text-[11px] text-slate-400">Integration Mode</p>
              <p className="mt-1 text-sm font-semibold text-emerald-300">Keyless Public Embed</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4">
              <p className="text-[11px] text-slate-400">Managed Videos / Playlists</p>
              <p className="mt-1 text-lg font-display font-semibold text-white tabular-nums">{ytRows.length}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4">
              <p className="text-[11px] text-slate-400">Published / Pending</p>
              <p className="mt-1 text-lg font-display font-semibold text-white tabular-nums">
                {publishedYtCount} <span className="text-slate-500 text-sm">/ {pendingYtCount}</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4">
              <p className="text-[11px] text-slate-400">Custom / Override Channels</p>
              <p className="mt-1 text-lg font-display font-semibold text-white tabular-nums">{ytChannelRows.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add / Edit Video or Playlist Form */}
            <form onSubmit={(e) => void handleSaveYouTubeForm(e)} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {editingYtId ? 'Edit Video / Playlist' : 'Add Video or Playlist'}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Paste any public YouTube video, playlist, or channel URL — auto-detects embed ID with zero API keys.
                  </p>
                </div>
                {editingYtId && (
                  <button
                    type="button"
                    onClick={resetYouTubeForm}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Cancel
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  required
                  type="url"
                  value={ytUrl}
                  onChange={(e) => handleYtUrlInputChange(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or playlist URL"
                  className="flex-1 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={ytBusy}
                  onClick={() => void handleVerifyYouTubeUrl()}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify Link
                </button>
              </div>
              {ytVerifyMsg && <p className="text-[11px] text-cyan-300">{ytVerifyMsg}</p>}

              <div className="grid grid-cols-2 gap-3">
                <input required value={ytTitle} onChange={(e) => setYtTitle(e.target.value)} placeholder="Video / Playlist Title" className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input required value={ytChannelName} onChange={(e) => setYtChannelName(e.target.value)} placeholder="Channel name" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input type="url" value={ytChannelUrl} onChange={(e) => setYtChannelUrl(e.target.value)} placeholder="Channel URL (https://...)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <select value={ytType} onChange={(e) => setYtType(e.target.value as YouTubeResourceType)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option value="video">Video</option>
                  <option value="playlist">Playlist</option>
                  <option value="channel">Channel Hub</option>
                </select>
                <input value={ytEmbedId} onChange={(e) => setYtEmbedId(e.target.value)} placeholder="Embed ID (auto-detected)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white font-mono" />
                <select value={ytAcademy} onChange={(e) => setYtAcademy(e.target.value)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  {ACADEMIES.map((a) => (
                    <option key={a.id} value={a.id}>{a.number}. {a.title}</option>
                  ))}
                </select>
                <select value={ytSubject} onChange={(e) => setYtSubject(e.target.value)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  {ALL_CSE_SUBJECTS.map((subj) => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                  <option value="__custom__">Other / Custom Subject</option>
                </select>
                {ytSubject === '__custom__' && (
                  <input required value={ytCustomSubject} onChange={(e) => setYtCustomSubject(e.target.value)} placeholder="Enter custom subject name" className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                )}
                <input value={ytUnit} onChange={(e) => setYtUnit(e.target.value)} placeholder="Unit (e.g. Unit 1: Basics)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input value={ytTopic} onChange={(e) => setYtTopic(e.target.value)} placeholder="Topic (e.g. Pointers & Arrays)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input value={ytDuration} onChange={(e) => setYtDuration(e.target.value)} placeholder="Duration (e.g. 2h 15m)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={ytSortOrder}
                  onChange={(e) => setYtSortOrder(Number(e.target.value))}
                  placeholder="Sort Order (lower first)"
                  className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white tabular-nums"
                />
                <select value={ytDifficulty} onChange={(e) => setYtDifficulty(e.target.value as YouTubeDifficulty)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
                </select>
                <select value={ytLanguage} onChange={(e) => setYtLanguage(e.target.value as YouTubeLanguage)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option>English</option><option>Hindi</option><option>Telugu</option><option>Other</option>
                </select>
                <select value={ytTier} onChange={(e) => setYtTier(e.target.value as YouTubeTier)} className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option>Beginner Recommendation</option>
                  <option>Best Detailed Explanation</option>
                  <option>Advanced / Interview Preparation</option>
                </select>
                <select value={ytStatus} onChange={(e) => setYtStatus(e.target.value as YouTubeStatus)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option>Verified Active</option>
                  <option>Pending Review</option>
                  <option>Disabled</option>
                </select>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 px-2">
                  <input type="checkbox" checked={ytFeatured} onChange={(e) => setYtFeatured(e.target.checked)} />
                  Feature resource
                </label>
              </div>
              <textarea rows={2} value={ytQualityNotes} onChange={(e) => setYtQualityNotes(e.target.value)} placeholder="Lesson summary / teaching quality notes..." className="w-full rounded-lg border border-slate-700 bg-[#07090F] p-3 text-xs text-white" />
              <div className="flex items-center gap-3">
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer">
                  {editingYtId ? 'Update Resource' : 'Publish / Save Resource'}
                </button>
                {editingYtId && (
                  <button type="button" onClick={resetYouTubeForm} className="text-xs text-slate-400 hover:text-white cursor-pointer">
                    Discard edits
                  </button>
                )}
              </div>
            </form>

            {/* Manage Recommended Channels Form */}
            <form onSubmit={(e) => void handleSaveChannelForm(e)} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white inline-flex items-center gap-2">
                    <Tv className="w-4 h-4 text-cyan-400" />
                    {editingChannelId ? 'Edit Recommended Channel' : 'Manage Recommended Channels'}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Add or update verified educational channels. Changes sync live to the Video Learning Hub without redeployment.
                  </p>
                </div>
                {editingChannelId && (
                  <button
                    type="button"
                    onClick={resetChannelForm}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input required value={chName} onChange={(e) => setChName(e.target.value)} placeholder="Channel name (e.g. Neso Academy)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input value={chHandle} onChange={(e) => setChHandle(e.target.value)} placeholder="Handle (e.g. @nesoacademy)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white font-mono" />
                <input required type="url" value={chUrl} onChange={(e) => setChUrl(e.target.value)} placeholder="https://www.youtube.com/@channel" className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <input required value={chCategory} onChange={(e) => setChCategory(e.target.value)} placeholder="Category (e.g. Core Computer Science)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <select value={chAcademy} onChange={(e) => setChAcademy(e.target.value)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  {ACADEMIES.map((a) => (
                    <option key={a.id} value={a.id}>{a.number}. {a.title}</option>
                  ))}
                </select>
                <input value={chLanguageLabel} onChange={(e) => setChLanguageLabel(e.target.value)} placeholder="Languages (e.g. English, Hindi)" className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <select value={chTier} onChange={(e) => setChTier(e.target.value as YouTubeTier)} className="rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white">
                  <option>Beginner Recommendation</option>
                  <option>Best Detailed Explanation</option>
                  <option>Advanced / Interview Preparation</option>
                </select>
                <input value={chBestFor} onChange={(e) => setChBestFor(e.target.value)} placeholder="Subjects / topics taught" className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white" />
                <textarea rows={2} value={chStrength} onChange={(e) => setChStrength(e.target.value)} placeholder="Teaching strength & why recommended..." className="col-span-2 rounded-lg border border-slate-700 bg-[#07090F] p-3 text-xs text-white" />
                <label className="col-span-2 inline-flex items-center gap-2 text-xs text-slate-300 px-1">
                  <input type="checkbox" checked={chPublished} onChange={(e) => setChPublished(e.target.checked)} />
                  Published on Video Learning Hub
                </label>
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white cursor-pointer">
                {editingChannelId ? 'Update Channel' : 'Save Recommended Channel'}
              </button>

              <div className="pt-3 border-t border-slate-800/80 space-y-2 max-h-[220px] overflow-y-auto">
                {ytChannelRows.length === 0 ? (
                  <p className="text-[11px] text-slate-400">Built-in verified channels stay active. Add custom channels or overrides here.</p>
                ) : (
                  ytChannelRows.map((ch) => (
                    <div key={ch.id} className="rounded-xl border border-slate-800 bg-[#07090F] p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <a href={ch.url} target="_blank" rel="noopener noreferrer" className="font-medium text-white hover:text-cyan-300 inline-flex items-center gap-1 truncate">
                          {ch.name} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                        <p className="text-[11px] text-slate-400 truncate">
                          {ch.category} · {ch.published ? 'Published' : 'Hidden'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px]">
                        <button type="button" onClick={() => handleEditChannelRow(ch)} className="text-cyan-300 hover:text-white cursor-pointer">Edit</button>
                        <button type="button" onClick={() => void handleToggleChannelPublished(ch)} className="text-amber-300 hover:text-white cursor-pointer">
                          {ch.published ? 'Hide' : 'Publish'}
                        </button>
                        <button type="button" onClick={() => void handleDeleteChannelRow(ch)} className="text-rose-300 hover:text-white cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </form>
          </div>

          {/* Firestore Managed Videos & Reordering Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Managed Videos & Playlists ({filteredYtRows.length} / {ytRows.length})
                </h3>
                <p className="text-[11px] text-slate-400">Built-in verified seed stays active unless overridden. Use Up/Down to reorder live lessons.</p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={ytRowFilter}
                  onChange={(e) => setYtRowFilter(e.target.value)}
                  placeholder="Filter title, subject, unit..."
                  className="rounded-lg border border-slate-700 bg-[#07090F] pl-8 pr-3 py-1.5 text-xs text-white w-56"
                />
              </div>
            </div>
            {filteredYtRows.length === 0 ? (
              <p className="p-6 text-xs text-slate-400">
                {ytRows.length === 0
                  ? 'No custom YouTube records in Firestore yet. Add a video or playlist above to publish it live.'
                  : 'No managed resources match your filter.'}
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Resource</th>
                    <th className="px-4 py-3 font-medium">Subject / Unit / Topic</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredYtRows.map((row) => {
                    const realIdx = ytRows.findIndex((r) => r.id === row.id);
                    return (
                      <tr key={row.id}>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums w-8">{row.sortOrder ?? 100}</span>
                            <button
                              type="button"
                              disabled={realIdx <= 0}
                              onClick={() => void handleReorderYtRow(realIdx, -1)}
                              title="Move up"
                              className="p-1 rounded border border-slate-800 hover:border-slate-600 text-slate-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={realIdx < 0 || realIdx >= ytRows.length - 1}
                              onClick={() => void handleReorderYtRow(realIdx, 1)}
                              title="Move down"
                              className="p-1 rounded border border-slate-800 hover:border-slate-600 text-slate-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <a href={row.officialUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-white hover:text-cyan-300 inline-flex items-center gap-1">
                            {row.title} <ExternalLink className="w-3 h-3" />
                          </a>
                          <p className="text-[11px] text-slate-400">
                            {row.channelName} · {row.language} · {row.type}{row.duration ? ` · ${row.duration}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          <p className="font-medium text-slate-200">{row.subject}</p>
                          {(row.unit || row.topic) && (
                            <p className="text-[11px] text-slate-400">
                              {[row.unit, row.topic].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </td>
                        <td className={`px-4 py-3 font-medium whitespace-nowrap ${row.status === 'Verified Active' ? 'text-emerald-400' : row.status === 'Pending Review' ? 'text-amber-300' : 'text-rose-400'}`}>
                          {row.status}{row.featured ? ' · Featured' : ''}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2.5 whitespace-nowrap">
                          <button type="button" onClick={() => handleEditYtRow(row)} className="inline-flex items-center gap-1 text-cyan-300 hover:text-white cursor-pointer">
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                          {row.status !== 'Verified Active' && (
                            <button type="button" onClick={() => void handleUpdateYtRowStatus(row, 'Verified Active')} className="text-emerald-300 hover:text-white cursor-pointer">Publish</button>
                          )}
                          <button type="button" onClick={() => void handleUpdateYtRowStatus(row, row.status, !row.featured)} className="text-violet-300 hover:text-white cursor-pointer">{row.featured ? 'Unfeature' : 'Feature'}</button>
                          {row.status !== 'Disabled' && (
                            <button type="button" onClick={() => void handleUpdateYtRowStatus(row, 'Disabled')} className="text-amber-300 hover:text-white cursor-pointer">Unpublish</button>
                          )}
                          <button type="button" onClick={() => void handleDeleteYtRow(row)} className="text-rose-300 hover:text-white cursor-pointer">Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'problems' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveProblem} className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                {editingProblemId ? `Edit Problem (${editingProblemId})` : 'Add Coding Problem'}
              </h2>
              {editingProblemId && (
                <button type="button" onClick={resetProblemForm} className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer">
                  <X className="w-3.5 h-3.5" /> Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <input value={probTitle} onChange={(e) => setProbTitle(e.target.value)} placeholder="Problem Title *" required className="md:col-span-2 px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probLcNum} onChange={(e) => setProbLcNum(e.target.value)} placeholder="LeetCode # (optional)" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <select value={probDifficulty} onChange={(e) => setProbDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')} className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <select value={probTopic} onChange={(e) => setProbTopic(e.target.value)} className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                {ALL_34_DSA_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={probImportance} onChange={(e) => setProbImportance(e.target.value as ImportanceTier)} className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                {IMPORTANCE_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>{tier.id}</option>
                ))}
              </select>
              <input value={probPattern} onChange={(e) => setProbPattern(e.target.value)} placeholder="Pattern (e.g. Hash Map)" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probSourceLabel} onChange={(e) => setProbSourceLabel(e.target.value)} placeholder="Source Label" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probLcUrl} onChange={(e) => setProbLcUrl(e.target.value)} placeholder="Official Problem URL (https://...)" className="md:col-span-2 px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probExtraTopics} onChange={(e) => setProbExtraTopics(e.target.value)} placeholder="Extra Topics (comma-separated)" className="md:col-span-2 px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
            </div>

            <div className="space-y-2 text-xs">
              <label className="block text-[11px] text-slate-400">
                Admin-Verified Historical Company Tags (never fabricated frequency stats)
              </label>
              <input
                value={probVerifiedCompanies}
                onChange={(e) => setProbVerifiedCompanies(e.target.value)}
                placeholder="Comma-separated (e.g. Google, Microsoft, Amazon)"
                className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100"
              />
              <div className="flex flex-wrap gap-1.5">
                {TARGET_COMPANIES.map((company) => {
                  const selected = probVerifiedCompanies
                    .split(',')
                    .map((s) => s.trim())
                    .includes(company.name);
                  return (
                    <button
                      key={company.name}
                      type="button"
                      onClick={() => toggleCompanyTagInInput(company.name)}
                      className={`px-2 py-1 rounded border text-[11px] cursor-pointer transition-colors ${
                        selected
                          ? 'border-cyan-500/60 bg-cyan-950/50 text-cyan-200'
                          : 'border-slate-800 bg-[#07090F] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {company.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea value={probDesc} onChange={(e) => setProbDesc(e.target.value)} rows={3} placeholder="Problem statement *" required className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-xs text-slate-100" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input value={probInputFmt} onChange={(e) => setProbInputFmt(e.target.value)} placeholder="Input format" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probOutputFmt} onChange={(e) => setProbOutputFmt(e.target.value)} placeholder="Output format" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <textarea value={probConstraints} onChange={(e) => setProbConstraints(e.target.value)} rows={2} placeholder="Constraints (one per line)" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <textarea value={probHints} onChange={(e) => setProbHints(e.target.value)} rows={2} placeholder="Hints (one per line)" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probApproach} onChange={(e) => setProbApproach(e.target.value)} placeholder="Editorial approach summary" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
              <input value={probComplexity} onChange={(e) => setProbComplexity(e.target.value)} placeholder="Complexity (e.g. Time O(n) · Space O(n))" className="px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-1.5 text-slate-300">
                  <input type="checkbox" checked={probPublished} onChange={(e) => setProbPublished(e.target.checked)} className="accent-emerald-500" />
                  Published
                </label>
                <label className="inline-flex items-center gap-1.5 text-slate-300">
                  <input type="checkbox" checked={probArchived} onChange={(e) => setProbArchived(e.target.checked)} className="accent-amber-500" />
                  Archived
                </label>
                <label className="inline-flex items-center gap-1.5 text-slate-300">
                  <input type="checkbox" checked={probSourceVerified} onChange={(e) => setProbSourceVerified(e.target.checked)} className="accent-cyan-500" />
                  Source Verified
                </label>
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold cursor-pointer">
                {editingProblemId ? 'Update Problem' : 'Save Problem'}
              </button>
            </div>
          </form>

          {/* Daily Challenge Scheduler + Permitted JSON Bulk Import */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-cyan-400" />
                  Daily Challenge Scheduler (UTC)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Override the deterministic UTC daily rotation for a specific date. Leave slots blank to keep automatic picks.
                </p>
              </div>

              <form onSubmit={handleSaveDailySchedule} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">UTC Date (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={schedDate}
                      onChange={(e) => setSchedDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Note (optional)</label>
                    <input
                      value={schedNote}
                      onChange={(e) => setSchedNote(e.target.value)}
                      placeholder="e.g. Graph Week Focus"
                      className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100"
                    />
                  </div>
                </div>
                <select value={schedEasyId} onChange={(e) => setSchedEasyId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                  <option value="">Easy Slot — Automatic deterministic pick</option>
                  {easyProblems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title} ({p.topic})
                    </option>
                  ))}
                </select>
                <select value={schedMediumId} onChange={(e) => setSchedMediumId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                  <option value="">Medium Slot — Automatic deterministic pick</option>
                  {mediumProblems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title} ({p.topic})
                    </option>
                  ))}
                </select>
                <select value={schedHardId} onChange={(e) => setSchedHardId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 text-slate-100">
                  <option value="">Hard Slot — Automatic deterministic pick</option>
                  {hardProblems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title} ({p.topic})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={schedBusy}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {schedBusy ? 'Saving...' : 'Save Schedule Override'}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-800/80 space-y-2 max-h-[200px] overflow-y-auto">
                {sortedScheduleRows.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    No custom overrides set. All students receive the same deterministic UTC daily challenge set.
                  </p>
                ) : (
                  sortedScheduleRows.map((row) => (
                    <div key={row.dateKey} className="rounded-xl border border-slate-800 bg-[#07090F] p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-mono text-white font-semibold">{row.dateKey}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          E: {row.easyId || 'auto'} · M: {row.mediumId || 'auto'} · H: {row.hardId || 'auto'}
                          {row.note ? ` — ${row.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            setSchedDate(row.dateKey);
                            setSchedEasyId(row.easyId || '');
                            setSchedMediumId(row.mediumId || '');
                            setSchedHardId(row.hardId || '');
                            setSchedNote(row.note || '');
                          }}
                          className="text-cyan-300 hover:text-white cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDailySchedule(row.dateKey)}
                          className="text-rose-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    Import Permitted JSON Dataset
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Upload or paste up to 50 permitted problem records (no scraped copyright content). Official URLs must use https://.
                  </p>
                </div>
                <label className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-[11px] text-slate-200 cursor-pointer">
                  Load .json
                  <input type="file" accept=".json,application/json" onChange={handleImportFileChange} className="hidden" />
                </label>
              </div>

              <textarea
                value={importJsonText}
                onChange={(e) => {
                  setImportJsonText(e.target.value);
                  setImportPreview(null);
                  setImportError(null);
                }}
                rows={6}
                placeholder={'[\n  {\n    "title": "Valid Sudoku",\n    "leetcodeNumber": 36,\n    "leetcodeUrl": "https://leetcode.com/problems/valid-sudoku/",\n    "difficulty": "Medium",\n    "topic": "Matrix",\n    "importance": "Important Practice",\n    "sourceLabel": "Official Link",\n    "sourceVerified": true,\n    "description": "Determine if a 9x9 Sudoku board is valid..."\n  }\n]'}
                className="w-full px-3 py-2 rounded-lg bg-[#07090F] border border-slate-800 font-mono text-[11px] text-slate-100"
              />

              {importError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
                  {importError}
                </div>
              )}

              {importPreview && (
                <div className="rounded-xl border border-slate-800 bg-[#07090F] p-3 space-y-2 text-[11px]">
                  <p className="text-slate-200">
                    Validated <strong className="text-emerald-400">{importPreview.valid.length}</strong> ready to import
                    {importPreview.errors.length > 0 && (
                      <span> · <strong className="text-amber-400">{importPreview.errors.length}</strong> skipped</span>
                    )}
                  </p>
                  {importPreview.errors.length > 0 && (
                    <ul className="list-disc pl-4 text-amber-300/90 space-y-0.5 max-h-24 overflow-y-auto">
                      {importPreview.errors.map((err, idx) => <li key={idx}>{err}</li>)}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleValidateImportJson}
                  className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-100 font-medium cursor-pointer"
                >
                  Validate & Preview
                </button>
                <button
                  type="button"
                  disabled={importBusy || !importPreview || importPreview.valid.length === 0}
                  onClick={() => void handleCommitImport()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer disabled:opacity-40"
                >
                  {importBusy ? 'Importing...' : `Import ${importPreview?.valid.length ?? 0} Problem(s)`}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-x-auto">
            <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                Total Catalog: <strong className="text-white tabular-nums">{problemCatalog.length}</strong> problems
              </span>
              <input
                value={probFilter}
                onChange={(e) => setProbFilter(e.target.value)}
                placeholder="Filter by title, #, topic, or tier..."
                className="px-3 py-1.5 rounded-lg bg-[#07090F] border border-slate-800 text-xs text-slate-200"
              />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Problem</th>
                  <th className="px-4 py-2.5">Topic</th>
                  <th className="px-4 py-2.5">Priority</th>
                  <th className="px-4 py-2.5">Level</th>
                  <th className="px-4 py-2.5">State</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredProblems.map((p) => {
                  const imp = IMPORTANCE_BY_ID[getProblemImportance(p)];
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 text-white font-medium">
                        {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title}
                        {p.fromFirestore && <span className="ml-2 text-[10px] text-cyan-400 font-mono">DB</span>}
                        {(p.verifiedCompanyTags?.length ?? 0) > 0 && (
                          <span className="ml-2 text-[10px] text-emerald-400 font-mono" title={p.verifiedCompanyTags?.join(', ')}>
                            {p.verifiedCompanyTags?.length} co.
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{p.topic}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap ${imp.badgeClass}`}>
                          {imp.shortLabel}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">{p.difficulty}</td>
                      <td className="px-4 py-2.5">
                        {p.archived ? (
                          <span className="text-amber-400">Archived</span>
                        ) : p.published === false ? (
                          <span className="text-slate-500">Draft</span>
                        ) : (
                          <span className="text-emerald-400">Published</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-3 whitespace-nowrap">
                        <button type="button" onClick={() => handleEditProblem(p)} className="text-cyan-300 hover:text-white cursor-pointer">Edit</button>
                        {p.fromFirestore && (
                          <button type="button" onClick={() => void handleDeleteProblem(p)} className="text-rose-300 hover:text-white cursor-pointer">Delete</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">Integration & API Key Status</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Read-only audit of every external and open-source service used by CSE MASTER. No secret API keys are ever displayed or sent to browsers, and students are never asked to configure external services.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Service Name</th>
                  <th className="px-5 py-3 font-medium">Connection Status</th>
                  <th className="px-5 py-3 font-medium">Config Required</th>
                  <th className="px-5 py-3 font-medium">Dependency</th>
                  <th className="px-5 py-3 font-medium">Configuration Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(healthStatus?.services || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-slate-400">
                      Loading live integration diagnostics from server...
                    </td>
                  </tr>
                ) : (
                  (healthStatus?.services || []).map((svc) => {
                    const isPositive = svc.connectionStatus === 'Active' || svc.connectionStatus === 'Connected';
                    const isBlocked = svc.connectionStatus.toLowerCase().includes('blocked');
                    return (
                      <tr key={svc.id} className="align-top">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-white">{svc.name}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5 max-w-md">{svc.notes}</p>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${
                              isPositive
                                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                                : isBlocked
                                  ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                                  : 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                            }`}
                          >
                            {svc.connectionStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-slate-300">
                          {svc.configRequired ? 'Yes (Server/Admin)' : 'No'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-300">{svc.dependencyType}</td>
                        <td className="px-5 py-3.5 text-slate-300">{svc.configStatus}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4 space-y-1.5">
              <p className="font-semibold text-emerald-300">Removed / Eliminated Unused Dependencies</p>
              <ul className="list-disc pl-4 text-slate-400 space-y-1">
                <li>Removed OpenAI API integration and all alternative AI-provider variables.</li>
                <li>Removed unused <code className="text-slate-200">ADMIN_SETUP_PASSCODE</code> and <code className="text-slate-200">APP_URL</code> placeholders from <code className="text-slate-200">.env.example</code>.</li>
                <li>Consolidated all platform AI onto one central Google Gemini service (<code className="text-slate-200">GEMINI_API_KEY</code> + optional <code className="text-slate-200">GEMINI_MODEL</code>).</li>
                <li>Zero YouTube Data API keys required — uses public embeds and curated metadata.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0D111A] p-4 space-y-1.5">
              <p className="font-semibold text-cyan-300">Free Self-Hosted Judge0 CE Option</p>
              <p className="text-slate-400 leading-relaxed">
                For C, C++, Java, Python, Go, Rust, PHP, and Kotlin execution without paid RapidAPI quotas, point <code className="text-slate-200">JUDGE0_API_URL</code> in server environment variables to your self-hosted Judge0 CE instance. Leave <code className="text-slate-200">JUDGE0_API_KEY</code> empty.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] divide-y divide-slate-800/70">
          {auditLogs.length === 0 ? (
            <p className="p-6 text-xs text-slate-400">No audit events recorded yet.</p>
          ) : (
            auditLogs.map((l) => (
              <div key={l.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span>
                  <strong className="text-white">{l.action}</strong> · {l.target}
                  {l.details ? <span className="text-slate-400"> — {l.details}</span> : null}
                </span>
                <span className="text-slate-500">{l.actorEmail}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
