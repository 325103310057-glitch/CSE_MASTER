import React, { useEffect, useMemo, useState } from 'react';
import {
  Timer,
  Play,
  CheckCircle2,
  Award,
  BarChart3,
  Code2,
  Flag,
  Clock,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { ASSESSMENT_TEMPLATES, type CodingProblem } from '../data/problems';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';

interface AssessmentsViewProps {
  onPracticeProblem: (problemId: string, language?: string) => void;
  onOpenAuth: () => void;
}

type ActiveTemplate = (typeof ASSESSMENT_TEMPLATES)[number];

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = Math.floor(s / 60).toString().padStart(2, '0');
  const ss = (s % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
}

export const AssessmentsView: React.FC<AssessmentsViewProps> = ({
  onPracticeProblem,
  onOpenAuth,
}) => {
  const { user } = useAuth();
  const canWriteData = Boolean(user && user.emailVerified);
  const {
    problemCatalog,
    problemProgress,
    assessmentResults,
    saveAssessmentResult,
  } = useLearning();

  const [activeAssessment, setActiveAssessment] = useState<ActiveTemplate | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [attemptedIds, setAttemptedIds] = useState<Record<string, boolean>>({});
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  // Countdown timer when an assessment is active
  useEffect(() => {
    if (!activeAssessment) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeAssessment]);

  const problemById = useMemo(() => {
    const map = new Map<string, CodingProblem>();
    for (const p of problemCatalog) map.set(p.id, p);
    return map;
  }, [problemCatalog]);

  const analytics = useMemo(() => {
    if (assessmentResults.length === 0) {
      return {
        completed: 0,
        totalSolved: 0,
        avgAccuracy: 0,
        avgTimeSec: 0,
        byTopic: [] as Array<{ topic: string; count: number; avgAcc: number }>,
      };
    }
    const totalSolved = assessmentResults.reduce((acc, r) => acc + (r.solvedCount || 0), 0);
    const avgAccuracy = Math.round(
      assessmentResults.reduce((acc, r) => acc + (r.accuracyPercent || 0), 0) / assessmentResults.length
    );
    const timedRuns = assessmentResults.filter((r) => typeof r.durationSec === 'number' && r.durationSec > 0);
    const avgTimeSec =
      timedRuns.length > 0
        ? Math.round(timedRuns.reduce((acc, r) => acc + (r.durationSec || 0), 0) / timedRuns.length)
        : 0;

    const topicMap = new Map<string, { sum: number; count: number }>();
    for (const r of assessmentResults) {
      const prev = topicMap.get(r.topic) || { sum: 0, count: 0 };
      topicMap.set(r.topic, { sum: prev.sum + (r.accuracyPercent || 0), count: prev.count + 1 });
    }
    const byTopic = Array.from(topicMap.entries()).map(([topic, val]) => ({
      topic,
      count: val.count,
      avgAcc: Math.round(val.sum / val.count),
    }));

    return { completed: assessmentResults.length, totalSolved, avgAccuracy, avgTimeSec, byTopic };
  }, [assessmentResults]);

  const startAssessment = (tpl: ActiveTemplate) => {
    setActiveAssessment(tpl);
    setRemainingSec(tpl.durationSec);
    setStartedAtMs(Date.now());
    setSubmitMessage('');
    const preChecked: Record<string, boolean> = {};
    const preAttempted: Record<string, boolean> = {};
    for (const pid of tpl.problemIds) {
      if (problemProgress[pid]?.status === 'Solved') {
        preChecked[pid] = true;
        preAttempted[pid] = true;
      } else if (problemProgress[pid]?.status === 'Attempted') {
        preAttempted[pid] = true;
      }
    }
    setCheckedIds(preChecked);
    setAttemptedIds(preAttempted);
  };

  const handleFinishAssessment = async () => {
    if (!activeAssessment) return;
    if (!user || !canWriteData) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      const total = activeAssessment.problemIds.length;
      const solvedCount = activeAssessment.problemIds.filter((id) => checkedIds[id]).length;
      const attemptedCount = activeAssessment.problemIds.filter((id) => attemptedIds[id] || checkedIds[id]).length;
      const accuracyPercent = total > 0 ? Math.round((solvedCount / total) * 100) : 0;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));

      await saveAssessmentResult({
        assessmentId: activeAssessment.id,
        title: activeAssessment.title,
        type: activeAssessment.type,
        topic: activeAssessment.topic,
        difficulty: activeAssessment.difficulty,
        attemptedCount,
        solvedCount,
        accuracyPercent,
        durationSec: elapsedSec,
        score: accuracyPercent,
      });

      setSubmitMessage(
        `Saved assessment result: ${solvedCount}/${total} solved (${accuracyPercent}%) in ${formatTimer(elapsedSec)}.`
      );
      setActiveAssessment(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">
          Timed Practice &amp; Benchmarks
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
          Coding Assessments
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
          Test your problem-solving speed and accuracy across topic sprints, difficulty checks, and weekly mixed challenges. Completed runs are persisted to your real progress history.
        </p>
      </div>

      {/* Real Analytics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-violet-400" />
            Completed Runs
          </p>
          <p className="text-2xl font-display font-bold text-white tabular-nums">{analytics.completed}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Problems Solved
          </p>
          <p className="text-2xl font-display font-bold text-white tabular-nums">{analytics.totalSolved}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-cyan-400" />
            Avg Accuracy
          </p>
          <p className="text-2xl font-display font-bold text-white tabular-nums">{analytics.avgAccuracy}%</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Avg Duration
          </p>
          <p className="text-2xl font-display font-bold text-white tabular-nums">
            {analytics.avgTimeSec > 0 ? formatTimer(analytics.avgTimeSec) : '—'}
          </p>
        </div>
      </div>

      {submitMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{submitMessage}</span>
        </div>
      )}

      {/* Active Timed Assessment Workspace */}
      {activeAssessment && (
        <div className="rounded-2xl border border-violet-500/40 bg-[#0D111A] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <p className="text-[11px] font-mono uppercase text-violet-300">Active Session</p>
              <h2 className="text-xl font-display font-bold text-white">{activeAssessment.title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <div
                className={`px-3.5 py-2 rounded-xl border font-mono text-sm font-semibold flex items-center gap-2 tabular-nums ${
                  remainingSec < 120
                    ? 'border-rose-500/40 bg-rose-950/30 text-rose-300'
                    : 'border-cyan-500/35 bg-cyan-950/25 text-cyan-200'
                }`}
              >
                <Timer className="w-4 h-4" />
                {formatTimer(remainingSec)}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinishAssessment}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                {submitting ? 'Saving...' : 'Submit Assessment'}
              </button>
              <button
                type="button"
                onClick={() => setActiveAssessment(null)}
                className="px-3 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>

          {remainingSec === 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 px-3.5 py-2 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Time is up — submit your assessment now to log your score.
            </div>
          )}

          <div className="space-y-2.5">
            {activeAssessment.problemIds.map((pid, idx) => {
              const p = problemById.get(pid);
              const isSolved = Boolean(checkedIds[pid]);
              const isAttempted = Boolean(attemptedIds[pid]);
              if (!p) return null;
              return (
                <div
                  key={pid}
                  className="rounded-xl border border-slate-800 bg-[#07090F] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-slate-500">0{idx + 1}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {p.difficulty} · {p.topic}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAttempted || isSolved}
                        onChange={(e) =>
                          setAttemptedIds((prev) => ({ ...prev, [pid]: e.target.checked }))
                        }
                        className="rounded border-slate-700 bg-slate-900 accent-violet-500"
                      />
                      Attempted
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-emerald-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSolved}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setCheckedIds((prev) => ({ ...prev, [pid]: checked }));
                          if (checked) setAttemptedIds((prev) => ({ ...prev, [pid]: true }));
                        }}
                        className="rounded border-slate-700 bg-slate-900 accent-emerald-500"
                      />
                      Solved
                    </label>
                    <button
                      type="button"
                      onClick={() => onPracticeProblem(pid)}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      Open Lab
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Assessment Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ASSESSMENT_TEMPLATES.map((tpl) => {
          const best = assessmentResults
            .filter((r) => r.assessmentId === tpl.id)
            .sort((a, b) => (b.accuracyPercent || 0) - (a.accuracyPercent || 0))[0];

          return (
            <div
              key={tpl.id}
              className="rounded-2xl border border-slate-800 bg-[#0D111A] p-5 flex flex-col justify-between gap-4 hover:border-violet-500/40 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase">
                  <span className="text-violet-300">{tpl.type}</span>
                  <span className="text-slate-400">{Math.round(tpl.durationSec / 60)} min</span>
                </div>
                <h3 className="text-lg font-display font-bold text-white">{tpl.title}</h3>
                <p className="text-xs text-slate-400">
                  {tpl.topic} · {tpl.difficulty} · {tpl.problemIds.length} problems
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tpl.problemIds.map((pid) => {
                    const p = problemById.get(pid);
                    return p ? (
                      <span
                        key={pid}
                        className="px-2 py-0.5 rounded bg-[#07090F] border border-slate-800 text-[11px] text-slate-300"
                      >
                        {p.title}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                <span className="text-xs text-slate-400">
                  {best ? (
                    <>
                      Best: <strong className="text-emerald-400 tabular-nums">{best.accuracyPercent}%</strong>
                    </>
                  ) : (
                    'Not attempted yet'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => startAssessment(tpl)}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Timer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Assessment History & Topic Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            Recent Assessment History
          </h2>
          {assessmentResults.length === 0 ? (
            <p className="text-xs text-slate-400">
              No completed assessments recorded yet. Start any timed sprint above to track real accuracy and speed.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {assessmentResults.slice(0, 12).map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-slate-100">{r.title}</p>
                    <p className="text-slate-500">
                      {r.topic} · {r.difficulty}
                      {r.createdAtLabel ? ` · ${r.createdAtLabel}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <span className="text-slate-300">
                      {r.solvedCount}/{r.attemptedCount} solved
                    </span>
                    <span className="text-emerald-400 font-semibold">{r.accuracyPercent}%</span>
                    {r.durationSec ? <span className="text-slate-500">{formatTimer(r.durationSec)}</span> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0D111A] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-violet-400" />
            Topic Accuracy
          </h2>
          {analytics.byTopic.length === 0 ? (
            <p className="text-xs text-slate-400">
              Complete an assessment to view topic-wise performance.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.byTopic.map((item) => (
                <div key={item.topic} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{item.topic}</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {item.avgAcc}% ({item.count})
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      style={{ width: `${item.avgAcc}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
