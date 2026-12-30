import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Send,
  Lightbulb,
  Sparkles,
  Bug,
  SearchCode,
  Clock,
  HardDrive,
  Zap,
  MessageSquareCode,
  FileCode2,
  Eye,
  AlertTriangle,
  RotateCcw,
  Loader2,
  Lock,
  BookOpen,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MarkdownBlock } from './MarkdownBlock';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import type { CodingProblem } from '../data/problems';

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: string;
  stage?: number;
  createdAt: string;
}

interface ProviderStatus {
  checked: boolean;
  configured: boolean;
  provider?: string;
  model?: string;
  blockedReason?: string;
}

interface CSEMentorPanelProps {
  sessionKey: string;
  problem?: CodingProblem | null;
  language?: string;
  studentCode?: string;
  compact?: boolean;
  onOpenAuth?: () => void;
}

const TEACHING_STAGES = [
  '1. Understand Problem',
  '2. Clarify Constraints',
  '3. Small Hint',
  '4. Stronger Hint',
  '5. Approach & Trade-offs',
  '6. Implement Yourself',
  '7. Analyze Code',
  '8. Debug Issues',
  '9. Pseudocode',
  '10. Reveal Solution',
];

const QUICK_ACTIONS = [
  { id: 'explain_problem', label: 'Explain Problem', stage: 1, prompt: 'Explain this problem clearly with input/output expectations, core concepts, and edge cases without giving the solution code.', icon: BookOpen },
  { id: 'small_hint', label: 'Give Hint', stage: 3, prompt: 'Give me one small directional hint to start thinking about this problem.', icon: Lightbulb },
  { id: 'another_hint', label: 'Another Hint', stage: 4, prompt: 'Give me a stronger algorithmic hint or invariant without writing full solution code.', icon: Sparkles },
  { id: 'explain_approach', label: 'Explain Approach', stage: 5, prompt: 'Walk through the brute-force approach and optimal approach conceptually with trade-offs (no full solution code).', icon: MessageSquareCode },
  { id: 'analyze_code', label: 'Analyse My Code', stage: 7, prompt: 'Analyse my current code for correctness, edge cases, style, and mistakes without pasting a full replacement solution.', icon: SearchCode },
  { id: 'debug_code', label: 'Debug My Code', stage: 8, prompt: 'Find the bug or logical flaw in my current code and explain how to fix it conceptually.', icon: Bug },
  { id: 'optimize_approach', label: 'Optimise My Code', stage: 8, prompt: 'Suggest concrete improvements to optimise my approach for better time or space complexity without showing complete final code.', icon: Zap },
  { id: 'time_complexity', label: 'Explain Complexity', stage: 7, prompt: 'Explain both Time Complexity and auxiliary Space Complexity (Big-O) of my current approach/code.', icon: Clock },
  { id: 'mock_interview', label: 'Mock Interview', stage: 2, prompt: 'Start a realistic technical mock interview for this topic/problem. Ask one focused opening question at a time.', icon: MessageSquareCode },
  { id: 'custom_question', label: 'Practice Question', stage: 2, prompt: 'Generate one original coding interview practice question suited to my weak areas or active topic (no solution code).', icon: HardDrive },
  { id: 'pseudocode', label: 'Reveal Pseudocode', stage: 9, prompt: 'Show clean, language-agnostic pseudocode for the optimal approach (not copy-pasteable target language code).', icon: FileCode2 },
] as const;

export const CSEMentorPanel: React.FC<CSEMentorPanelProps> = ({
  sessionKey,
  problem,
  language = 'javascript',
  studentCode = '',
  compact = false,
  onOpenAuth,
}) => {
  const { user } = useAuth();
  const canWriteData = Boolean(user && user.emailVerified);
  const { metrics, loadMentorSession, saveMentorSession } = useLearning();

  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [input, setInput] = useState('');
  const [stage, setStage] = useState(1);
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionsExpanded, setActionsExpanded] = useState(!compact);
  const [provider, setProvider] = useState<ProviderStatus>({
    checked: false,
    configured: false,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  // Check real backend AI provider status from /api/health
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const info = data?.integrations ?? data ?? {};
        setProvider({
          checked: true,
          configured: info?.aiMentor === 'configured' || info?.aiMentor === true,
          provider: info?.aiProvider || 'google-gemini',
          model: info?.aiModel || 'gemini-helium',
          blockedReason: info?.aiBlockedReason || undefined,
        });
      })
      .catch(() => {
        if (!active) return;
        setProvider({ checked: true, configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  // Load saved mentor session for this problem/topic
  useEffect(() => {
    let active = true;
    setMessages([]);
    setStage(1);
    setSolutionRevealed(false);
    setConfirmReveal(false);
    setErrorMsg('');

    if (!user || !sessionKey) return;
    loadMentorSession(sessionKey)
      .then((rec) => {
        if (!active || !rec) return;
        try {
          const parsed = JSON.parse(rec.messagesJson);
          if (Array.isArray(parsed)) {
            setMessages(parsed.slice(-40));
          }
          setStage(Math.max(1, Math.min(10, rec.stage || 1)));
          setSolutionRevealed(Boolean(rec.solutionRevealed));
        } catch {
          // ignore malformed session json
        }
      })
      .catch(() => {
        // ignore offline read errors
      });
    return () => {
      active = false;
    };
  }, [sessionKey, user, loadMentorSession]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const persistSession = useCallback(
    async (nextMsgs: MentorMessage[], nextStage: number, nextRevealed: boolean) => {
      if (!user || !canWriteData) return;
      try {
        await saveMentorSession({
          sessionKey,
          problemId: problem?.id,
          problemTitle: problem?.title,
          stage: nextStage,
          solutionRevealed: nextRevealed,
          messagesJson: JSON.stringify(nextMsgs.slice(-30)),
        });
      } catch {
        // non-blocking persistence error
      }
    },
    [user, canWriteData, saveMentorSession, sessionKey, problem?.id, problem?.title]
  );

  const sendPrompt = useCallback(
    async (promptText: string, actionId: string, nextStageCandidate?: number) => {
      const trimmed = promptText.trim();
      if (!trimmed || sending) return;

      const updatedStage = nextStageCandidate ? Math.max(stage, nextStageCandidate) : stage;
      const updatedRevealed = actionId === 'reveal_solution' ? true : solutionRevealed;

      const userMsg: MentorMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        action: actionId,
        stage: updatedStage,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const optimistic = [...messages, userMsg];
      setMessages(optimistic);
      setInput('');
      setErrorMsg('');
      setConfirmReveal(false);
      setSending(true);
      setStage(updatedStage);
      if (updatedRevealed) setSolutionRevealed(true);

      try {
        const progressSummary = [
          `Solved problems: ${metrics.solvedProblemsCount}`,
          `Completed lessons: ${metrics.completedLessonsCount}`,
          `Assessments completed: ${metrics.assessmentsCompletedCount}`,
          metrics.weakTopics.length ? `Topics needing revision: ${metrics.weakTopics.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | ');

        const res = await fetch('/api/mentor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            action: actionId,
            stage: updatedStage,
            history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
            context: {
              language,
              problemTitle: problem?.title,
              problemDescription: problem?.description,
              problemDifficulty: problem?.difficulty,
              problemTopic: problem?.topic,
              constraints: problem?.constraints?.join('\n'),
              studentCode: studentCode?.trim() ? studentCode : undefined,
              progressSummary,
            },
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 503 && data?.configured === false) {
            setProvider({
              checked: true,
              configured: false,
              provider: data?.provider || 'google-gemini',
              model: data?.model || 'gemini-helium',
              blockedReason: data?.error,
            });
          }
          setErrorMsg(data?.error || `Mentor service returned HTTP ${res.status}.`);
          return;
        }

        const assistantMsg: MentorMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data?.reply || 'No response text was returned by the configured provider.',
          action: actionId,
          stage: updatedStage,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const finalMessages = [...optimistic, assistantMsg];
        setMessages(finalMessages);
        await persistSession(finalMessages, updatedStage, updatedRevealed);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI Mentor backend.');
      } finally {
        setSending(false);
      }
    },
    [
      sending,
      stage,
      solutionRevealed,
      messages,
      metrics,
      language,
      problem,
      studentCode,
      persistSession,
    ]
  );

  const handleClear = () => {
    setMessages([]);
    setStage(1);
    setSolutionRevealed(false);
    setConfirmReveal(false);
    setErrorMsg('');
    if (user && canWriteData) {
      persistSession([], 1, false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0A0E17] border border-slate-800/80 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-[#0D111A] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquareCode className="w-4 h-4 text-violet-400 shrink-0" />
            <h3 className="text-sm font-semibold text-white truncate">CSE AI Mentor</h3>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/70">
              Stage {stage}/10
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {TEACHING_STAGES[stage - 1]}
            {problem ? ` · ${problem.title}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Reset Mentor Session"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setActionsExpanded((v) => !v)}
            className="text-xs px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 flex items-center gap-1 transition-colors"
          >
            Actions
            {actionsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Teaching Progress Bar */}
      <div className="h-1 bg-slate-900 shrink-0 flex">
        {TEACHING_STAGES.map((_, idx) => (
          <div
            key={idx}
            className={`flex-1 transition-colors ${
              idx + 1 <= stage
                ? idx + 1 === 10
                  ? 'bg-amber-500'
                  : 'bg-violet-500'
                : 'bg-slate-800/60'
            }`}
          />
        ))}
      </div>

      {/* Honest Provider Configuration Notice */}
      {provider.checked && !provider.configured && (
        <div className="px-4 py-3 bg-amber-950/30 border-b border-amber-500/25 flex items-start gap-2.5 shrink-0">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200/90 leading-relaxed">
            <p className="font-medium text-amber-200">Google Gemini AI needs setup</p>
            <p className="text-amber-200/75 mt-0.5">
              {provider.blockedReason ||
                'Your API key can be configured in the Settings > Secrets panel as GEMINI_API_KEY. No API key is needed from students, and no simulated responses are generated.'}
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons Grid */}
      {actionsExpanded && (
        <div className="px-3 py-2.5 border-b border-slate-800/80 bg-[#0B101B] shrink-0 space-y-2">
          <div className={`grid gap-1.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
            {QUICK_ACTIONS.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={sending}
                  onClick={() => sendPrompt(act.prompt, act.id, act.stage)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/70 hover:bg-slate-800 hover:border-violet-500/40 text-left text-[11px] font-medium text-slate-200 transition-colors disabled:opacity-50"
                >
                  <Icon className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span className="truncate">{act.label}</span>
                </button>
              );
            })}

            {/* Explicit Reveal Solution (guarded by inline confirmation) */}
            <button
              type="button"
              disabled={sending}
              onClick={() => setConfirmReveal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-950/20 hover:bg-amber-950/40 text-left text-[11px] font-medium text-amber-300 transition-colors disabled:opacity-50"
            >
              {solutionRevealed ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{solutionRevealed ? 'Solution Unlocked' : 'Reveal Solution'}</span>
            </button>
          </div>

          {confirmReveal && (
            <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-950/35 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 text-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Reveal complete {language} solution code?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReveal(false)}
                  className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 hover:text-white"
                >
                  Keep Trying
                </button>
                <button
                  type="button"
                  onClick={() =>
                    sendPrompt(
                      `I explicitly choose Reveal Solution. Please provide a clean, well-explained ${language} solution with complexity analysis and edge cases.`,
                      'reveal_solution',
                      10
                    )
                  }
                  className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-medium"
                >
                  Confirm Reveal
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Conversation Feed */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[220px]">
        {messages.length === 0 && (
          <div className="rounded-xl border border-slate-800/80 bg-[#0D111A] p-4 space-y-2.5 text-xs text-slate-300">
            <p className="font-semibold text-white text-sm">Hint-first engineering mentorship</p>
            <p className="text-slate-400 leading-relaxed">
              Work through problems using structured stages: clarify constraints, request a small hint, reason about trade-offs, write your own code, analyze complexity, and debug before unlocking the full solution.
            </p>
            {problem && problem.hints.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <p className="text-[11px] font-mono uppercase tracking-wider text-violet-300">
                  Built-in Offline Hints ({problem.hints.length})
                </p>
                <p className="text-slate-300 leading-relaxed">{problem.hints[0]}</p>
              </div>
            )}
            {!user && onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                Sign in to save mentor sessions across devices
              </button>
            )}
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs ${
                msg.role === 'user'
                  ? 'bg-violet-600/25 border border-violet-500/35 text-slate-100'
                  : 'bg-[#0E1320] border border-slate-800 text-slate-200'
              }`}
            >
              {msg.role === 'assistant' ? (
                <MarkdownBlock content={msg.content} />
              ) : (
                <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 px-1">
              {msg.role === 'user' ? 'You' : 'CSE AI Mentor'} · {msg.createdAt}
              {msg.action && msg.action !== 'free_chat' ? ` · ${msg.action.replace(/_/g, ' ')}` : ''}
            </span>
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
            <span>Thinking through your request...</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-3.5 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input, 'free_chat');
        }}
        className="p-3 border-t border-slate-800/80 bg-[#0D111A] shrink-0 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            provider.configured
              ? 'Ask about approach, edge cases, complexity, or code bugs...'
              : 'AI Mentor awaits administrator configuration on the server...'
          }
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className={compact ? 'sr-only' : ''}>Send</span>
        </button>
      </form>
    </div>
  );
};
