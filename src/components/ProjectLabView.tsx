import React, { useState } from 'react';
import { CheckCircle2, ArrowLeft, ExternalLink } from 'lucide-react';
import { PROJECTS, type ProjectBlueprint } from '../data/projects';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';

interface ProjectLabViewProps {
  onOpenAuth: () => void;
}

export const ProjectLabView: React.FC<ProjectLabViewProps> = ({ onOpenAuth }) => {
  const { user } = useAuth();
  const { projectSubmissions, submitProject } = useLearning();
  const [levelFilter, setLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [selected, setSelected] = useState<ProjectBlueprint | null>(null);
  const [repoUrl, setRepoUrl] = useState('');
  const [deploymentUrl, setDeploymentUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = levelFilter === 'All' ? PROJECTS : PROJECTS.filter((p) => p.level === levelFilter);

  const openProject = (proj: ProjectBlueprint) => {
    setSelected(proj);
    const existing = projectSubmissions.find((s) => s.projectId === proj.id);
    setRepoUrl(existing?.repoUrl || '');
    setDeploymentUrl(existing?.deploymentUrl || '');
    setNotes(existing?.notes || '');
    setFeedbackMsg(null);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await submitProject({
        projectId: selected.id,
        projectTitle: selected.title,
        level: selected.level,
        repoUrl,
        deploymentUrl,
        notes,
      });
      setFeedbackMsg('Project submitted for rubric evaluation. Status updated to Submitted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (selected) {
    const existing = projectSubmissions.find((s) => s.projectId === selected.id);
    return (
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Project Lab
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="border-b border-slate-800 pb-6">
              <p className="text-xs text-cyan-400">
                {selected.level} · {selected.domain} · {selected.estimatedHours}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-white">{selected.title}</h1>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{selected.problemStatement}</p>
              <p className="mt-2 text-xs text-slate-400">Real-world use case: {selected.realWorldUseCase}</p>
            </div>

            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-4">Architecture Flow</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {selected.architectureSteps.map((step, i) => (
                  <div key={i} className="rounded-xl border border-slate-800 bg-[#07090F] p-4">
                    <p className="text-xs font-mono text-violet-400 tabular-nums">0{i + 1}</p>
                    <p className="mt-1 text-xs font-medium text-white">{step}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-white mb-1.5">Technology Stack</p>
                  <p className="text-slate-400">{selected.techStack.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-semibold text-white mb-1.5">Database Design</p>
                  <ul className="space-y-1 text-slate-400 font-mono text-[11px]">
                    {selected.databaseDesign.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="font-display text-base font-semibold text-white mb-3">Development Milestones</h2>
                <ul className="space-y-2 text-xs text-slate-300">
                  {selected.milestones.map((m, i) => (
                    <li key={i}>· {m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white mb-3">Testing & Security Requirements</h2>
                <ul className="space-y-2 text-xs text-slate-300">
                  {[...selected.testingChecklist, ...selected.securityChecklist].map((item, i) => (
                    <li key={i}>· {item}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-4">Evaluation Rubric</h2>
              <div className="divide-y divide-slate-800/70">
                {selected.rubric.map((r, i) => (
                  <div key={i} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-white">{r.criterion}</p>
                      <p className="text-slate-400 mt-0.5">{r.expectation}</p>
                    </div>
                    <span className="font-mono text-cyan-300 tabular-nums shrink-0">{r.weight}%</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Submission Form */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-semibold text-white">Submit Repository</h2>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
              Projects are reviewed against the rubric — never auto-marked complete without a repository link.
            </p>

            {existing && (
              <div className="mt-4 rounded-xl border border-slate-700 bg-[#07090F] p-3.5 text-xs space-y-1">
                <p className="text-slate-400">
                  Current status: <strong className={existing.status === 'Approved' ? 'text-emerald-400' : 'text-cyan-300'}>{existing.status}</strong>
                </p>
                {typeof existing.rubricScore === 'number' && (
                  <p className="text-white font-mono tabular-nums">Rubric Score: {existing.rubricScore}/100</p>
                )}
                {existing.feedback && <p className="text-slate-300 pt-1">{existing.feedback}</p>}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">GitHub Repository URL *</label>
                <input
                  type="url"
                  required
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Live Deployment URL (Optional)</label>
                <input
                  type="url"
                  value={deploymentUrl}
                  onChange={(e) => setDeploymentUrl(e.target.value)}
                  placeholder="https://my-app.example.com"
                  className="w-full rounded-lg border border-slate-700 bg-[#07090F] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Architecture & Testing Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={2000}
                  placeholder="Summarize key design decisions, trade-offs, and test results..."
                  className="w-full rounded-lg border border-slate-700 bg-[#07090F] p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-300">{errorMsg}</p>}
              {feedbackMsg && <p className="text-xs text-emerald-300">{feedbackMsg}</p>}

              <button
                type="submit"
                disabled={submitting || existing?.status === 'Approved'}
                className="w-full py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {existing?.status === 'Approved'
                  ? 'Already Approved'
                  : submitting
                    ? 'Submitting...'
                    : existing
                      ? 'Update Submission'
                      : 'Submit for Review'}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-800/70 text-[11px] text-slate-500 space-y-1">
              <p><strong className="text-slate-400">Deploy:</strong> {selected.deploymentGuide}</p>
              <p><strong className="text-slate-400">GitHub:</strong> {selected.githubGuidance}</p>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-2">Portfolio Engineering</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-white">Project Lab</h1>
          <p className="mt-2 text-sm text-slate-400 max-w-xl">
            Production-style blueprints with real schemas, security checks, deployment guides, and transparent grading rubrics.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D111A] border border-slate-800 self-start">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                levelFilter === lvl ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((proj) => {
          const sub = projectSubmissions.find((s) => s.projectId === proj.id);
          return (
            <button
              key={proj.id}
              onClick={() => openProject(proj)}
              className="group text-left rounded-2xl border border-slate-800/80 bg-[#0D111A] hover:border-violet-500/40 p-6 flex flex-col transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
                <span>{proj.level} · {proj.estimatedHours}</span>
                {sub && (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {sub.status}
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg font-semibold text-white group-hover:text-violet-200 transition-colors">
                {proj.title}
              </h2>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed flex-1">
                {proj.problemStatement}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-500">
                <span className="truncate">{proj.techStack.slice(0, 3).join(' · ')}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2 text-slate-400 group-hover:text-cyan-300" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
