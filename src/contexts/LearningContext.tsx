import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  addDoc,
  orderBy,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { ALL_COURSES } from '../data/academies';
import { EXTERNAL_CERTIFICATIONS, type ExternalCertification } from '../data/certifications';
import {
  VERIFIED_YOUTUBE_RESOURCES,
  VERIFIED_YOUTUBE_CHANNELS,
  type YouTubeResourceItem,
  type YouTubeChannelSeed,
  type YouTubeStatus,
  type YouTubeDifficulty,
  type YouTubeTier,
  type YouTubeLanguage,
  type YouTubeResourceType,
} from '../data/youtube';
import { CODING_PROBLEMS, type CodingProblem } from '../data/problems';
import { EXTRA_TOPIC_PROBLEMS, type ExtendedCodingProblem, type ImportanceTier } from '../data/dsaMetadata';

export interface EnrollmentRecord {
  id: string;
  userId: string;
  academyId: string;
  courseId: string;
  courseTitle: string;
  completedLessonsCount: number;
  totalLessonsCount: number;
  progressPercent: number;
  updatedAt?: unknown;
}

export interface LessonProgressRecord {
  id: string;
  userId: string;
  academyId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  bookmarked: boolean;
  note?: string;
  quizScore?: number;
}

export interface CodeSubmissionRecord {
  id: string;
  userId: string;
  problemId: string;
  problemTitle: string;
  language: string;
  sourceCode: string;
  status: 'Passed' | 'Partial' | 'Failed' | 'Compiled' | 'Saved';
  passedCount: number;
  totalCount: number;
  executionTimeMs?: number;
  createdAtLabel?: string;
  createdAtMs?: number;
}

export interface ProjectSubmissionRecord {
  id: string;
  userId: string;
  projectId: string;
  projectTitle: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  repoUrl: string;
  deploymentUrl?: string;
  notes?: string;
  status: 'Submitted' | 'In Review' | 'Approved' | 'Needs Revision';
  rubricScore?: number;
  feedback?: string;
  createdAtLabel?: string;
}

export interface CertificateTrackingRecord {
  id: string;
  userId: string;
  certId: string;
  title: string;
  provider: string;
  officialUrl: string;
  status: 'Saved' | 'In Progress' | 'Completed';
  credentialUrl?: string;
  verifiedFreeCert: boolean;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'Course' | 'Certificate' | 'Challenge' | 'Project' | 'Placement' | 'System';
  read: boolean;
  createdAtLabel?: string;
}

export interface CustomCourseRecord {
  id: string;
  academyId: string;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  instructor?: string;
  published: boolean;
}

export interface YouTubeProgressRecord {
  id: string;
  userId: string;
  resourceId: string;
  resourceTitle: string;
  academyId: string;
  subject: string;
  status: 'Saved' | 'In Progress' | 'Completed';
  note?: string;
  bookmarked: boolean;
  updatedAtLabel?: string;
  updatedAtMs?: number;
}

export interface ProblemProgressRecord {
  id: string;
  userId: string;
  problemId: string;
  problemTitle: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'Not Started' | 'Attempted' | 'Solved' | 'Needs Revision';
  bookmarked: boolean;
  attempts?: number;
  lastLanguage?: string;
  notes?: string;
  updatedAtLabel?: string;
  updatedAtMs?: number;
}

export interface CodingWorkspaceRecord {
  id: string;
  userId: string;
  language: string;
  sourceCode: string;
  stdin?: string;
  theme?: 'vs-dark' | 'light';
  fontSize?: number;
  updatedAtLabel?: string;
}

export interface AIMentorSessionRecord {
  id: string;
  userId: string;
  sessionKey: string;
  problemId?: string;
  problemTitle?: string;
  stage: number;
  solutionRevealed: boolean;
  messagesJson: string;
  updatedAtLabel?: string;
}

export interface AssessmentResultRecord {
  id: string;
  userId: string;
  assessmentId: string;
  title: string;
  type: 'topic' | 'difficulty' | 'timed' | 'weekly' | 'mock_interview';
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  attemptedCount: number;
  solvedCount: number;
  accuracyPercent: number;
  avgTimeMs?: number;
  durationSec?: number;
  score: number;
  createdAtLabel?: string;
}

export interface DailyScheduleRecord {
  dateKey: string;
  easyId?: string;
  mediumId?: string;
  hardId?: string;
  note?: string;
}

interface ReadinessMetrics {
  overallScore: number;
  dsaScore: number;
  coreCsScore: number;
  projectScore: number;
  certScore: number;
  quizScore: number;
  solvedProblemsCount: number;
  completedLessonsCount: number;
  submittedProjectsCount: number;
  completedCertsCount: number;
  unreadNotificationsCount: number;
  savedYouTubeCount: number;
  completedYouTubeCount: number;
  assessmentsCompletedCount: number;
  weakTopics: string[];
  bookmarkedProblemsCount: number;
}

interface LearningContextValue {
  enrollments: EnrollmentRecord[];
  lessonProgress: Record<string, LessonProgressRecord>;
  codeSubmissions: CodeSubmissionRecord[];
  projectSubmissions: ProjectSubmissionRecord[];
  certificateRecords: Record<string, CertificateTrackingRecord>;
  notifications: NotificationRecord[];
  customCourses: CustomCourseRecord[];
  certCatalog: ExternalCertification[];
  youtubeCatalog: YouTubeResourceItem[];
  youtubeChannels: YouTubeChannelSeed[];
  youtubeProgress: Record<string, YouTubeProgressRecord>;
  problemCatalog: ExtendedCodingProblem[];
  problemProgress: Record<string, ProblemProgressRecord>;
  codingWorkspaces: Record<string, CodingWorkspaceRecord>;
  assessmentResults: AssessmentResultRecord[];
  dailySchedules: Record<string, DailyScheduleRecord>;
  loadingData: boolean;
  metrics: ReadinessMetrics;
  refreshUserData: () => Promise<void>;
  enrollCourse: (academyId: string, courseId: string, courseTitle: string, totalLessons: number) => Promise<void>;
  saveLessonState: (payload: {
    academyId: string;
    courseId: string;
    lessonId: string;
    completed?: boolean;
    bookmarked?: boolean;
    note?: string;
    quizScore?: number;
  }) => Promise<void>;
  saveYouTubeState: (payload: {
    resource: YouTubeResourceItem;
    status?: YouTubeProgressRecord['status'];
    bookmarked?: boolean;
    note?: string;
  }) => Promise<void>;
  saveYouTubeResource: (payload: {
    id?: string;
    type: YouTubeResourceType;
    title: string;
    channelName: string;
    channelUrl: string;
    officialUrl: string;
    embedId?: string;
    academyId: string;
    subject: string;
    unit?: string;
    topic?: string;
    sortOrder?: number;
    difficulty: YouTubeDifficulty;
    tier: YouTubeTier;
    language: YouTubeLanguage;
    duration?: string;
    qualityNotes?: string;
    status: YouTubeStatus;
    featured: boolean;
    relatedLessonId?: string;
    relatedProjectId?: string;
  }, updatedByEmail?: string) => Promise<string>;
  deleteYouTubeResource: (resourceId: string) => Promise<void>;
  saveYouTubeChannel: (payload: {
    id?: string;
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
  }) => Promise<string>;
  deleteYouTubeChannel: (channelId: string) => Promise<void>;
  saveProblemProgress: (payload: {
    problem: CodingProblem;
    status?: ProblemProgressRecord['status'];
    bookmarked?: boolean;
    lastLanguage?: string;
    notes?: string;
    incrementAttempt?: boolean;
  }) => Promise<void>;
  saveCodingWorkspace: (payload: {
    language: string;
    sourceCode: string;
    stdin?: string;
    theme?: 'vs-dark' | 'light';
    fontSize?: number;
  }) => Promise<void>;
  saveAssessmentResult: (payload: Omit<AssessmentResultRecord, 'id' | 'userId' | 'createdAtLabel'>) => Promise<void>;
  saveCodingProblemAdmin: (payload: {
    id?: string;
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
    archived?: boolean;
  }) => Promise<string>;
  deleteCodingProblemAdmin: (problemId: string) => Promise<void>;
  saveDailyScheduleAdmin: (payload: DailyScheduleRecord) => Promise<void>;
  deleteDailyScheduleAdmin: (dateKey: string) => Promise<void>;
  saveMentorSession: (payload: {
    sessionKey: string;
    problemId?: string;
    problemTitle?: string;
    stage: number;
    solutionRevealed: boolean;
    messagesJson: string;
  }) => Promise<void>;
  loadMentorSession: (sessionKey: string) => Promise<AIMentorSessionRecord | null>;
  recordCodeSubmission: (payload: Omit<CodeSubmissionRecord, 'id' | 'userId' | 'createdAtLabel'>) => Promise<void>;
  submitProject: (payload: {
    projectId: string;
    projectTitle: string;
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    repoUrl: string;
    deploymentUrl?: string;
    notes?: string;
  }) => Promise<void>;
  trackCertificate: (cert: ExternalCertification, status: CertificateTrackingRecord['status'], credentialUrl?: string) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  dismissNotification: (notifId: string) => Promise<void>;
  createCustomCourse: (payload: Omit<CustomCourseRecord, 'id'>) => Promise<void>;
  refreshCatalog: () => Promise<void>;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function sanitizeIdPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
}

function formatTs(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Recent';
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, addXp } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgressRecord>>({});
  const [codeSubmissions, setCodeSubmissions] = useState<CodeSubmissionRecord[]>([]);
  const [projectSubmissions, setProjectSubmissions] = useState<ProjectSubmissionRecord[]>([]);
  const [certificateRecords, setCertificateRecords] = useState<Record<string, CertificateTrackingRecord>>({});
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [customCourses, setCustomCourses] = useState<CustomCourseRecord[]>([]);
  const [certOverrides, setCertOverrides] = useState<ExternalCertification[]>([]);
  const [youtubeOverrides, setYoutubeOverrides] = useState<YouTubeResourceItem[]>([]);
  const [youtubeChannelOverrides, setYoutubeChannelOverrides] = useState<YouTubeChannelSeed[]>([]);
  const [youtubeProgress, setYoutubeProgress] = useState<Record<string, YouTubeProgressRecord>>({});
  const [problemOverrides, setProblemOverrides] = useState<ExtendedCodingProblem[]>([]);
  const [dailySchedules, setDailySchedules] = useState<Record<string, DailyScheduleRecord>>({});
  const [problemProgress, setProblemProgress] = useState<Record<string, ProblemProgressRecord>>({});
  const [codingWorkspaces, setCodingWorkspaces] = useState<Record<string, CodingWorkspaceRecord>>({});
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResultRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const refreshCatalog = useCallback(async () => {
    try {
      const [coursesSnap, certsSnap, ytSnap, ytChSnap, probSnap, dailySnap] = await Promise.all([
        getDocs(query(collection(db, 'customCourses'), where('published', '==', true), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'externalCertOverrides'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'youtubeResources'), where('status', '==', 'Verified Active'), limit(160))).catch(() => null),
        getDocs(query(collection(db, 'youtubeChannels'), where('published', '==', true), limit(80))).catch(() => null),
        getDocs(query(collection(db, 'codingProblems'), where('published', '==', true), limit(250))).catch(() => null),
        getDocs(query(collection(db, 'dailyChallenges'), limit(90))).catch(() => null),
      ]);
      if (coursesSnap) {
        setCustomCourses(
          coursesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomCourseRecord, 'id'>) }))
        );
      }
      if (certsSnap) {
        setCertOverrides(
          certsSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              title: String(x.title || ''),
              provider: String(x.provider || ''),
              officialUrl: String(x.officialUrl || ''),
              subject: (x.subject || 'Programming') as ExternalCertification['subject'],
              difficulty: (x.difficulty || 'Beginner') as ExternalCertification['difficulty'],
              duration: String(x.duration || 'Self-paced'),
              prerequisites: 'See official provider page',
              learningOutcomes: ['Verified external certification track'],
              isCourseFree: Boolean(x.isCourseFree),
              isCertificateFree: Boolean(x.isCertificateFree),
              eligibilityConditions: String(x.eligibility || 'See official provider page.'),
              assessmentRequirements: String(x.assessment || 'See official provider requirements.'),
              lastVerifiedDate: formatTs(x.lastVerifiedAt),
              availabilityStatus: x.status === 'Verified Active' ? 'Verified Active' : 'Needs Review',
              category: x.isCertificateFree ? 'free_certificate' : 'free_learning_paid_exam',
            };
          })
        );
      }
      if (ytSnap) {
        setYoutubeOverrides(
          ytSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              type: (x.type || 'video') as YouTubeResourceType,
              title: String(x.title || ''),
              channelName: String(x.channelName || ''),
              channelUrl: String(x.channelUrl || ''),
              officialUrl: String(x.officialUrl || ''),
              embedId: typeof x.embedId === 'string' ? x.embedId : '',
              academyId: String(x.academyId || 'core-cs'),
              subject: String(x.subject || 'Computer Science'),
              unit: typeof x.unit === 'string' ? x.unit : undefined,
              topic: typeof x.topic === 'string' ? x.topic : undefined,
              sortOrder: typeof x.sortOrder === 'number' ? x.sortOrder : 100,
              difficulty: (x.difficulty || 'Beginner') as YouTubeDifficulty,
              tier: (x.tier || 'Beginner Recommendation') as YouTubeTier,
              language: (x.language || 'English') as YouTubeLanguage,
              duration: typeof x.duration === 'string' ? x.duration : undefined,
              qualityNotes: typeof x.qualityNotes === 'string' ? x.qualityNotes : undefined,
              status: (x.status || 'Verified Active') as YouTubeStatus,
              featured: Boolean(x.featured),
              relatedLessonId: typeof x.relatedLessonId === 'string' ? x.relatedLessonId : undefined,
              relatedProjectId: typeof x.relatedProjectId === 'string' ? x.relatedProjectId : undefined,
              lastVerifiedLabel: formatTs(x.lastVerifiedAt),
              fromFirestore: true,
            };
          })
        );
      }
      if (ytChSnap) {
        setYoutubeChannelOverrides(
          ytChSnap.docs.map((d) => {
            const x = d.data();
            const langStr = String(x.languageLabel || 'English');
            const languages = langStr
              .split(',')
              .map((s) => s.trim())
              .filter((s): s is YouTubeLanguage => ['English', 'Hindi', 'Telugu', 'Other'].includes(s));
            return {
              id: d.id,
              name: String(x.name || ''),
              handle: String(x.handle || ''),
              url: String(x.url || ''),
              category: String(x.category || 'Core Computer Science'),
              academyId: String(x.academyId || 'core-cs'),
              languages: languages.length ? languages : ['English'],
              bestFor: String(x.bestFor || ''),
              teachingStrength: String(x.teachingStrength || ''),
              tier: (x.tier || 'Beginner Recommendation') as YouTubeTier,
              published: Boolean(x.published),
              fromFirestore: true,
            };
          })
        );
      }
      if (probSnap) {
        setProblemOverrides(
          probSnap.docs.map((d) => {
            const x = d.data();
            const hintsRaw = typeof x.hintsText === 'string' ? x.hintsText : '';
            const constraintsRaw = typeof x.constraintsText === 'string' ? x.constraintsText : '';
            return {
              id: d.id,
              leetcodeNumber: typeof x.leetcodeNumber === 'number' ? x.leetcodeNumber : undefined,
              leetcodeUrl: typeof x.leetcodeUrl === 'string' && x.leetcodeUrl ? x.leetcodeUrl : undefined,
              title: String(x.title || ''),
              difficulty: (x.difficulty || 'Easy') as CodingProblem['difficulty'],
              topic: String(x.topic || 'Arrays'),
              pattern: String(x.pattern || 'General'),
              description: String(x.description || ''),
              inputFormat: String(x.inputFormat || 'See description'),
              outputFormat: String(x.outputFormat || 'See description'),
              examples: [],
              constraints: constraintsRaw
                ? constraintsRaw.split('\n').map((s) => s.trim()).filter(Boolean)
                : ['See official problem statement'],
              hints: hintsRaw
                ? hintsRaw.split('\n').map((s) => s.trim()).filter(Boolean)
                : ['Break the problem down into a brute-force solution first.'],
              editorial: {
                approach: String(x.approachText || 'Work through constraints and edge cases step by step.'),
                complexity: String(x.complexityText || 'Analyze time and space based on your implementation.'),
                keyInsight: String(x.pattern || 'Pattern recognition'),
              },
              functionName: String(x.functionName || 'solve'),
              starterCode: {
                javascript:
                  typeof x.starterJs === 'string' && x.starterJs
                    ? x.starterJs
                    : `function solve() {\n  // Write your solution here\n}\n`,
              },
              testCases: [],
              importance: typeof x.importance === 'string' ? (x.importance as ImportanceTier) : undefined,
              verifiedCompanyTags: Array.isArray(x.verifiedCompanyTags)
                ? x.verifiedCompanyTags.filter((v): v is string => typeof v === 'string')
                : undefined,
              extraTopics: Array.isArray(x.extraTopics)
                ? x.extraTopics.filter((v): v is string => typeof v === 'string')
                : undefined,
              sourceLabel: typeof x.sourceLabel === 'string' ? x.sourceLabel : undefined,
              sourceVerified: Boolean(x.sourceVerified),
              published: Boolean(x.published),
              archived: Boolean(x.archived),
              fromFirestore: true,
            };
          })
        );
      }
      if (dailySnap) {
        const schedMap: Record<string, DailyScheduleRecord> = {};
        dailySnap.docs.forEach((d) => {
          const x = d.data();
          const key = String(x.dateKey || d.id);
          schedMap[key] = {
            dateKey: key,
            easyId: typeof x.easyId === 'string' && x.easyId ? x.easyId : undefined,
            mediumId: typeof x.mediumId === 'string' && x.mediumId ? x.mediumId : undefined,
            hardId: typeof x.hardId === 'string' && x.hardId ? x.hardId : undefined,
            note: typeof x.note === 'string' && x.note ? x.note : undefined,
          };
        });
        setDailySchedules(schedMap);
      }
    } catch {
      // Public catalog falls back gracefully to curated static records
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!user) {
      setEnrollments([]);
      setLessonProgress({});
      setCodeSubmissions([]);
      setProjectSubmissions([]);
      setCertificateRecords({});
      setNotifications([]);
      setYoutubeProgress({});
      setProblemProgress({});
      setCodingWorkspaces({});
      setAssessmentResults([]);
      return;
    }
    setLoadingData(true);
    try {
      const uid = user.uid;
      const [
        enrSnap,
        progSnap,
        codeSnap,
        projSnap,
        certSnap,
        notifSnap,
        ytProgSnap,
        probProgSnap,
        wsSnap,
        assessSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'lessonProgress'), where('userId', '==', uid), limit(150))),
        getDocs(query(collection(db, 'codeSubmissions'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(50))).catch(() =>
          getDocs(query(collection(db, 'codeSubmissions'), where('userId', '==', uid), limit(50)))
        ),
        getDocs(query(collection(db, 'projectSubmissions'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'certificateRecords'), where('userId', '==', uid), limit(60))),
        getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'youtubeProgress'), where('userId', '==', uid), limit(120))).catch(() => null),
        getDocs(query(collection(db, 'problemProgress'), where('userId', '==', uid), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'codingWorkspaces'), where('userId', '==', uid), limit(20))).catch(() => null),
        getDocs(query(collection(db, 'assessmentResults'), where('userId', '==', uid), limit(60))).catch(() => null),
      ]);

      setEnrollments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnrollmentRecord, 'id'>) })));

      const progMap: Record<string, LessonProgressRecord> = {};
      progSnap.docs.forEach((d) => {
        const data = d.data() as Omit<LessonProgressRecord, 'id'>;
        progMap[data.lessonId] = { id: d.id, ...data };
      });
      setLessonProgress(progMap);

      setCodeSubmissions(
        codeSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            problemId: data.problemId,
            problemTitle: data.problemTitle,
            language: data.language,
            sourceCode: data.sourceCode,
            status: data.status,
            passedCount: Number(data.passedCount || 0),
            totalCount: Number(data.totalCount || 0),
            executionTimeMs: typeof data.executionTimeMs === 'number' ? data.executionTimeMs : undefined,
            createdAtLabel: formatTs(data.createdAt),
            createdAtMs:
              data.createdAt && typeof data.createdAt === 'object' && 'toMillis' in data.createdAt
                ? (data.createdAt as { toMillis: () => number }).toMillis()
                : undefined,
          };
        })
      );

      setProjectSubmissions(
        projSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            projectId: data.projectId,
            projectTitle: data.projectTitle,
            level: data.level,
            repoUrl: data.repoUrl,
            deploymentUrl: data.deploymentUrl,
            notes: data.notes,
            status: data.status,
            rubricScore: typeof data.rubricScore === 'number' ? data.rubricScore : undefined,
            feedback: data.feedback,
            createdAtLabel: formatTs(data.createdAt),
          };
        })
      );

      const certMap: Record<string, CertificateTrackingRecord> = {};
      certSnap.docs.forEach((d) => {
        const data = d.data() as Omit<CertificateTrackingRecord, 'id'>;
        certMap[data.certId] = { id: d.id, ...data };
      });
      setCertificateRecords(certMap);

      setNotifications(
        notifSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            title: data.title,
            body: data.body,
            category: data.category,
            read: Boolean(data.read),
            createdAtLabel: formatTs(data.createdAt),
          };
        })
      );

      if (ytProgSnap) {
        const ytMap: Record<string, YouTubeProgressRecord> = {};
        ytProgSnap.docs.forEach((d) => {
          const data = d.data();
          const ts = data.updatedAt;
          const updatedAtMs =
            ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function'
              ? (ts as { toMillis: () => number }).toMillis()
              : 0;
          ytMap[String(data.resourceId)] = {
            id: d.id,
            userId: String(data.userId),
            resourceId: String(data.resourceId),
            resourceTitle: String(data.resourceTitle || ''),
            academyId: String(data.academyId || 'core-cs'),
            subject: String(data.subject || ''),
            status: (data.status || 'Saved') as YouTubeProgressRecord['status'],
            note: typeof data.note === 'string' ? data.note : '',
            bookmarked: Boolean(data.bookmarked),
            updatedAtLabel: formatTs(ts),
            updatedAtMs,
          };
        });
        setYoutubeProgress(ytMap);
      }

      if (probProgSnap) {
        const ppMap: Record<string, ProblemProgressRecord> = {};
        probProgSnap.docs.forEach((d) => {
          const data = d.data();
          const ts = data.updatedAt;
          const updatedAtMs =
            ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function'
              ? (ts as { toMillis: () => number }).toMillis()
              : 0;
          ppMap[String(data.problemId)] = {
            id: d.id,
            userId: String(data.userId),
            problemId: String(data.problemId),
            problemTitle: String(data.problemTitle || ''),
            topic: String(data.topic || ''),
            difficulty: (data.difficulty || 'Easy') as ProblemProgressRecord['difficulty'],
            status: (data.status || 'Not Started') as ProblemProgressRecord['status'],
            bookmarked: Boolean(data.bookmarked),
            attempts: typeof data.attempts === 'number' ? data.attempts : 0,
            lastLanguage: typeof data.lastLanguage === 'string' ? data.lastLanguage : undefined,
            notes: typeof data.notes === 'string' ? data.notes : '',
            updatedAtLabel: formatTs(ts),
            updatedAtMs,
          };
        });
        setProblemProgress(ppMap);
      }

      if (wsSnap) {
        const wsMap: Record<string, CodingWorkspaceRecord> = {};
        wsSnap.docs.forEach((d) => {
          const data = d.data();
          wsMap[String(data.language)] = {
            id: d.id,
            userId: String(data.userId),
            language: String(data.language),
            sourceCode: String(data.sourceCode || ''),
            stdin: typeof data.stdin === 'string' ? data.stdin : '',
            theme: data.theme === 'light' ? 'light' : 'vs-dark',
            fontSize: typeof data.fontSize === 'number' ? data.fontSize : 13,
            updatedAtLabel: formatTs(data.updatedAt),
          };
        });
        setCodingWorkspaces(wsMap);
      }

      if (assessSnap) {
        setAssessmentResults(
          assessSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId),
              assessmentId: String(data.assessmentId),
              title: String(data.title || ''),
              type: (data.type || 'topic') as AssessmentResultRecord['type'],
              topic: String(data.topic || ''),
              difficulty: (data.difficulty || 'Mixed') as AssessmentResultRecord['difficulty'],
              attemptedCount: Number(data.attemptedCount || 0),
              solvedCount: Number(data.solvedCount || 0),
              accuracyPercent: Number(data.accuracyPercent || 0),
              avgTimeMs: typeof data.avgTimeMs === 'number' ? data.avgTimeMs : undefined,
              durationSec: typeof data.durationSec === 'number' ? data.durationSec : undefined,
              score: Number(data.score || 0),
              createdAtLabel: formatTs(data.createdAt),
            };
          })
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'user-learning-state');
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady) return;
    void refreshUserData();
  }, [authReady, refreshUserData]);

  const enrollCourse = useCallback(
    async (academyId: string, courseId: string, courseTitle: string, totalLessons: number) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with a verified Google account to enroll and save progress.');
      }
      const id = `${sanitizeIdPart(user.uid)}_${sanitizeIdPart(courseId)}`;
      const existing = enrollments.find((e) => e.courseId === courseId);
      if (existing) return;
      const safeTotal = Math.max(1, Math.min(500, totalLessons));
      const payload = {
        userId: user.uid,
        academyId: sanitizeIdPart(academyId),
        courseId: sanitizeIdPart(courseId),
        courseTitle: courseTitle.slice(0, 160),
        completedLessonsCount: 0,
        totalLessonsCount: safeTotal,
        progressPercent: 0,
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'enrollments', id), payload);
        setEnrollments((prev) => [
          ...prev,
          {
            id,
            userId: user.uid,
            academyId: payload.academyId,
            courseId: payload.courseId,
            courseTitle: payload.courseTitle,
            completedLessonsCount: 0,
            totalLessonsCount: safeTotal,
            progressPercent: 0,
          },
        ]);
        await addXp(25);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `enrollments/${id}`);
      }
    },
    [user, enrollments, addXp]
  );

  const saveLessonState = useCallback(
    async (payload: {
      academyId: string;
      courseId: string;
      lessonId: string;
      completed?: boolean;
      bookmarked?: boolean;
      note?: string;
      quizScore?: number;
    }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in to save lesson progress, notes, and quiz results.');
      }
      const docId = `${sanitizeIdPart(user.uid)}_${sanitizeIdPart(payload.lessonId)}`;
      const prev = lessonProgress[payload.lessonId];
      const nextCompleted = payload.completed ?? prev?.completed ?? false;
      const nextBookmarked = payload.bookmarked ?? prev?.bookmarked ?? false;
      const nextNote = (payload.note ?? prev?.note ?? '').slice(0, 4000);
      const nextQuizScore =
        typeof payload.quizScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(payload.quizScore)))
          : prev?.quizScore;

      try {
        if (prev) {
          const patch: Record<string, unknown> = {
            completed: nextCompleted,
            bookmarked: nextBookmarked,
            note: nextNote,
            updatedAt: serverTimestamp(),
          };
          if (typeof nextQuizScore === 'number') patch.quizScore = nextQuizScore;
          await updateDoc(doc(db, 'lessonProgress', docId), patch);
        } else {
          const createData: Record<string, unknown> = {
            userId: user.uid,
            academyId: sanitizeIdPart(payload.academyId),
            courseId: sanitizeIdPart(payload.courseId),
            lessonId: sanitizeIdPart(payload.lessonId),
            completed: nextCompleted,
            bookmarked: nextBookmarked,
            note: nextNote,
            updatedAt: serverTimestamp(),
          };
          if (typeof nextQuizScore === 'number') createData.quizScore = nextQuizScore;
          await setDoc(doc(db, 'lessonProgress', docId), createData);
        }

        const updatedMap = {
          ...lessonProgress,
          [payload.lessonId]: {
            id: docId,
            userId: user.uid,
            academyId: payload.academyId,
            courseId: payload.courseId,
            lessonId: payload.lessonId,
            completed: nextCompleted,
            bookmarked: nextBookmarked,
            note: nextNote,
            quizScore: nextQuizScore,
          },
        };
        setLessonProgress(updatedMap);

        if (!prev?.completed && nextCompleted) {
          await addXp(50);
        }

        // Sync enrollment completion percentage if enrolled
        const enrollment = enrollments.find((e) => e.courseId === payload.courseId);
        const courseObj = ALL_COURSES.find((c) => c.id === payload.courseId);
        if (enrollment && courseObj) {
          const doneCount = courseObj.lessons.filter((l) => updatedMap[l.id]?.completed).length;
          const total = Math.max(1, courseObj.lessons.length);
          const pct = Math.min(100, Math.round((doneCount / total) * 100));
          await updateDoc(doc(db, 'enrollments', enrollment.id), {
            completedLessonsCount: doneCount,
            totalLessonsCount: total,
            progressPercent: pct,
            updatedAt: serverTimestamp(),
          });
          setEnrollments((prevList) =>
            prevList.map((e) =>
              e.id === enrollment.id
                ? { ...e, completedLessonsCount: doneCount, totalLessonsCount: total, progressPercent: pct }
                : e
            )
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${docId}`);
      }
    },
    [user, lessonProgress, enrollments, addXp]
  );

  const recordCodeSubmission = useCallback(
    async (payload: Omit<CodeSubmissionRecord, 'id' | 'userId' | 'createdAtLabel'>) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in to save your coding submissions.');
      }
      const clean = {
        userId: user.uid,
        problemId: sanitizeIdPart(payload.problemId),
        problemTitle: payload.problemTitle.slice(0, 160),
        language: payload.language.slice(0, 32),
        sourceCode: payload.sourceCode.slice(0, 64000),
        status: payload.status,
        passedCount: Math.max(0, Math.min(200, Math.round(payload.passedCount))),
        totalCount: Math.max(0, Math.min(200, Math.round(payload.totalCount))),
        executionTimeMs: Math.max(0, Math.min(60000, Math.round(payload.executionTimeMs || 0))),
        createdAt: serverTimestamp(),
      };
      try {
        const ref = await addDoc(collection(db, 'codeSubmissions'), clean);
        setCodeSubmissions((prev) => [
          {
            id: ref.id,
            ...payload,
            userId: user.uid,
            createdAtLabel: 'Just now',
          },
          ...prev,
        ]);
        if (payload.status === 'Passed') await addXp(75);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'codeSubmissions');
      }
    },
    [user, addXp]
  );

  const submitProject = useCallback(
    async (payload: {
      projectId: string;
      projectTitle: string;
      level: 'Beginner' | 'Intermediate' | 'Advanced';
      repoUrl: string;
      deploymentUrl?: string;
      notes?: string;
    }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in to submit your project repository for evaluation.');
      }
      const trimmedRepo = payload.repoUrl.trim();
      if (!trimmedRepo.startsWith('https://')) {
        throw new Error('Repository URL must start with https://');
      }
      const cleanDeploy = payload.deploymentUrl?.trim() || '';
      if (cleanDeploy && !cleanDeploy.startsWith('https://')) {
        throw new Error('Deployment URL must start with https://');
      }
      const id = `${sanitizeIdPart(user.uid)}_${sanitizeIdPart(payload.projectId)}`;
      const existing = projectSubmissions.find((p) => p.projectId === payload.projectId);
      try {
        if (existing) {
          if (existing.status === 'Approved') {
            throw new Error('This project submission has already been approved.');
          }
          await updateDoc(doc(db, 'projectSubmissions', id), {
            repoUrl: trimmedRepo.slice(0, 400),
            deploymentUrl: cleanDeploy.slice(0, 400),
            notes: (payload.notes || '').slice(0, 2000),
            status: 'Submitted',
            updatedAt: serverTimestamp(),
          });
          setProjectSubmissions((prev) =>
            prev.map((p) =>
              p.id === id
                ? { ...p, repoUrl: trimmedRepo, deploymentUrl: cleanDeploy, notes: payload.notes, status: 'Submitted' }
                : p
            )
          );
        } else {
          await setDoc(doc(db, 'projectSubmissions', id), {
            userId: user.uid,
            projectId: sanitizeIdPart(payload.projectId),
            projectTitle: payload.projectTitle.slice(0, 160),
            level: payload.level,
            repoUrl: trimmedRepo.slice(0, 400),
            deploymentUrl: cleanDeploy.slice(0, 400),
            notes: (payload.notes || '').slice(0, 2000),
            status: 'Submitted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProjectSubmissions((prev) => [
            {
              id,
              userId: user.uid,
              projectId: payload.projectId,
              projectTitle: payload.projectTitle,
              level: payload.level,
              repoUrl: trimmedRepo,
              deploymentUrl: cleanDeploy,
              notes: payload.notes,
              status: 'Submitted',
              createdAtLabel: 'Just now',
            },
            ...prev,
          ]);
          await addXp(120);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `projectSubmissions/${id}`);
      }
    },
    [user, projectSubmissions, addXp]
  );

  const trackCertificate = useCallback(
    async (cert: ExternalCertification, status: CertificateTrackingRecord['status'], credentialUrl?: string) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in to save and track free certifications.');
      }
      const id = `${sanitizeIdPart(user.uid)}_${sanitizeIdPart(cert.id)}`;
      const existing = certificateRecords[cert.id];
      const cleanCred = credentialUrl?.trim() || '';
      if (cleanCred && !cleanCred.startsWith('https://')) {
        throw new Error('Credential verification URL must start with https://');
      }
      try {
        if (existing) {
          await updateDoc(doc(db, 'certificateRecords', id), {
            status,
            credentialUrl: cleanCred.slice(0, 400),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'certificateRecords', id), {
            userId: user.uid,
            certId: sanitizeIdPart(cert.id),
            title: cert.title.slice(0, 180),
            provider: cert.provider.slice(0, 100),
            officialUrl: cert.officialUrl.slice(0, 400),
            status,
            credentialUrl: cleanCred.slice(0, 400),
            verifiedFreeCert: cert.isCertificateFree,
            updatedAt: serverTimestamp(),
          });
        }
        setCertificateRecords((prev) => ({
          ...prev,
          [cert.id]: {
            id,
            userId: user.uid,
            certId: cert.id,
            title: cert.title,
            provider: cert.provider,
            officialUrl: cert.officialUrl,
            status,
            credentialUrl: cleanCred,
            verifiedFreeCert: cert.isCertificateFree,
          },
        }));
        if (status === 'Completed' && existing?.status !== 'Completed') {
          await addXp(100);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `certificateRecords/${id}`);
      }
    },
    [user, certificateRecords, addXp]
  );

  const markNotificationRead = useCallback(async (notifId: string) => {
    if (!user || !user.emailVerified) return;
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
      setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
    }
  }, [user]);

  const dismissNotification = useCallback(async (notifId: string) => {
    if (!user || !user.emailVerified) return;
    try {
      await deleteDoc(doc(db, 'notifications', notifId));
      setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notifications/${notifId}`);
    }
  }, [user]);

  const createCustomCourse = useCallback(async (payload: Omit<CustomCourseRecord, 'id'>) => {
    const clean = {
      academyId: sanitizeIdPart(payload.academyId),
      title: payload.title.trim().slice(0, 160),
      description: payload.description.trim().slice(0, 1200),
      difficulty: payload.difficulty,
      duration: payload.duration.trim().slice(0, 60),
      instructor: (payload.instructor || 'CSE MASTER Faculty').trim().slice(0, 100),
      published: payload.published,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, 'customCourses'), clean);
      setCustomCourses((prev) => [{ id: ref.id, ...payload }, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'customCourses');
    }
  }, []);

  const saveYouTubeState = useCallback(
    async (payload: {
      resource: YouTubeResourceItem;
      status?: YouTubeProgressRecord['status'];
      bookmarked?: boolean;
      note?: string;
    }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with a verified Google account to save videos, notes, and completion state.');
      }
      const docId = `${sanitizeIdPart(user.uid)}_${sanitizeIdPart(payload.resource.id)}`;
      const prev = youtubeProgress[payload.resource.id];
      const nextStatus = payload.status ?? prev?.status ?? 'Saved';
      const nextBookmarked = payload.bookmarked ?? prev?.bookmarked ?? false;
      const nextNote = (payload.note ?? prev?.note ?? '').slice(0, 4000);
      const resourceId = sanitizeIdPart(payload.resource.id);
      const academyId = sanitizeIdPart(payload.resource.academyId);
      const resourceTitle = payload.resource.title.slice(0, 180);
      const subject = payload.resource.subject.slice(0, 80);

      try {
        if (prev) {
          await updateDoc(doc(db, 'youtubeProgress', docId), {
            resourceTitle,
            academyId,
            subject,
            status: nextStatus,
            bookmarked: nextBookmarked,
            note: nextNote,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'youtubeProgress', docId), {
            userId: user.uid,
            resourceId,
            resourceTitle,
            academyId,
            subject,
            status: nextStatus,
            bookmarked: nextBookmarked,
            note: nextNote,
            updatedAt: serverTimestamp(),
          });
        }
        setYoutubeProgress((curr) => ({
          ...curr,
          [payload.resource.id]: {
            id: docId,
            userId: user.uid,
            resourceId,
            resourceTitle,
            academyId,
            subject,
            status: nextStatus,
            bookmarked: nextBookmarked,
            note: nextNote,
            updatedAtLabel: 'Just now',
            updatedAtMs: Date.now(),
          },
        }));
        if (prev?.status !== 'Completed' && nextStatus === 'Completed') {
          await addXp(30);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `youtubeProgress/${docId}`);
      }
    },
    [user, youtubeProgress, addXp]
  );

  const saveYouTubeResource = useCallback(
    async (
      payload: {
        id?: string;
        type: YouTubeResourceType;
        title: string;
        channelName: string;
        channelUrl: string;
        officialUrl: string;
        embedId?: string;
        academyId: string;
        subject: string;
        unit?: string;
        topic?: string;
        sortOrder?: number;
        difficulty: YouTubeDifficulty;
        tier: YouTubeTier;
        language: YouTubeLanguage;
        duration?: string;
        qualityNotes?: string;
        status: YouTubeStatus;
        featured: boolean;
        relatedLessonId?: string;
        relatedProjectId?: string;
      },
      updatedByEmail?: string
    ): Promise<string> => {
      const resourceId = payload.id ? sanitizeIdPart(payload.id) : `yt_${Date.now()}`;
      const cleanEmbed = (payload.embedId || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
      const data: Record<string, unknown> = {
        type: payload.type,
        title: payload.title.trim().slice(0, 180),
        channelName: payload.channelName.trim().slice(0, 100),
        channelUrl: payload.channelUrl.trim().slice(0, 400),
        officialUrl: payload.officialUrl.trim().slice(0, 400),
        embedId: cleanEmbed,
        academyId: sanitizeIdPart(payload.academyId),
        subject: payload.subject.trim().slice(0, 80),
        unit: (payload.unit || '').trim().slice(0, 120),
        topic: (payload.topic || '').trim().slice(0, 120),
        sortOrder: Math.max(0, Math.min(10000, Math.round(Number(payload.sortOrder) || 100))),
        difficulty: payload.difficulty,
        tier: payload.tier,
        language: payload.language,
        duration: (payload.duration || '').trim().slice(0, 60),
        qualityNotes: (payload.qualityNotes || '').trim().slice(0, 600),
        status: payload.status,
        featured: Boolean(payload.featured),
        relatedLessonId: (payload.relatedLessonId || '').trim().slice(0, 80),
        relatedProjectId: (payload.relatedProjectId || '').trim().slice(0, 80),
        lastVerifiedAt: serverTimestamp(),
        updatedBy: (updatedByEmail || user?.email || 'admin').slice(0, 160),
      };
      try {
        await setDoc(doc(db, 'youtubeResources', resourceId), data);
        await refreshCatalog();
        return resourceId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `youtubeResources/${resourceId}`);
        throw err;
      }
    },
    [user, refreshCatalog]
  );

  const deleteYouTubeResource = useCallback(
    async (resourceId: string) => {
      try {
        await deleteDoc(doc(db, 'youtubeResources', resourceId));
        setYoutubeOverrides((prev) => prev.filter((r) => r.id !== resourceId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `youtubeResources/${resourceId}`);
      }
    },
    []
  );

  const saveYouTubeChannel = useCallback(
    async (payload: {
      id?: string;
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
    }): Promise<string> => {
      const channelId = payload.id ? sanitizeIdPart(payload.id) : `ch_${Date.now()}`;
      try {
        await setDoc(doc(db, 'youtubeChannels', channelId), {
          name: payload.name.trim().slice(0, 100),
          handle: (payload.handle || '').trim().slice(0, 80),
          url: payload.url.trim().slice(0, 400),
          category: payload.category.trim().slice(0, 100),
          academyId: sanitizeIdPart(payload.academyId),
          languageLabel: (payload.languageLabel || 'English').trim().slice(0, 80),
          bestFor: (payload.bestFor || '').trim().slice(0, 300),
          teachingStrength: (payload.teachingStrength || '').trim().slice(0, 400),
          tier: payload.tier,
          published: Boolean(payload.published),
          updatedAt: serverTimestamp(),
        });
        await refreshCatalog();
        return channelId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `youtubeChannels/${channelId}`);
        throw err;
      }
    },
    [refreshCatalog]
  );

  const deleteYouTubeChannel = useCallback(async (channelId: string) => {
    try {
      await deleteDoc(doc(db, 'youtubeChannels', channelId));
      setYoutubeChannelOverrides((prev) => prev.filter((c) => c.id !== channelId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `youtubeChannels/${channelId}`);
    }
  }, []);

  const saveProblemProgress = useCallback(
    async (payload: {
      problem: CodingProblem;
      status?: ProblemProgressRecord['status'];
      bookmarked?: boolean;
      lastLanguage?: string;
      notes?: string;
      incrementAttempt?: boolean;
    }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Sign in with a verified email account to save problem progress.');
      }
      const pId = sanitizeIdPart(payload.problem.id);
      const docId = `${sanitizeIdPart(user.uid)}_${pId}`;
      const prev = problemProgress[payload.problem.id];
      const nextStatus = payload.status ?? prev?.status ?? 'Attempted';
      const nextBookmarked = payload.bookmarked ?? prev?.bookmarked ?? false;
      const nextAttempts = (prev?.attempts || 0) + (payload.incrementAttempt ? 1 : 0);
      const nextLang = (payload.lastLanguage ?? prev?.lastLanguage ?? 'javascript').slice(0, 32);
      const nextNotes = (payload.notes ?? prev?.notes ?? '').slice(0, 4000);
      try {
        await setDoc(doc(db, 'problemProgress', docId), {
          userId: user.uid,
          problemId: pId,
          problemTitle: payload.problem.title.slice(0, 160),
          topic: payload.problem.topic.slice(0, 80),
          difficulty: payload.problem.difficulty,
          status: nextStatus,
          bookmarked: nextBookmarked,
          attempts: nextAttempts,
          lastLanguage: nextLang,
          notes: nextNotes,
          updatedAt: serverTimestamp(),
        });
        setProblemProgress((curr) => ({
          ...curr,
          [payload.problem.id]: {
            id: docId,
            userId: user.uid,
            problemId: pId,
            problemTitle: payload.problem.title,
            topic: payload.problem.topic,
            difficulty: payload.problem.difficulty,
            status: nextStatus,
            bookmarked: nextBookmarked,
            attempts: nextAttempts,
            lastLanguage: nextLang,
            notes: nextNotes,
            updatedAtLabel: 'Just now',
            updatedAtMs: Date.now(),
          },
        }));
        if (prev?.status !== 'Solved' && nextStatus === 'Solved') {
          await addXp(payload.problem.difficulty === 'Hard' ? 120 : payload.problem.difficulty === 'Medium' ? 75 : 40);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `problemProgress/${docId}`);
        throw err;
      }
    },
    [user, problemProgress, addXp]
  );

  const saveCodingWorkspace = useCallback(
    async (payload: {
      language: string;
      sourceCode: string;
      stdin?: string;
      theme?: 'vs-dark' | 'light';
      fontSize?: number;
    }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Sign in with a verified email account to save your coding workspace.');
      }
      const lang = payload.language.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'javascript';
      const docId = `${sanitizeIdPart(user.uid)}_${lang}`;
      try {
        await setDoc(doc(db, 'codingWorkspaces', docId), {
          userId: user.uid,
          language: lang,
          sourceCode: payload.sourceCode.slice(0, 64000),
          stdin: (payload.stdin || '').slice(0, 16000),
          theme: payload.theme === 'light' ? 'light' : 'vs-dark',
          fontSize: Math.max(10, Math.min(24, Math.round(Number(payload.fontSize) || 13))),
          updatedAt: serverTimestamp(),
        });
        setCodingWorkspaces((prev) => ({
          ...prev,
          [lang]: {
            id: docId,
            userId: user.uid,
            language: lang,
            sourceCode: payload.sourceCode,
            stdin: payload.stdin || '',
            theme: payload.theme === 'light' ? 'light' : 'vs-dark',
            fontSize: Math.max(10, Math.min(24, Math.round(Number(payload.fontSize) || 13))),
            updatedAtLabel: 'Just now',
          },
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `codingWorkspaces/${docId}`);
        throw err;
      }
    },
    [user]
  );

  const saveAssessmentResult = useCallback(
    async (payload: Omit<AssessmentResultRecord, 'id' | 'userId' | 'createdAtLabel'>) => {
      if (!user || !user.emailVerified) {
        throw new Error('Sign in with a verified account to store assessment results.');
      }
      try {
        const ref = await addDoc(collection(db, 'assessmentResults'), {
          userId: user.uid,
          assessmentId: sanitizeIdPart(payload.assessmentId),
          title: payload.title.slice(0, 160),
          type: payload.type,
          topic: payload.topic.slice(0, 80),
          difficulty: payload.difficulty,
          attemptedCount: Math.max(0, Math.min(200, Math.round(payload.attemptedCount))),
          solvedCount: Math.max(0, Math.min(200, Math.round(payload.solvedCount))),
          accuracyPercent: Math.max(0, Math.min(100, Math.round(payload.accuracyPercent))),
          avgTimeMs: Math.max(0, Math.min(60000, Math.round(payload.avgTimeMs || 0))),
          durationSec: Math.max(0, Math.min(86400, Math.round(payload.durationSec || 0))),
          score: Math.max(0, Math.min(100, Math.round(payload.score))),
          createdAt: serverTimestamp(),
        });
        setAssessmentResults((prev) => [
          {
            id: ref.id,
            userId: user.uid,
            ...payload,
            createdAtLabel: 'Just now',
          },
          ...prev,
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'assessmentResults');
        throw err;
      }
    },
    [user]
  );

  const saveCodingProblemAdmin = useCallback(
    async (payload: {
      id?: string;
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
      archived?: boolean;
    }): Promise<string> => {
      const problemId = payload.id ? sanitizeIdPart(payload.id) : `prob_${Date.now()}`;
      const docData: Record<string, unknown> = {
        title: payload.title.trim().slice(0, 160),
        slug: (payload.slug || '').trim().slice(0, 120),
        leetcodeUrl: (payload.leetcodeUrl || '').trim().slice(0, 400),
        difficulty: payload.difficulty,
        topic: payload.topic.trim().slice(0, 80),
        pattern: (payload.pattern || '').trim().slice(0, 100),
        description: payload.description.trim().slice(0, 4000),
        inputFormat: (payload.inputFormat || '').trim().slice(0, 600),
        outputFormat: (payload.outputFormat || '').trim().slice(0, 600),
        constraintsText: (payload.constraintsText || '').trim().slice(0, 1200),
        hintsText: (payload.hintsText || '').trim().slice(0, 1600),
        approachText: (payload.approachText || '').trim().slice(0, 2000),
        complexityText: (payload.complexityText || '').trim().slice(0, 200),
        functionName: (payload.functionName || 'solve').trim().slice(0, 60),
        starterJs: (payload.starterJs || '').slice(0, 8000),
        published: Boolean(payload.published),
        archived: Boolean(payload.archived),
        updatedAt: serverTimestamp(),
      };
      if (typeof payload.leetcodeNumber === 'number' && payload.leetcodeNumber >= 1) {
        docData.leetcodeNumber = Math.round(payload.leetcodeNumber);
      }
      if (payload.importance) docData.importance = payload.importance;
      if (Array.isArray(payload.verifiedCompanyTags) && payload.verifiedCompanyTags.length > 0) {
        docData.verifiedCompanyTags = payload.verifiedCompanyTags.slice(0, 25);
      }
      if (Array.isArray(payload.extraTopics) && payload.extraTopics.length > 0) {
        docData.extraTopics = payload.extraTopics.slice(0, 15);
      }
      if (payload.sourceLabel) docData.sourceLabel = payload.sourceLabel.trim().slice(0, 100);
      if (typeof payload.sourceVerified === 'boolean') docData.sourceVerified = payload.sourceVerified;
      try {
        await setDoc(doc(db, 'codingProblems', problemId), docData);
        await refreshCatalog();
        return problemId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `codingProblems/${problemId}`);
        throw err;
      }
    },
    [refreshCatalog]
  );

  const deleteCodingProblemAdmin = useCallback(async (problemId: string) => {
    try {
      await deleteDoc(doc(db, 'codingProblems', problemId));
      setProblemOverrides((prev) => prev.filter((p) => p.id !== problemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `codingProblems/${problemId}`);
      throw err;
    }
  }, []);

  const saveDailyScheduleAdmin = useCallback(
    async (payload: DailyScheduleRecord) => {
      const dateKey = payload.dateKey.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        throw new Error('Date must use YYYY-MM-DD format.');
      }
      const docData: Record<string, unknown> = {
        dateKey,
        updatedAt: serverTimestamp(),
      };
      if (payload.easyId) docData.easyId = payload.easyId.slice(0, 128);
      if (payload.mediumId) docData.mediumId = payload.mediumId.slice(0, 128);
      if (payload.hardId) docData.hardId = payload.hardId.slice(0, 128);
      if (payload.note) docData.note = payload.note.trim().slice(0, 400);
      try {
        await setDoc(doc(db, 'dailyChallenges', dateKey), docData);
        await refreshCatalog();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `dailyChallenges/${dateKey}`);
        throw err;
      }
    },
    [refreshCatalog]
  );

  const deleteDailyScheduleAdmin = useCallback(async (dateKey: string) => {
    try {
      await deleteDoc(doc(db, 'dailyChallenges', dateKey));
      setDailySchedules((prev) => {
        const next = { ...prev };
        delete next[dateKey];
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dailyChallenges/${dateKey}`);
      throw err;
    }
  }, []);

  const saveMentorSession = useCallback(
    async (payload: {
      sessionKey: string;
      problemId?: string;
      problemTitle?: string;
      stage: number;
      solutionRevealed: boolean;
      messagesJson: string;
    }) => {
      if (!user || !user.emailVerified) return;
      const safeKey = sanitizeIdPart(payload.sessionKey);
      const docId = `${sanitizeIdPart(user.uid)}_${safeKey}`;
      try {
        await setDoc(doc(db, 'aiMentorSessions', docId), {
          userId: user.uid,
          sessionKey: safeKey,
          problemId: (payload.problemId || '').slice(0, 128),
          problemTitle: (payload.problemTitle || '').slice(0, 160),
          stage: Math.max(1, Math.min(10, Math.round(payload.stage))),
          solutionRevealed: Boolean(payload.solutionRevealed),
          messagesJson: payload.messagesJson.slice(0, 48000),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking mentor transcript save
      }
    },
    [user]
  );

  const loadMentorSession = useCallback(
    async (sessionKey: string): Promise<AIMentorSessionRecord | null> => {
      if (!user) return null;
      const safeKey = sanitizeIdPart(sessionKey);
      const docId = `${sanitizeIdPart(user.uid)}_${safeKey}`;
      try {
        const snap = await getDocs(
          query(collection(db, 'aiMentorSessions'), where('userId', '==', user.uid), where('sessionKey', '==', safeKey), limit(1))
        );
        if (snap.empty) return null;
        const d = snap.docs[0];
        const x = d.data();
        return {
          id: d.id,
          userId: String(x.userId),
          sessionKey: String(x.sessionKey),
          problemId: typeof x.problemId === 'string' ? x.problemId : undefined,
          problemTitle: typeof x.problemTitle === 'string' ? x.problemTitle : undefined,
          stage: Number(x.stage || 1),
          solutionRevealed: Boolean(x.solutionRevealed),
          messagesJson: String(x.messagesJson || '[]'),
          updatedAtLabel: formatTs(x.updatedAt),
        };
      } catch {
        void docId;
        return null;
      }
    },
    [user]
  );

  const certCatalog = useMemo(() => {
    const map = new Map<string, ExternalCertification>();
    EXTERNAL_CERTIFICATIONS.forEach((c) => map.set(c.id, c));
    certOverrides.forEach((c) => map.set(c.id, c));
    return Array.from(map.values());
  }, [certOverrides]);

  const youtubeCatalog = useMemo(() => {
    const map = new Map<string, YouTubeResourceItem>();
    VERIFIED_YOUTUBE_RESOURCES.forEach((r) => map.set(r.id, r));
    youtubeOverrides.forEach((r) => {
      if (r.status === 'Disabled') {
        map.delete(r.id);
      } else {
        map.set(r.id, r);
      }
    });
    return Array.from(map.values()).sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  }, [youtubeOverrides]);

  const youtubeChannels = useMemo(() => {
    const map = new Map<string, YouTubeChannelSeed>();
    VERIFIED_YOUTUBE_CHANNELS.forEach((c) => map.set(c.id, c));
    youtubeChannelOverrides.forEach((c) => {
      if (c.published === false) {
        map.delete(c.id);
      } else {
        map.set(c.id, c);
      }
    });
    return Array.from(map.values());
  }, [youtubeChannelOverrides]);

  const problemCatalog = useMemo<ExtendedCodingProblem[]>(() => {
    const map = new Map<string, ExtendedCodingProblem>();
    CODING_PROBLEMS.forEach((p) => map.set(p.id, p));
    EXTRA_TOPIC_PROBLEMS.forEach((p) => map.set(p.id, p));
    problemOverrides.forEach((p) => {
      if (p.archived || p.published === false) {
        map.delete(p.id);
      } else {
        map.set(p.id, p);
      }
    });
    return Array.from(map.values());
  }, [problemOverrides]);

  // Real calculated readiness metrics from actual student records (no fake progress!)
  const metrics = useMemo<ReadinessMetrics>(() => {
    const passedProblems = new Set(
      codeSubmissions.filter((s) => s.status === 'Passed').map((s) => s.problemId)
    );
    Object.values(problemProgress).forEach((pp) => {
      if (pp.status === 'Solved') passedProblems.add(pp.problemId);
    });
    const solvedProblemsCount = passedProblems.size;
    const bookmarkedProblemsCount = Object.values(problemProgress).filter((p) => p.bookmarked).length;
    const weakTopicsSet = new Set<string>();
    Object.values(problemProgress).forEach((p) => {
      if (p.status === 'Needs Revision' || p.status === 'Attempted') weakTopicsSet.add(p.topic);
    });
    codeSubmissions.forEach((s) => {
      if (s.status === 'Failed' || s.status === 'Partial') {
        const matched = problemCatalog.find((p) => p.id === s.problemId);
        if (matched) weakTopicsSet.add(matched.topic);
      }
    });

    const progressValues = Object.values(lessonProgress);
    const completedLessonsCount = progressValues.filter((p) => p.completed).length;
    const quizScores = progressValues
      .map((p) => p.quizScore)
      .filter((s): s is number => typeof s === 'number');
    const avgQuiz = quizScores.length
      ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
      : 0;
    const submittedProjectsCount = projectSubmissions.length;
    const completedCertsCount = Object.values(certificateRecords).filter((c) => c.status === 'Completed').length;
    const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
    const ytValues = Object.values(youtubeProgress);
    const savedYouTubeCount = ytValues.filter((y) => y.bookmarked).length;
    const completedYouTubeCount = ytValues.filter((y) => y.status === 'Completed').length;

    const totalLessonsAvailable = Math.max(1, ALL_COURSES.reduce((acc, c) => acc + c.lessons.length, 0));
    const dsaScore = Math.min(100, Math.round((solvedProblemsCount / Math.max(1, problemCatalog.length)) * 100));
    const coreCsScore = Math.min(100, Math.round((completedLessonsCount / totalLessonsAvailable) * 100));
    const projectScore = Math.min(100, Math.round((submittedProjectsCount / 3) * 100));
    const certScore = Math.min(100, Math.round((completedCertsCount / 3) * 100));
    const overallScore = Math.round(
      dsaScore * 0.35 + coreCsScore * 0.25 + projectScore * 0.2 + avgQuiz * 0.1 + certScore * 0.1
    );

    return {
      overallScore,
      dsaScore,
      coreCsScore,
      projectScore,
      certScore,
      quizScore: avgQuiz,
      solvedProblemsCount,
      completedLessonsCount,
      submittedProjectsCount,
      completedCertsCount,
      unreadNotificationsCount,
      savedYouTubeCount,
      completedYouTubeCount,
      assessmentsCompletedCount: assessmentResults.length,
      weakTopics: Array.from(weakTopicsSet).slice(0, 6),
      bookmarkedProblemsCount,
    };
  }, [
    codeSubmissions,
    problemProgress,
    problemCatalog,
    lessonProgress,
    projectSubmissions,
    certificateRecords,
    notifications,
    youtubeProgress,
    assessmentResults,
  ]);

  return (
    <LearningContext.Provider
      value={{
        enrollments,
        lessonProgress,
        codeSubmissions,
        projectSubmissions,
        certificateRecords,
        notifications,
        customCourses,
        certCatalog,
        youtubeCatalog,
        youtubeChannels,
        youtubeProgress,
        problemCatalog,
        problemProgress,
        codingWorkspaces,
        assessmentResults,
        dailySchedules,
        loadingData,
        metrics,
        refreshUserData,
        enrollCourse,
        saveLessonState,
        saveYouTubeState,
        saveYouTubeResource,
        deleteYouTubeResource,
        saveYouTubeChannel,
        deleteYouTubeChannel,
        saveProblemProgress,
        saveCodingWorkspace,
        saveAssessmentResult,
        saveCodingProblemAdmin,
        deleteCodingProblemAdmin,
        saveDailyScheduleAdmin,
        deleteDailyScheduleAdmin,
        saveMentorSession,
        loadMentorSession,
        recordCodeSubmission,
        submitProject,
        trackCertificate,
        markNotificationRead,
        dismissNotification,
        createCustomCourse,
        refreshCatalog,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
};

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearning must be used inside LearningProvider');
  return ctx;
}
