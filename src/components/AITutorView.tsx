import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Code2,
  AlertCircle,
  Target,
} from 'lucide-react';
import { CSEMentorPanel } from './CSEMentorPanel';
import { CODING_LANGUAGES, DSA_TOPICS } from '../data/problems';
import { useLearning } from '../contexts/LearningContext';

interface AITutorViewProps {
  onOpenAuth: () => void;
  onPracticeProblem?: (problemId: string, language?: string) => void;
}

export const AITutorView: React.FC<AITutorViewProps> = ({ onOpenAuth }) => {
  const { problemCatalog, metrics } = useLearning();

  const [selectedTopic, setSelectedTopic] = useState<string>('Arrays');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('JavaScript');
  const [selectedProblemId, setSelectedProblemId] = useState<string>('');

  const publishedProblems = useMemo(
    () => problemCatalog.filter((p) => p.published !== false && !p.archived),
    [problemCatalog]
  );

  const activeProblem = useMemo(
    () => publishedProblems.find((p) => p.id === selectedProblemId) || null,
    [publishedProblems, selectedProblemId]
  );

  const sessionKey = activeProblem
    ? `mentor_problem_${activeProblem.id}`
    : `mentor_topic_${selectedTopic.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-violet-300">
            Teaching-First Engineering Coach
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
            CSE AI Mentor
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            A 10-stage hint-first mentor powered by Google Gemini AI. It guides intuition, debugging, complexity derivation, and mock interviews before ever revealing full solution code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#0D111A] tabular-nums">
            Solved: <strong className="text-slate-100">{metrics.solvedProblemsCount}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#0D111A] tabular-nums">
            Assessments: <strong className="text-slate-100">{metrics.assessmentsCompletedCount}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Context Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-4">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-cyan-400" />
              Mentor Context
            </h2>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-slate-400">
                Focus Problem (Optional)
              </label>
              <select
                value={selectedProblemId}
                onChange={(e) => setSelectedProblemId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
              >
                <option value="">General Topic / Mock Interview</option>
                {publishedProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title} ({p.difficulty})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-slate-400">
                Topic Focus
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
              >
                {DSA_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="DBMS & SQL">DBMS &amp; SQL</option>
                <option value="Operating Systems">Operating Systems</option>
                <option value="Computer Networks">Computer Networks</option>
                <option value="System Design">System Design</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-slate-400">
                Preferred Language
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
              >
                {CODING_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.label}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {metrics.weakTopics.length > 0 && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-950/15 p-4 space-y-2">
              <p className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Topics Marked for Revision
              </p>
              <div className="flex flex-wrap gap-1.5">
                {metrics.weakTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setSelectedProblemId('');
                      setSelectedTopic(topic);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-amber-500/30 bg-[#07090F] text-[11px] text-amber-200 hover:border-amber-400"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-4 space-y-2.5 text-xs text-slate-400">
            <p className="font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              10-Stage Teaching Protocol
            </p>
            <ul className="space-y-1.5 leading-relaxed">
              <li className="flex items-start gap-2">
                <BookOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>Stages 1–5 build problem intuition, constraints, and algorithmic trade-offs.</span>
              </li>
              <li className="flex items-start gap-2">
                <Code2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Stages 6–9 review your code, pinpoint bugs, analyze Big-O, and sketch pseudocode.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>Stage 10 unlocks full code strictly on your explicit Reveal Solution confirmation.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Main Mentor Workspace */}
        <div className="lg:col-span-8 h-[72vh] min-h-[540px]">
          <CSEMentorPanel
            sessionKey={sessionKey}
            problem={activeProblem}
            language={selectedLanguage}
            onOpenAuth={onOpenAuth}
          />
        </div>
      </div>
    </div>
  );
};
