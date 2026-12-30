import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import {
  Play,
  Save,
  RotateCcw,
  Download,
  Trash2,
  Sun,
  Moon,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Database,
  Eye,
  Lock,
  ExternalLink,
  Loader2,
  Terminal,
  BookOpen,
  Code2,
  ListChecks,
  Wand2,
  Bookmark,
  Search,
  History,
} from 'lucide-react';
import {
  CODING_LANGUAGES,
  type CodingProblem,
  type LanguageConfig,
} from '../data/problems';
import {
  IMPORTANCE_BY_ID,
  getProblemImportance,
} from '../data/dsaMetadata';
import {
  runJavaScriptInWorker,
  runRemoteLanguage,
  type ExecutionResult,
} from '../lib/codeRunner';
import {
  executeSqlQuery,
  resetSqlSandbox,
  SQL_SAMPLE_SCHEMA_SUMMARY,
  type SqlExecutionOutput,
} from '../lib/sqlRunner';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';
import { CSEMentorPanel } from './CSEMentorPanel';

interface CodingLabViewProps {
  onOpenAuth: () => void;
  initialProblemId?: string;
  initialLanguage?: string;
  onOpenDSA?: () => void;
}

const LOCAL_WORKSPACE_PREFIX = 'cse_master_ws_';

function loadLocalWorkspace(lang: string): { code: string; stdin: string } | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORKSPACE_PREFIX}${lang}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.code === 'string') {
      return { code: parsed.code, stdin: typeof parsed.stdin === 'string' ? parsed.stdin : '' };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveLocalWorkspace(lang: string, code: string, stdin: string) {
  try {
    localStorage.setItem(`${LOCAL_WORKSPACE_PREFIX}${lang}`, JSON.stringify({ code, stdin }));
  } catch {
    // ignore quota errors
  }
}

export const CodingLabView: React.FC<CodingLabViewProps> = ({
  onOpenAuth,
  initialProblemId,
  initialLanguage,
  onOpenDSA,
}) => {
  const { user } = useAuth();
  const canWriteData = Boolean(user && user.emailVerified);
  const {
    problemCatalog,
    problemProgress,
    codingWorkspaces,
    codeSubmissions,
    saveCodingWorkspace,
    saveProblemProgress,
    recordCodeSubmission,
  } = useLearning();

  const publishedProblems = useMemo(
    () => problemCatalog.filter((p) => p.published !== false && !p.archived),
    [problemCatalog]
  );

  const [mode, setMode] = useState<'problem' | 'workspace'>(initialProblemId ? 'problem' : 'problem');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    initialProblemId || publishedProblems[0]?.id || 'two-sum'
  );
  const [activeLangId, setActiveLangId] = useState<string>(initialLanguage || 'javascript');

  // Independent workspace buffers per language
  const [workspaceCodeByLang, setWorkspaceCodeByLang] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const cfg of CODING_LANGUAGES) {
      const local = loadLocalWorkspace(cfg.id);
      init[cfg.id] = local?.code ?? cfg.defaultCode;
    }
    return init;
  });

  const [workspaceStdinByLang, setWorkspaceStdinByLang] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const cfg of CODING_LANGUAGES) {
      const local = loadLocalWorkspace(cfg.id);
      init[cfg.id] = local?.stdin ?? cfg.sampleStdin;
    }
    return init;
  });

  // Problem-specific code overrides keyed by `${problemId}::${lang}`
  const [problemCodeMap, setProblemCodeMap] = useState<Record<string, string>>({});
  const [customArgsText, setCustomArgsText] = useState('');

  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'light'>('vs-dark');
  const [fontSize, setFontSize] = useState<number>(13);

  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showMentorPanel, setShowMentorPanel] = useState(true);
  const [leftTab, setLeftTab] = useState<'description' | 'hints' | 'editorial' | 'history'>('description');
  const [bottomTab, setBottomTab] = useState<'output' | 'tests' | 'input' | 'preview' | 'history'>('output');
  const [mobileTab, setMobileTab] = useState<'problem' | 'code' | 'output' | 'mentor'>('code');

  const [unlockedHintsCount, setUnlockedHintsCount] = useState(0);
  const [editorialRevealed, setEditorialRevealed] = useState(false);

  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  // Execution outputs stored per language so switching tabs preserves results
  const [execResultsByLang, setExecResultsByLang] = useState<Record<string, ExecutionResult | null>>({});
  const [execHistoryByLang, setExecHistoryByLang] = useState<
    Record<
      string,
      Array<{
        id: string;
        timestamp: string;
        engine: string;
        status: string;
        timeMs: number | null;
        summary: string;
      }>
    >
  >(() => {
    try {
      const raw = localStorage.getItem('cse_master_exec_history');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [sqlResults, setSqlResults] = useState<SqlExecutionOutput | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);

  const pushExecHistory = useCallback(
    (
      langId: string,
      entry: { engine: string; status: string; timeMs: number | null; summary: string }
    ) => {
      setExecHistoryByLang((prev) => {
        const current = prev[langId] || [];
        const nextEntry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          ...entry,
        };
        const updated = { ...prev, [langId]: [nextEntry, ...current].slice(0, 20) };
        try {
          localStorage.setItem('cse_master_exec_history', JSON.stringify(updated));
        } catch {
          // ignore quota errors
        }
        return updated;
      });
    },
    []
  );

  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const activeProblem: CodingProblem | null = useMemo(() => {
    if (mode !== 'problem') return null;
    return publishedProblems.find((p) => p.id === selectedProblemId) || publishedProblems[0] || null;
  }, [mode, publishedProblems, selectedProblemId]);

  const activeLang: LanguageConfig = useMemo(
    () => CODING_LANGUAGES.find((l) => l.id === activeLangId) || CODING_LANGUAGES[4],
    [activeLangId]
  );

  // Sync external navigation props
  useEffect(() => {
    if (initialProblemId) {
      setMode('problem');
      setSelectedProblemId(initialProblemId);
      setUnlockedHintsCount(0);
      setEditorialRevealed(false);
    }
  }, [initialProblemId]);

  useEffect(() => {
    if (initialLanguage && CODING_LANGUAGES.some((l) => l.id === initialLanguage)) {
      setActiveLangId(initialLanguage);
    }
  }, [initialLanguage]);

  // Hydrate saved cloud workspaces once loaded
  useEffect(() => {
    if (!codingWorkspaces || Object.keys(codingWorkspaces).length === 0) return;
    setWorkspaceCodeByLang((prev) => {
      const next = { ...prev };
      for (const [lang, rec] of Object.entries(codingWorkspaces)) {
        if (rec?.sourceCode && (!prev[lang] || prev[lang] === CODING_LANGUAGES.find((l) => l.id === lang)?.defaultCode)) {
          next[lang] = rec.sourceCode;
        }
      }
      return next;
    });
    setWorkspaceStdinByLang((prev) => {
      const next = { ...prev };
      for (const [lang, rec] of Object.entries(codingWorkspaces)) {
        if (typeof rec?.stdin === 'string') {
          next[lang] = rec.stdin;
        }
      }
      return next;
    });
  }, [codingWorkspaces]);

  // Determine current code buffer (problem starter vs independent language workspace)
  const problemCodeKey = activeProblem ? `${activeProblem.id}::${activeLangId}` : '';

  const getStarterForProblem = useCallback(
    (problem: CodingProblem, langId: string): string => {
      return problem.starterCode[langId] || CODING_LANGUAGES.find((l) => l.id === langId)?.defaultCode || '';
    },
    []
  );

  const currentCode = useMemo(() => {
    if (mode === 'problem' && activeProblem) {
      if (problemCodeMap[problemCodeKey] !== undefined) return problemCodeMap[problemCodeKey];
      return getStarterForProblem(activeProblem, activeLangId);
    }
    return workspaceCodeByLang[activeLangId] ?? activeLang.defaultCode;
  }, [mode, activeProblem, problemCodeKey, problemCodeMap, getStarterForProblem, activeLangId, workspaceCodeByLang, activeLang]);

  const currentStdin = workspaceStdinByLang[activeLangId] ?? '';

  const setCurrentCode = (nextCode: string) => {
    if (mode === 'problem' && activeProblem) {
      setProblemCodeMap((prev) => ({ ...prev, [problemCodeKey]: nextCode }));
    } else {
      setWorkspaceCodeByLang((prev) => ({ ...prev, [activeLangId]: nextCode }));
      saveLocalWorkspace(activeLangId, nextCode, currentStdin);
    }
  };

  const setCurrentStdin = (nextStdin: string) => {
    setWorkspaceStdinByLang((prev) => ({ ...prev, [activeLangId]: nextStdin }));
    saveLocalWorkspace(activeLangId, workspaceCodeByLang[activeLangId] ?? activeLang.defaultCode, nextStdin);
  };

  // Switch bottom tab sensibly for SQL / HTML / CSS
  useEffect(() => {
    if (activeLangId === 'html' || activeLangId === 'css') {
      setBottomTab('preview');
    } else if (bottomTab === 'preview') {
      setBottomTab('output');
    }
  }, [activeLangId, bottomTab]);

  // Combined live HTML + CSS sandbox srcDoc
  const combinedHtmlPreview = useMemo(() => {
    const htmlCode = workspaceCodeByLang.html || CODING_LANGUAGES.find((l) => l.id === 'html')?.defaultCode || '';
    const cssCode = workspaceCodeByLang.css || CODING_LANGUAGES.find((l) => l.id === 'css')?.defaultCode || '';
    const styleTag = `<style>\n${cssCode}\n</style>`;
    if (htmlCode.includes('</head>')) {
      return htmlCode.replace('</head>', `${styleTag}\n</head>`);
    }
    return `<!doctype html><html><head><meta charset="UTF-8">${styleTag}</head><body>${htmlCode}</body></html>`;
  }, [workspaceCodeByLang.html, workspaceCodeByLang.css, previewNonce]);

  const handleRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setSaveNotice('');

    try {
      // 1. HTML / CSS Live Preview
      if (activeLangId === 'html' || activeLangId === 'css') {
        setPreviewNonce((n) => n + 1);
        setBottomTab('preview');
        setMobileTab('output');
        pushExecHistory(activeLangId, {
          engine: 'Live Preview Sandbox',
          status: 'Rendered',
          timeMs: null,
          summary: 'Combined HTML/CSS preview updated inside sandboxed iframe.',
        });
        return;
      }

      // 2. SQL WASM SQLite Sandbox
      if (activeLangId === 'sql') {
        const res = await executeSqlQuery(currentCode);
        setSqlResults(res);
        setBottomTab('output');
        setMobileTab('output');
        pushExecHistory('sql', {
          engine: 'WASM SQLite Sandbox',
          status: res.ok ? 'Executed' : 'Error',
          timeMs: res.executionTimeMs,
          summary: (res.ok ? res.message : res.error || 'SQL error').slice(0, 140),
        });
        return;
      }

      // 3. JavaScript Browser Web Worker
      if (activeLangId === 'javascript') {
        let customArgs: unknown[] | null = null;
        if (customArgsText.trim()) {
          try {
            const parsed = JSON.parse(customArgsText);
            customArgs = Array.isArray(parsed) ? parsed : [parsed];
          } catch {
            setExecResultsByLang((prev) => ({
              ...prev,
              javascript: {
                engine: 'browser_worker',
                status: 'Error',
                stdout: '',
                stderr: 'Custom input must be valid JSON array of arguments (e.g., [[2,7,11,15], 9]).',
                executionTimeMs: 0,
                testResults: [],
                passedCount: 0,
                totalCount: 0,
              },
            }));
            setBottomTab('output');
            setMobileTab('output');
            return;
          }
        }

        const fnName = mode === 'problem' && activeProblem ? activeProblem.functionName : 'solve';
        const cases = mode === 'problem' && activeProblem ? activeProblem.testCases : [];
        const res = await runJavaScriptInWorker(currentCode, fnName, cases, customArgs);
        setExecResultsByLang((prev) => ({ ...prev, javascript: res }));
        setBottomTab(cases.length > 0 ? 'tests' : 'output');
        setMobileTab('output');
        pushExecHistory('javascript', {
          engine: 'Browser Web Worker',
          status: res.status,
          timeMs: res.executionTimeMs,
          summary:
            res.totalCount > 0
              ? `${res.passedCount}/${res.totalCount} tests passed`
              : (res.stdout || res.stderr || 'Completed with no output').slice(0, 140),
        });

        if (user && canWriteData && mode === 'problem' && activeProblem) {
          await recordCodeSubmission({
            problemId: activeProblem.id,
            problemTitle: activeProblem.title,
            language: 'javascript',
            sourceCode: currentCode,
            status: res.status === 'Passed' ? 'Passed' : res.status === 'Partial' ? 'Partial' : 'Failed',
            passedCount: res.passedCount,
            totalCount: res.totalCount,
            executionTimeMs: res.executionTimeMs ?? undefined,
          });
          await saveProblemProgress({
            problem: activeProblem,
            status: res.status === 'Passed' ? 'Solved' : 'Attempted',
            lastLanguage: 'javascript',
            incrementAttempt: true,
          });
        }
        return;
      }

      // 4. Remote compiled/backend languages via Judge0 proxy
      const remoteRes = await runRemoteLanguage(activeLangId, currentCode, currentStdin);
      setExecResultsByLang((prev) => ({ ...prev, [activeLangId]: remoteRes }));
      setBottomTab('output');
      setMobileTab('output');
      pushExecHistory(activeLangId, {
        engine: remoteRes.engine === 'judge0' ? 'Judge0 CE Sandbox' : 'Remote Sandbox',
        status: remoteRes.status,
        timeMs: remoteRes.executionTimeMs,
        summary: (remoteRes.stdout || remoteRes.stderr || 'Completed').slice(0, 140),
      });

      if (user && canWriteData && mode === 'problem' && activeProblem && remoteRes.status === 'Compiled') {
        await recordCodeSubmission({
          problemId: activeProblem.id,
          problemTitle: activeProblem.title,
          language: activeLangId,
          sourceCode: currentCode,
          status: 'Compiled',
          passedCount: 0,
          totalCount: 0,
          executionTimeMs: remoteRes.executionTimeMs ?? undefined,
        });
        await saveProblemProgress({
          problem: activeProblem,
          status: 'Attempted',
          lastLanguage: activeLangId,
          incrementAttempt: true,
        });
      }
    } finally {
      setRunning(false);
    }
  }, [
    running,
    activeLangId,
    currentCode,
    currentStdin,
    customArgsText,
    mode,
    activeProblem,
    user,
    canWriteData,
    recordCodeSubmission,
    saveProblemProgress,
    pushExecHistory,
  ]);

  const handleSaveWorkspace = async () => {
    saveLocalWorkspace(activeLangId, currentCode, currentStdin);
    if (!user || !canWriteData) {
      setSaveNotice('Saved locally in browser. Sign in to sync to cloud.');
      return;
    }
    setSaving(true);
    setSaveNotice('');
    try {
      await saveCodingWorkspace({
        language: activeLangId,
        sourceCode: currentCode,
        stdin: currentStdin,
        theme: editorTheme,
        fontSize,
      });
      setSaveNotice(`${activeLang.label} workspace synced to cloud.`);
    } catch {
      setSaveNotice('Saved locally; cloud sync failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleFormat = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleReset = () => {
    if (mode === 'problem' && activeProblem) {
      setCurrentCode(getStarterForProblem(activeProblem, activeLangId));
    } else {
      setCurrentCode(activeLang.defaultCode);
    }
  };

  const handleDownload = () => {
    const baseName = mode === 'problem' && activeProblem ? activeProblem.id : `workspace_${activeLangId}`;
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.${activeLang.extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearOutput = () => {
    if (activeLangId === 'sql') {
      setSqlResults(null);
    } else {
      setExecResultsByLang((prev) => ({ ...prev, [activeLangId]: null }));
    }
  };

  const handleResetSql = async () => {
    setRunning(true);
    try {
      const res = await resetSqlSandbox();
      setSqlResults(res);
      setBottomTab('output');
    } finally {
      setRunning(false);
    }
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      handleRun();
    });
  };

  const activeExecResult = execResultsByLang[activeLangId] || null;

  const problemSubmissions = useMemo(() => {
    if (!activeProblem) return [];
    return codeSubmissions.filter((s) => s.problemId === activeProblem.id).slice(0, 15);
  }, [codeSubmissions, activeProblem]);

  const activeProgress = activeProblem ? problemProgress[activeProblem.id] : undefined;

  return (
    <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-4 space-y-3">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D111A] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* Mode Switch */}
          <div className="inline-flex rounded-xl bg-[#07090F] border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setMode('problem')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'problem' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Problem Mode
            </button>
            <button
              type="button"
              onClick={() => setMode('workspace')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'workspace' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Language Terminal
            </button>
          </div>

          {/* Problem selector in Problem Mode */}
          {mode === 'problem' && (
            <div className="flex items-center gap-2 min-w-0">
              <select
                value={selectedProblemId}
                onChange={(e) => {
                  setSelectedProblemId(e.target.value);
                  setUnlockedHintsCount(0);
                  setEditorialRevealed(false);
                }}
                aria-label="Select coding problem"
                className="max-w-[240px] sm:max-w-[300px] px-2.5 py-1.5 rounded-xl bg-[#07090F] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-violet-500/60"
              >
                {publishedProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.leetcodeNumber ? `#${p.leetcodeNumber} ` : ''}{p.title} ({p.difficulty})
                  </option>
                ))}
              </select>
              {onOpenDSA && (
                <button
                  type="button"
                  onClick={onOpenDSA}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  All Problems
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="hidden xl:inline text-[11px] font-mono text-slate-500 mr-1">
            {activeLang.runner}
          </span>

          <button
            type="button"
            onClick={() => setShowLeftPanel((v) => !v)}
            title="Toggle left panel"
            className="hidden lg:inline-flex p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {showLeftPanel ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowMentorPanel((v) => !v)}
            title="Toggle AI Mentor"
            className="hidden lg:inline-flex p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {showMentorPanel ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setEditorTheme((t) => (t === 'vs-dark' ? 'light' : 'vs-dark'))}
            title="Toggle editor theme"
            className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {editorTheme === 'vs-dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => editorRef.current?.getAction('editor.action.startFindReplaceAction')?.run()}
            title="Find & Replace (Ctrl+H)"
            className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFormat}
            title="Format code"
            className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <Wand2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleSaveWorkspace}
            disabled={saving}
            title="Save workspace"
            className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Run
          </button>
        </div>
      </div>

      {/* 12 Separate Language Workspace Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CODING_LANGUAGES.map((lang) => {
          const active = lang.id === activeLangId;
          const isLocal =
            lang.runner === 'Browser Web Worker' ||
            lang.runner === 'WASM SQLite Sandbox' ||
            lang.runner === 'Live Preview Sandbox';
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => setActiveLangId(lang.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                active
                  ? 'border-violet-500/60 bg-violet-950/40 text-white'
                  : 'border-slate-800/80 bg-[#0D111A] text-slate-400 hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${isLocal ? 'bg-emerald-400' : 'bg-amber-400/80'}`}
                title={lang.runner}
              />
              {lang.label}
            </button>
          );
        })}
      </div>

      {saveNotice && (
        <div className="text-xs text-cyan-300 bg-cyan-950/25 border border-cyan-500/25 rounded-xl px-3.5 py-2">
          {saveNotice}
        </div>
      )}

      {/* Mobile View Tabs */}
      <div className="grid grid-cols-4 gap-1 lg:hidden bg-[#0D111A] p-1 rounded-xl border border-slate-800">
        {(
          [
            { id: 'problem', label: mode === 'problem' ? 'Problem' : 'Schema', icon: BookOpen },
            { id: 'code', label: 'Code', icon: Code2 },
            { id: 'output', label: 'Output', icon: Terminal },
            { id: 'mentor', label: 'Mentor', icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
                mobileTab === tab.id ? 'bg-violet-600 text-white' : 'text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[70vh]">
        {/* LEFT PANEL: Problem Statement OR SQL Schema Reference */}
        {(showLeftPanel || mobileTab === 'problem') && (
          <div
            className={`${
              mobileTab === 'problem' ? 'flex' : 'hidden lg:flex'
            } flex-col bg-[#0D111A] border border-slate-800 rounded-2xl overflow-hidden max-h-[76vh] ${
              showMentorPanel ? 'lg:col-span-3' : 'lg:col-span-4'
            }`}
          >
            {mode === 'problem' && activeProblem ? (
              <>
                <div className="px-3 pt-2.5 border-b border-slate-800 flex items-center gap-1 overflow-x-auto shrink-0">
                  {(['description', 'hints', 'editorial', 'history'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLeftTab(t)}
                      className={`px-2.5 py-2 text-xs font-medium border-b-2 capitalize transition-colors whitespace-nowrap ${
                        leftTab === t
                          ? 'border-violet-500 text-white'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs text-slate-300 leading-relaxed">
                  {leftTab === 'description' && (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-base font-display font-bold text-white leading-snug">
                            {activeProblem.leetcodeNumber ? `#${activeProblem.leetcodeNumber} ` : ''}
                            {activeProblem.title}
                          </h2>
                          <button
                            type="button"
                            onClick={() => {
                              if (!user || !canWriteData) {
                                onOpenAuth();
                                return;
                              }
                              saveProblemProgress({
                                problem: activeProblem,
                                bookmarked: !activeProgress?.bookmarked,
                              });
                            }}
                            title="Bookmark problem"
                            className={`p-1.5 rounded-lg border shrink-0 ${
                              activeProgress?.bookmarked
                                ? 'border-cyan-500/40 bg-cyan-950/30 text-cyan-300'
                                : 'border-slate-800 text-slate-500 hover:text-white'
                            }`}
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${activeProgress?.bookmarked ? 'fill-cyan-300' : ''}`}
                            />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`font-semibold ${
                              activeProblem.difficulty === 'Easy'
                                ? 'text-emerald-400'
                                : activeProblem.difficulty === 'Medium'
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {activeProblem.difficulty}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${IMPORTANCE_BY_ID[getProblemImportance(activeProblem)].badgeClass}`}
                          >
                            {IMPORTANCE_BY_ID[getProblemImportance(activeProblem)].shortLabel}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300">{activeProblem.topic}</span>
                          {activeProblem.leetcodeUrl && (
                            <a
                              href={activeProblem.leetcodeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 ml-auto"
                            >
                              LeetCode
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <p className="text-slate-300">{activeProblem.description}</p>

                      <div className="space-y-1">
                        <p className="text-[11px] font-mono uppercase text-slate-500">Input / Output</p>
                        <p className="text-slate-300">In: {activeProblem.inputFormat}</p>
                        <p className="text-slate-300">Out: {activeProblem.outputFormat}</p>
                      </div>

                      {activeProblem.examples.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-mono uppercase text-slate-500">Examples</p>
                          {activeProblem.examples.map((ex, i) => (
                            <div key={i} className="rounded-xl bg-[#07090F] border border-slate-800/80 p-3 font-mono text-[11px] space-y-1">
                              <div><span className="text-slate-500">Input:</span> {ex.input}</div>
                              <div><span className="text-slate-500">Output:</span> <span className="text-emerald-300">{ex.output}</span></div>
                              {ex.explanation && (
                                <div className="font-sans text-slate-400 pt-0.5">{ex.explanation}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {activeProblem.constraints.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-mono uppercase text-slate-500">Constraints</p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-400 font-mono text-[11px]">
                            {activeProblem.constraints.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}

                  {leftTab === 'hints' && (
                    <div className="space-y-3">
                      <p className="text-slate-400">
                        Unlock hints one step at a time to build problem-solving intuition before seeing the approach.
                      </p>
                      {activeProblem.hints.slice(0, unlockedHintsCount).map((h, i) => (
                        <div key={i} className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-3 space-y-1">
                          <p className="text-[11px] font-mono text-violet-300">Hint {i + 1}</p>
                          <p className="text-slate-200">{h}</p>
                        </div>
                      ))}
                      {unlockedHintsCount < activeProblem.hints.length ? (
                        <button
                          type="button"
                          onClick={() => setUnlockedHintsCount((c) => c + 1)}
                          className="w-full py-2 rounded-xl border border-violet-500/40 bg-violet-950/30 hover:bg-violet-950/50 text-violet-200 text-xs font-medium"
                        >
                          Unlock Hint {unlockedHintsCount + 1} of {activeProblem.hints.length}
                        </button>
                      ) : (
                        <p className="text-slate-500 text-[11px]">
                          All built-in hints unlocked. Use the AI Mentor panel for interactive follow-ups.
                        </p>
                      )}
                    </div>
                  )}

                  {leftTab === 'editorial' && (
                    <div className="space-y-3">
                      {!editorialRevealed ? (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3 text-center">
                          <Lock className="w-5 h-5 text-amber-400 mx-auto" />
                          <p className="text-amber-200 font-medium">Editorial is hidden by default</p>
                          <p className="text-amber-200/75 text-[11px]">
                            Try solving or requesting progressive hints first. Click below only when you want to read the approach and complexity.
                          </p>
                          <button
                            type="button"
                            onClick={() => setEditorialRevealed(true)}
                            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Show Editorial
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-1">
                            <p className="text-[11px] font-mono uppercase text-violet-300">Approach</p>
                            <p className="text-slate-200">{activeProblem.editorial.approach}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[11px] font-mono uppercase text-cyan-300">Key Insight</p>
                            <p className="text-slate-200">{activeProblem.editorial.keyInsight}</p>
                          </div>
                          <div className="rounded-xl bg-[#07090F] border border-slate-800 p-3 font-mono text-[11px] text-emerald-300">
                            {activeProblem.editorial.complexity}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {leftTab === 'history' && (
                    <div className="space-y-2">
                      {problemSubmissions.length === 0 ? (
                        <p className="text-slate-500">No saved runs yet for this problem.</p>
                      ) : (
                        problemSubmissions.map((sub) => (
                          <div key={sub.id} className="rounded-xl border border-slate-800 bg-[#07090F] p-3 space-y-1">
                            <div className="flex items-center justify-between">
                              <span
                                className={`font-semibold text-[11px] ${
                                  sub.status === 'Passed'
                                    ? 'text-emerald-400'
                                    : sub.status === 'Compiled'
                                      ? 'text-cyan-400'
                                      : 'text-amber-400'
                                }`}
                              >
                                {sub.status}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">
                                {sub.language} · {sub.createdAtLabel || 'saved'}
                              </span>
                            </div>
                            {sub.totalCount > 0 && (
                              <p className="text-[11px] text-slate-400 font-mono">
                                Tests: {sub.passedCount}/{sub.totalCount}
                                {sub.executionTimeMs !== undefined ? ` · ${sub.executionTimeMs}ms` : ''}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-4 space-y-4 overflow-y-auto text-xs text-slate-300">
                <div className="space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                    Language Workspace
                  </p>
                  <h2 className="text-base font-display font-bold text-white">{activeLang.label} Terminal</h2>
                  <p className="text-slate-400 leading-relaxed">
                    Each language tab maintains its own saved code buffer, stdin input, and output history independently.
                  </p>
                </div>

                {activeLangId === 'sql' && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase text-emerald-300 flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5" />
                        SQLite Practice Schema
                      </span>
                      <button
                        type="button"
                        onClick={handleResetSql}
                        className="text-[11px] text-amber-300 hover:text-amber-200"
                      >
                        Reset DB
                      </button>
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px] text-slate-400">
                      {SQL_SAMPLE_SCHEMA_SUMMARY.map((line) => (
                        <div key={line} className="rounded-lg bg-[#07090F] border border-slate-800/80 px-2.5 py-2">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(activeLangId === 'html' || activeLangId === 'css') && (
                  <div className="rounded-xl border border-slate-800 bg-[#07090F] p-3 text-slate-400 space-y-1">
                    <p className="text-slate-200 font-medium">Combined Sandboxed Preview</p>
                    <p>
                      Switch freely between the <strong>HTML</strong> and <strong>CSS</strong> tabs — your live preview combines both inside a strict sandboxed iframe.
                    </p>
                  </div>
                )}

                {activeLang.runner === 'Judge0 Sandbox' && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3 text-amber-200/85 space-y-1">
                    <p className="font-medium text-amber-200">Remote Sandbox Execution</p>
                    <p className="text-[11px]">
                      {activeLang.label} executes through the server-side Judge0 CE proxy (`/api/code/execute`). If unconfigured, the server honestly returns a setup notice without faking output.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CENTER PANEL: Monaco Editor + Output/Tests/Preview */}
        <div
          className={`${
            mobileTab === 'code' || mobileTab === 'output' ? 'flex' : 'hidden lg:flex'
          } flex-col gap-3 min-w-0 ${
            showLeftPanel && showMentorPanel
              ? 'lg:col-span-5'
              : showLeftPanel || showMentorPanel
                ? 'lg:col-span-8'
                : 'lg:col-span-12'
          }`}
        >
          {/* Monaco Editor Card */}
          <div
            className={`${
              mobileTab === 'output' ? 'hidden lg:flex' : 'flex'
            } flex-col rounded-2xl border border-slate-800 bg-[#0D111A] overflow-hidden flex-1 min-h-[340px]`}
          >
            <div className="px-3.5 py-2 border-b border-slate-800 bg-[#0A0E17] flex items-center justify-between gap-2 shrink-0 text-[11px]">
              <div className="flex items-center gap-2 font-mono text-slate-400">
                <span className="text-slate-200 font-semibold">{activeLang.label}</span>
                <span>·</span>
                <span>
                  {mode === 'problem' && activeProblem ? activeProblem.id : `workspace`}.{activeLang.extension}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                  className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                  title="Decrease font size"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                  className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                  title="Increase font size"
                >
                  A+
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  title="Download file"
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset starter code"
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px]">
              <Editor
                height="100%"
                language={activeLang.monacoLang}
                theme={editorTheme}
                value={currentCode}
                onChange={(val) => setCurrentCode(val ?? '')}
                onMount={handleEditorMount}
                loading={
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Loading Monaco Editor...
                  </div>
                }
                options={{
                  fontSize,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: 'on',
                  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                  padding: { top: 12 },
                }}
              />
            </div>
          </div>

          {/* Bottom Console / Tests / Input / Live Preview */}
          <div
            className={`${
              mobileTab === 'code' ? 'hidden lg:flex' : 'flex'
            } flex-col rounded-2xl border border-slate-800 bg-[#0D111A] overflow-hidden h-[250px] shrink-0`}
          >
            <div className="px-3 py-1.5 border-b border-slate-800 bg-[#0A0E17] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setBottomTab('output')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    bottomTab === 'output' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Output
                </button>
                {activeLangId === 'javascript' && mode === 'problem' && (
                  <button
                    type="button"
                    onClick={() => setBottomTab('tests')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                      bottomTab === 'tests' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Test Cases
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBottomTab('input')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    bottomTab === 'input' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Input (stdin)
                </button>
                {(activeLangId === 'html' || activeLangId === 'css') && (
                  <button
                    type="button"
                    onClick={() => setBottomTab('preview')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      bottomTab === 'preview' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Live Preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBottomTab('history')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                    bottomTab === 'history' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  History
                </button>
              </div>

              <button
                type="button"
                onClick={handleClearOutput}
                title="Clear output"
                className="p-1 rounded text-slate-500 hover:text-slate-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-3 text-xs font-mono">
              {bottomTab === 'history' ? (
                (execHistoryByLang[activeLangId] || []).length === 0 ? (
                  <p className="text-slate-500 font-sans">
                    No execution history for {activeLang.label} yet. Click Run to record executions.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(execHistoryByLang[activeLangId] || []).map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-slate-800 bg-[#07090F] px-3 py-2 flex flex-wrap items-start justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                entry.status === 'Passed' || entry.status === 'Executed' || entry.status === 'Rendered' || entry.status === 'Compiled'
                                  ? 'text-emerald-400 font-semibold'
                                  : entry.status === 'Unconfigured'
                                    ? 'text-amber-400 font-semibold'
                                    : 'text-rose-400 font-semibold'
                              }
                            >
                              {entry.status}
                            </span>
                            <span className="text-slate-500">{entry.engine}</span>
                          </div>
                          <p className="text-slate-300 truncate max-w-[520px]">{entry.summary}</p>
                        </div>
                        <span className="text-slate-500 whitespace-nowrap tabular-nums">
                          {entry.timeMs !== null ? `${entry.timeMs}ms · ` : ''}{entry.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              ) : bottomTab === 'preview' && (activeLangId === 'html' || activeLangId === 'css') ? (
                <iframe
                  key={previewNonce}
                  title="Sandboxed HTML CSS Preview"
                  sandbox="allow-scripts"
                  srcDoc={combinedHtmlPreview}
                  className="w-full h-full rounded-lg bg-white border border-slate-700"
                />
              ) : bottomTab === 'input' ? (
                <div className="h-full flex flex-col gap-2 font-sans">
                  {activeLangId === 'javascript' && mode === 'problem' ? (
                    <>
                      <label className="text-[11px] text-slate-400">
                        Custom JS Function Arguments (JSON array, e.g. <code>[[2,7,11,15], 9]</code>)
                      </label>
                      <textarea
                        value={customArgsText}
                        onChange={(e) => setCustomArgsText(e.target.value)}
                        className="flex-1 w-full rounded-xl bg-[#07090F] border border-slate-800 p-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-violet-500/50"
                        placeholder="[[2, 7, 11, 15], 9]"
                      />
                    </>
                  ) : (
                    <>
                      <label className="text-[11px] text-slate-400">
                        Standard Input (stdin) for {activeLang.label}
                      </label>
                      <textarea
                        value={currentStdin}
                        onChange={(e) => setCurrentStdin(e.target.value)}
                        className="flex-1 w-full rounded-xl bg-[#07090F] border border-slate-800 p-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-violet-500/50"
                        placeholder="Enter stdin values..."
                      />
                    </>
                  )}
                </div>
              ) : bottomTab === 'tests' && activeExecResult ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-800">
                    <span
                      className={`font-semibold ${
                        activeExecResult.status === 'Passed'
                          ? 'text-emerald-400'
                          : activeExecResult.status === 'Partial'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {activeExecResult.status}: {activeExecResult.passedCount}/{activeExecResult.totalCount} tests passed
                    </span>
                    {activeExecResult.executionTimeMs !== null && (
                      <span className="text-slate-500">{activeExecResult.executionTimeMs}ms</span>
                    )}
                  </div>
                  {activeExecResult.testResults.length === 0 ? (
                    <p className="text-slate-400">
                      {activeExecResult.stderr || 'No automated JS test cases defined for this problem yet.'}
                    </p>
                  ) : (
                    activeExecResult.testResults.map((tr, i) => (
                      <div
                        key={tr.id}
                        className={`rounded-lg border p-2.5 space-y-1 ${
                          tr.passed
                            ? 'border-emerald-500/30 bg-emerald-950/15'
                            : 'border-rose-500/30 bg-rose-950/15'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {tr.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          <span className="text-slate-200">
                            {tr.hidden ? `Hidden Case #${i + 1}` : tr.inputLabel}
                          </span>
                        </div>
                        {!tr.hidden && (
                          <div className="text-[11px] pl-5 space-y-0.5 text-slate-400">
                            <div>Expected: <span className="text-emerald-300">{tr.expected}</span></div>
                            <div>Actual: <span className={tr.passed ? 'text-emerald-300' : 'text-rose-300'}>{tr.actual}</span></div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              ) : activeLangId === 'sql' ? (
                sqlResults ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={sqlResults.ok ? 'text-emerald-400' : 'text-rose-400'}>
                        {sqlResults.ok ? sqlResults.message : sqlResults.error}
                      </span>
                      <span className="text-slate-500">{sqlResults.executionTimeMs}ms</span>
                    </div>
                    {sqlResults.tables.map((tbl, idx) => (
                      <div key={idx} className="overflow-x-auto rounded-lg border border-slate-800">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead className="bg-[#07090F] text-slate-400">
                            <tr>
                              {tbl.columns.map((c) => (
                                <th key={c} className="px-2.5 py-1.5 border-b border-slate-800 font-semibold">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {tbl.values.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-900/50">
                                {row.map((val, cIdx) => (
                                  <td key={cIdx} className="px-2.5 py-1.5 text-slate-200 whitespace-nowrap">
                                    {val === null ? <span className="text-slate-600">NULL</span> : String(val)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Click <strong>Run</strong> to execute SQL inside the isolated browser SQLite WebAssembly sandbox (pre-seeded with departments, employees, students, courses, enrollments).
                  </p>
                )
              ) : activeExecResult ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className={
                        activeExecResult.status === 'Passed' || activeExecResult.status === 'Compiled'
                          ? 'text-emerald-400'
                          : activeExecResult.status === 'Unconfigured'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }
                    >
                      {activeExecResult.status === 'Unconfigured' && (
                        <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                      )}
                      {activeExecResult.engine === 'browser_worker'
                        ? 'Browser Web Worker'
                        : activeExecResult.engine === 'judge0'
                          ? 'Judge0 CE Sandbox'
                          : 'Provider Setup Required'}
                    </span>
                    {activeExecResult.executionTimeMs !== null && (
                      <span className="text-slate-500">
                        {activeExecResult.executionTimeMs}ms
                        {activeExecResult.memoryKb ? ` · ${activeExecResult.memoryKb}KB` : ''}
                      </span>
                    )}
                  </div>
                  {activeExecResult.stdout && (
                    <pre className="whitespace-pre-wrap text-slate-200 bg-[#07090F] p-2.5 rounded-lg border border-slate-800/80">
                      {activeExecResult.stdout}
                    </pre>
                  )}
                  {activeExecResult.stderr && (
                    <pre className="whitespace-pre-wrap text-rose-300 bg-rose-950/20 p-2.5 rounded-lg border border-rose-500/30">
                      {activeExecResult.stderr}
                    </pre>
                  )}
                </div>
              ) : (
                <p className="text-slate-500">
                  Press <strong>Run</strong> (or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">Ctrl+Enter</kbd>) to execute {activeLang.label}.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Embedded CSE AI Mentor */}
        {(showMentorPanel || mobileTab === 'mentor') && (
          <div
            className={`${
              mobileTab === 'mentor' ? 'flex' : 'hidden lg:flex'
            } flex-col max-h-[76vh] ${showLeftPanel ? 'lg:col-span-4' : 'lg:col-span-4'}`}
          >
            <CSEMentorPanel
              sessionKey={activeProblem ? `problem_${activeProblem.id}` : `workspace_${activeLangId}`}
              problem={activeProblem}
              language={activeLang.label}
              studentCode={currentCode}
              compact
              onOpenAuth={onOpenAuth}
            />
          </div>
        )}
      </div>
    </div>
  );
};
