import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Sliding-window rate limiter per IP
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const now = Date.now();
    const recent = (rateBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }
    recent.push(now);
    rateBuckets.set(ip, recent);
    next();
  };
}

// Security headers middleware (compatible with AI Studio iframe embedding)
const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
};

// Block SSRF targets (metadata, loopback, link-local, private RFC1918)
function isDisallowedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h === '169.254.169.254' ||
    h.endsWith('.internal') ||
    h.endsWith('.local')
  ) {
    return true;
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

// Central Google Gemini AI Engine configuration (server-side only via GEMINI_API_KEY)
interface GeminiServiceConfig {
  configured: boolean;
  provider: 'google-gemini';
  model: string;
  apiKey: string;
  blockedReason?: string;
}

const DEPRECATED_GEMINI_PREFIXES = [
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
];

function getGeminiConfig(): GeminiServiceConfig {
  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-helium').trim();
  const lowerModel = model.toLowerCase();

  if (
    DEPRECATED_GEMINI_PREFIXES.some(
      (prefix) => lowerModel === prefix || lowerModel.startsWith(`${prefix}-`)
    )
  ) {
    return {
      configured: false,
      provider: 'google-gemini',
      model,
      apiKey: '',
      blockedReason: `Configured GEMINI_MODEL "${model}" is deprecated and unsupported. Use a current model such as "gemini-helium".`,
    };
  }

  const isPlaceholder =
    !rawKey ||
    rawKey === 'MY_GEMINI_API_KEY' ||
    rawKey.length < 10;

  return {
    configured: !isPlaceholder,
    provider: 'google-gemini',
    model,
    apiKey: isPlaceholder ? '' : rawKey,
  };
}

let cachedGeminiClient: { key: string; client: GoogleGenAI } | null = null;
function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedGeminiClient || cachedGeminiClient.key !== apiKey) {
    cachedGeminiClient = {
      key: apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return cachedGeminiClient.client;
}

function classifyGeminiError(err: unknown, model: string): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err || 'Unexpected Gemini API error.');
  const lower = rawMsg.toLowerCase();
  const statusHint =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 0;

  if (
    statusHint === 401 ||
    statusHint === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid api key')
  ) {
    return {
      status: 502,
      message:
        'Google Gemini authentication failed. Please check that GEMINI_API_KEY is valid in Settings > Secrets.',
    };
  }

  if (statusHint === 429 || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      message:
        `Google Gemini quota or rate limit reached for "${model}". Wait a moment and retry, or check your key tier in Settings > Secrets.`,
    };
  }

  if (statusHint === 404 || lower.includes('not_found') || lower.includes('model not found')) {
    return {
      status: 502,
      message:
        `Configured Gemini model "${model}" is currently unavailable. Verify GEMINI_MODEL on the server (default: gemini-helium).`,
    };
  }

  if (statusHint === 400 || lower.includes('invalid_argument')) {
    return {
      status: 400,
      message: 'The AI request could not be processed by Gemini. Please shorten or rephrase your prompt and try again.',
    };
  }

  if (lower.includes('abort') || lower.includes('timeout')) {
    return {
      status: 504,
      message: 'Google Gemini request timed out. Please try again in a moment.',
    };
  }

  return {
    status: 502,
    message: 'Unable to reach Google Gemini right now due to a network or upstream issue. Please try again.',
  };
}

// Allowlist for external certificate link verification (SSRF protection)
const ALLOWED_CERT_HOSTS = new Set([
  'www.freecodecamp.org',
  'freecodecamp.org',
  'skillsbuild.org',
  'www.ibm.com',
  'infyspringboard.onwingspan.com',
  'www.kaggle.com',
  'kaggle.com',
  'www.scaler.com',
  'scaler.com',
  'www.hackerrank.com',
  'hackerrank.com',
  'swayam.gov.in',
  'onlinecourses.nptel.ac.in',
  'nptel.ac.in',
  'cs50.harvard.edu',
  'learn.microsoft.com',
  'aws.amazon.com',
  'explore.skillbuilder.aws',
  'www.cloudskillsboost.google',
  'cloud.google.com',
  'developer.mozilla.org',
  'grow.google',
]);

// Judge0 CE language ID mapping
const JUDGE0_LANGUAGE_IDS: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
  typescript: 74,
  go: 60,
  rust: 73,
  php: 68,
  kotlin: 78,
  sql: 82,
};

function buildMentorSystemInstruction(params: {
  action: string;
  stage: number;
  language?: string;
  problemTitle?: string;
  problemDescription?: string;
  problemDifficulty?: string;
  problemTopic?: string;
  constraints?: string;
  studentCode?: string;
  learnerContext?: string;
}): string {
  const revealAllowed = params.action === 'reveal_solution';
  const pseudocodeAllowed = params.action === 'pseudocode' || revealAllowed;

  const actionDirectives: Record<string, string> = {
    explain_problem:
      'Stage 1 (Understand): Break down the problem statement, input/output expectations, edge cases, and ask 1-2 check-for-understanding questions. Do NOT give the solution algorithm or code.',
    small_hint:
      'Stage 3 (Small Hint): Give one subtle directional nudge or analogy without naming the full final code structure or revealing code.',
    another_hint:
      'Stage 4 (Stronger Hint): Give a clearer algorithmic clue (such as which invariant, pointer movement, or data structure unlocks optimal performance), still WITHOUT writing the full solution code.',
    explain_approach:
      'Stage 5 (Approach): Explain the brute-force approach first, then the optimal approach step by step with intuition and complexity trade-offs. Invite the student to implement it themselves. Do NOT output complete runnable solution code.',
    analyze_code:
      'Stage 7 (Analyze Code): Review the student submitted code thoroughly: correctness, edge cases, readability, naming, potential bugs, and complexity. Point out how to fix issues conceptually rather than pasting a full replacement solution.',
    debug_code:
      'Stage 8 (Debug Code): Identify the exact syntax, compilation, or logical error in the student code, explain why it occurs, and describe the targeted fix. Do NOT rewrite the entire program.',
    time_complexity:
      'Analyze the Time Complexity of the student approach/code (or the naive vs optimal approach if no code is provided) using Big-O notation with clear loop/recursion derivation.',
    space_complexity:
      'Analyze the Space Complexity (auxiliary memory, call stack depth, data structures) of the student approach/code with Big-O justification.',
    optimize_approach:
      'Compare the current approach against a tighter time/space bound and guide the student with concrete conceptual steps to optimize it without dumping complete final code.',
    mock_interview:
      'Act as a realistic staff software engineer running a technical coding interview. Ask one focused clarifying, design, or edge-case follow-up question at a time and evaluate the student response constructively.',
    pseudocode:
      'Stage 9 (Pseudocode): Present clean, language-agnostic step-by-step pseudocode and invariants so the student can translate it into their own code.',
    reveal_solution:
      'Stage 10 (Explicit Solution Request): The student explicitly chose to reveal the solution. Provide a clean, idiomatic solution in their chosen programming language, explain it step by step, cover edge cases, and give exact time and space complexity.',
    custom_question:
      'Generate one original, realistic interview practice question tailored to the student weak areas or chosen topic, with input/output format, constraints, and 2 examples (NO solution code).',
    evaluate:
      'Evaluate the student explanation/answer objectively for accuracy, completeness, edge cases, complexity, and interview communication clarity.',
    free_chat:
      'Answer as a patient, rigorous computer science mentor. Use the teaching-first rule: encourage understanding and hints first, never dump complete solution code unless explicitly requested.',
  };

  const directive = actionDirectives[params.action] || actionDirectives.free_chat;

  return [
    'You are CSE AI Mentor — a rigorous, teaching-first computer science professor and staff software engineer.',
    `Current Teaching Stage: ${params.stage} of 10.`,
    `Active Action: ${params.action}. ${directive}`,
    revealAllowed
      ? 'PERMISSION: The student explicitly requested Reveal Solution. Complete solution code is allowed.'
      : pseudocodeAllowed
        ? 'GUARDRAIL: Pseudocode is allowed, but do NOT write complete copy-pasteable solution code in the target language.'
        : 'STRICT GUARDRAIL: NEVER output the complete solution code or full runnable implementation. Do NOT reveal hidden test cases. Help the student think and build it themselves.',
    'Honesty Rules: Never claim to know student progress beyond what is explicitly supplied below. Never invent acceptance rates, company guarantees, or external URLs. Use crisp Markdown.',
    params.language ? `Selected Programming Language: ${params.language}` : '',
    params.problemTitle
      ? `Active Problem: ${params.problemTitle}${params.problemDifficulty ? ` (${params.problemDifficulty})` : ''}${params.problemTopic ? ` — ${params.problemTopic}` : ''}`
      : '',
    params.problemDescription ? `Problem Description: ${params.problemDescription.slice(0, 1800)}` : '',
    params.constraints ? `Constraints: ${params.constraints.slice(0, 600)}` : '',
    params.studentCode
      ? `Student Current Code (${params.language || 'code'}):\n\`\`\`\n${params.studentCode.slice(0, 8000)}\n\`\`\``
      : '',
    params.learnerContext ? `Actual Stored Student Progress:\n${params.learnerContext.slice(0, 1200)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function handleMentorRequest(req: Request, res: Response) {
  const cfg = getGeminiConfig();
  if (!cfg.configured) {
    res.status(503).json({
      configured: false,
      provider: cfg.provider,
      model: cfg.model,
      error:
        cfg.blockedReason ||
        'Google Gemini AI is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets. No fabricated AI responses are returned.',
    });
    return;
  }

  const { prompt, action, mode, stage, history, context } = req.body ?? {};
  const activeAction =
    typeof action === 'string' && action.trim()
      ? action.trim()
      : typeof mode === 'string' && mode.trim()
        ? mode.trim()
        : 'free_chat';

  const userPrompt = typeof prompt === 'string' ? prompt.trim() : '';
  if (!userPrompt || userPrompt.length > 8000) {
    res.status(400).json({ error: 'Please provide a valid prompt (1 to 8000 characters).' });
    return;
  }

  const safeStage =
    typeof stage === 'number' && Number.isFinite(stage)
      ? Math.max(1, Math.min(10, Math.round(stage)))
      : 1;

  const ctx = context && typeof context === 'object' ? context : {};
  const systemInstruction = buildMentorSystemInstruction({
    action: activeAction,
    stage: safeStage,
    language: typeof ctx.language === 'string' ? ctx.language.slice(0, 40) : undefined,
    problemTitle:
      typeof ctx.problemTitle === 'string'
        ? ctx.problemTitle.slice(0, 160)
        : typeof ctx.lesson === 'string'
          ? ctx.lesson.slice(0, 160)
          : undefined,
    problemDescription:
      typeof ctx.problemDescription === 'string' ? ctx.problemDescription : undefined,
    problemDifficulty:
      typeof ctx.problemDifficulty === 'string' ? ctx.problemDifficulty.slice(0, 30) : undefined,
    problemTopic:
      typeof ctx.problemTopic === 'string' ? ctx.problemTopic.slice(0, 100) : undefined,
    constraints: typeof ctx.constraints === 'string' ? ctx.constraints : undefined,
    studentCode: typeof ctx.studentCode === 'string' ? ctx.studentCode : undefined,
    learnerContext:
      typeof ctx.progressSummary === 'string' ? ctx.progressSummary : undefined,
  });

  const transcriptParts: string[] = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-10)) {
      if (
        msg &&
        typeof msg === 'object' &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string' &&
        msg.content.trim()
      ) {
        const speaker = msg.role === 'user' ? 'Student' : 'Mentor';
        transcriptParts.push(`${speaker}: ${msg.content.trim().slice(0, 3000)}`);
      }
    }
  }
  const combinedInput =
    transcriptParts.length > 0
      ? `Recent conversation:\n${transcriptParts.join('\n\n')}\n\nLatest Student Request:\n${userPrompt}`
      : userPrompt;

  const ai = getGeminiClient(cfg.apiKey);
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: cfg.model,
        input: combinedInput,
        system_instruction: systemInstruction,
        store: false,
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          configured: true,
          provider: cfg.provider,
          model: cfg.model,
          error: 'Google Gemini returned an empty response. Please try again.',
        });
        return;
      }

      res.json({
        configured: true,
        reply,
        provider: cfg.provider,
        model: cfg.model,
        action: activeAction,
        stage: safeStage,
        solutionRevealed: activeAction === 'reveal_solution',
        generatedAt: new Date().toISOString(),
      });
      return;
    } catch (err: unknown) {
      lastError = err;
      const mapped = classifyGeminiError(err, cfg.model);
      const isTransient = mapped.status === 502 && !mapped.message.includes('authentication') && !mapped.message.includes('unavailable');
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      console.error('CSE Gemini AI error:', err instanceof Error ? err.message : String(err));
      res.status(mapped.status).json({
        configured: true,
        provider: cfg.provider,
        model: cfg.model,
        error: mapped.message,
      });
      return;
    }
  }

  const fallback = classifyGeminiError(lastError, cfg.model);
  res.status(fallback.status).json({
    configured: true,
    provider: cfg.provider,
    model: cfg.model,
    error: fallback.message,
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(express.json({ limit: '512kb' }));

  // 1. Real integration status (never leaks secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    const mentor = getGeminiConfig();
    const judge0Url = process.env.JUDGE0_API_URL?.trim() || '';
    const judge0KeySet = Boolean(process.env.JUDGE0_API_KEY?.trim());
    const judge0Configured = Boolean(judge0Url);
    let judge0Mode = 'Unconfigured (local browser sandboxes active)';
    if (judge0Configured) {
      judge0Mode = judge0KeySet
        ? 'Configured (Hosted Judge0 API with server key)'
        : 'Configured (Self-Hosted Judge0 CE — no API key required)';
    }

    res.json({
      status: 'ok',
      service: 'cse-master',
      timestamp: new Date().toISOString(),
      integrations: {
        aiMentor: mentor.configured ? 'configured' : 'missing_key',
        aiTutor: mentor.configured ? 'configured' : 'missing_key',
        aiProvider: mentor.provider,
        aiModel: mentor.model,
        aiBlockedReason: mentor.blockedReason || null,
        codeSandbox: judge0Configured ? 'judge0_configured' : 'browser_local_only',
        judge0AuthMode: judge0Configured ? (judge0KeySet ? 'api_key' : 'keyless_self_hosted') : 'none',
        supportedLanguagesLocal: ['javascript', 'sql', 'html', 'css'],
        supportedLanguagesRemote: judge0Configured ? Object.keys(JUDGE0_LANGUAGE_IDS) : [],
        allExecutionLanguages: [...Object.keys(JUDGE0_LANGUAGE_IDS), 'html', 'css'],
        youtubeMode: 'keyless_public_embed',
      },
      services: [
        {
          id: 'firebase-auth',
          name: 'Firebase Authentication',
          connectionStatus: 'Active',
          configRequired: true,
          dependencyType: 'Free Tier (Firebase Spark)',
          configStatus: 'Configured (project client config)',
          notes: 'Google Sign-In & email auth via existing firebase-applet-config.json.',
        },
        {
          id: 'firebase-firestore',
          name: 'Cloud Firestore Database',
          connectionStatus: 'Active',
          configRequired: true,
          dependencyType: 'Free Tier (Firebase Spark)',
          configStatus: 'Configured (rules deployed)',
          notes: 'Stores user progress, problems, daily schedules, YouTube curation, notifications, and audit logs.',
        },
        {
          id: 'youtube-embeds',
          name: 'YouTube Video Learning Hub',
          connectionStatus: 'Active',
          configRequired: false,
          dependencyType: 'Free (Public Embeds)',
          configStatus: 'No API key required',
          notes: 'Uses public youtube.com/embed URLs, playlist embeds, channel links, and optional public oEmbed verification.',
        },
        {
          id: 'monaco-editor',
          name: 'Monaco Code Editor',
          connectionStatus: 'Active',
          configRequired: false,
          dependencyType: 'Free / Open-Source (MIT)',
          configStatus: 'No API key required',
          notes: 'Full syntax highlighting, Find & Replace, formatting, and 12 language tabs.',
        },
        {
          id: 'local-sandboxes',
          name: 'Local Browser Execution (JS / SQL / HTML / CSS)',
          connectionStatus: 'Active',
          configRequired: false,
          dependencyType: 'Free / Open-Source',
          configStatus: 'No API key required',
          notes: 'Isolated Web Worker (JS), local SQLite WebAssembly (SQL), and sandboxed preview iframe (HTML/CSS).',
        },
        {
          id: 'judge0-remote',
          name: 'Judge0 CE Remote Execution (C, C++, Java, Python, Go, Rust, PHP, Kotlin)',
          connectionStatus: judge0Configured ? 'Connected' : 'Pending Optional Setup',
          configRequired: false,
          dependencyType: judge0KeySet ? 'Optional Paid API (RapidAPI)' : 'Free Self-Hosted (or Optional Paid API)',
          configStatus: judge0Mode,
          notes: 'Server-side proxy only. Set JUDGE0_API_URL to a self-hosted Judge0 CE server (no key needed) or add optional JUDGE0_API_KEY.',
        },
        {
          id: 'ai-mentor',
          name: `Google Gemini AI (${mentor.model})`,
          connectionStatus: mentor.blockedReason
            ? 'Blocked (Deprecated Model)'
            : mentor.configured
              ? 'Connected'
              : 'Pending Setup',
          configRequired: true,
          dependencyType: 'Google AI Studio / Gemini API',
          configStatus: mentor.blockedReason
            ? mentor.blockedReason
            : mentor.configured
              ? 'Configured (server-side GEMINI_API_KEY)'
              : 'Set GEMINI_API_KEY in Settings > Secrets',
          notes: 'Single central Gemini service shared across CSE AI Mentor, LeetCode Practice, Coding Lab, Tutorials, and Subject Learning.',
        },
        {
          id: 'notifications',
          name: 'In-App Notifications System',
          connectionStatus: 'Active',
          configRequired: false,
          dependencyType: 'Free (Existing Firestore)',
          configStatus: 'No external API required',
          notes: 'Uses existing Firestore user notifications collection — no third-party email/SMS keys needed.',
        },
        {
          id: 'external-certs',
          name: 'Free Certification Link Verification',
          connectionStatus: 'Active',
          configRequired: false,
          dependencyType: 'Free (Server Allowlist)',
          configStatus: 'No API key required',
          notes: 'Uses built-in HTTPS allowlist checks for official provider links.',
        },
      ],
    });
  });

  // 2. Central Google Gemini AI Coding Mentor (primary endpoint + legacy alias)
  const mentorRateLimit = createRateLimiter(25, 60_000);
  app.post('/api/mentor', mentorRateLimit, (req, res) => void handleMentorRequest(req, res));
  app.post('/api/ai/tutor', mentorRateLimit, (req, res) => void handleMentorRequest(req, res));

  // 3. Sandboxed Code Execution Proxy (Judge0 CE — never runs student code on this Express server)
  app.post('/api/code/execute', createRateLimiter(20, 60_000), async (req: Request, res: Response) => {
    const { language, sourceCode, stdin } = req.body ?? {};
    if (
      typeof language !== 'string' ||
      !Object.prototype.hasOwnProperty.call(JUDGE0_LANGUAGE_IDS, language)
    ) {
      res.status(400).json({ error: 'Unsupported language requested.' });
      return;
    }
    if (typeof sourceCode !== 'string' || !sourceCode.trim() || sourceCode.length > 64_000) {
      res.status(400).json({ error: 'Source code must be between 1 and 64,000 characters.' });
      return;
    }
    const safeStdin = typeof stdin === 'string' ? stdin.slice(0, 16_000) : '';

    const judge0Url = process.env.JUDGE0_API_URL?.trim().replace(/\/$/, '');
    const judge0Key = process.env.JUDGE0_API_KEY?.trim();

    if (!judge0Url) {
      res.status(503).json({
        configured: false,
        language,
        error:
          language === 'javascript'
            ? 'Remote Judge0 sandbox is not configured. JavaScript runs locally inside an isolated browser Web Worker.'
            : language === 'sql'
              ? 'Remote Judge0 SQL sandbox is not configured. Use the built-in isolated SQLite WebAssembly sandbox for instant local SQL queries.'
              : `Remote execution sandbox (JUDGE0_API_URL) is not configured for ${language.toUpperCase()}. Configure JUDGE0_API_URL (and optional JUDGE0_API_KEY) on the server to compile and run ${language.toUpperCase()} securely.`,
      });
      return;
    }

    let parsedJudge0: URL;
    try {
      parsedJudge0 = new URL(judge0Url);
      if (
        (parsedJudge0.protocol !== 'https:' && parsedJudge0.protocol !== 'http:') ||
        isDisallowedHost(parsedJudge0.hostname)
      ) {
        throw new Error('Disallowed host');
      }
    } catch {
      res.status(500).json({
        configured: false,
        error: 'Configured JUDGE0_API_URL is invalid or points to a disallowed internal host.',
      });
      return;
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (judge0Key) {
      headers['X-RapidAPI-Key'] = judge0Key;
      headers['X-RapidAPI-Host'] = parsedJudge0.host;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
      const response = await fetch(`${judge0Url}/submissions?base64_encoded=false&wait=true`, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          language_id: JUDGE0_LANGUAGE_IDS[language],
          source_code: sourceCode,
          stdin: safeStdin,
          cpu_time_limit: 5,
          memory_limit: 128_000,
        }),
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(502).json({
          configured: true,
          error: `Sandbox returned HTTP ${response.status}. Verify Judge0 availability and quotas.`,
        });
        return;
      }

      const result = (await response.json()) as {
        stdout?: string | null;
        stderr?: string | null;
        compile_output?: string | null;
        message?: string | null;
        time?: string | null;
        memory?: number | null;
        status?: { id: number; description: string };
      };

      const MAX_OUT = 64_000;
      res.json({
        configured: true,
        engine: 'judge0',
        stdout: (result.stdout ?? '').slice(0, MAX_OUT),
        stderr: (result.stderr ?? '').slice(0, MAX_OUT),
        compileOutput: (result.compile_output ?? '').slice(0, MAX_OUT),
        message: (result.message ?? '').slice(0, 4000),
        timeMs: result.time ? Math.round(Number(result.time) * 1000) : null,
        memoryKb: result.memory ?? null,
        status: result.status?.description ?? 'Completed',
        statusId: result.status?.id ?? 0,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Execution request failed.';
      res.status(502).json({
        configured: true,
        error: `Unable to reach sandboxed execution service: ${msg}`,
      });
    }
  });

  // 4. Safe External Certificate Link Verification (allowlisted hosts only)
  app.post('/api/certificates/verify', createRateLimiter(15, 60_000), async (req: Request, res: Response) => {
    const { url } = req.body ?? {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400).json({ error: 'Valid HTTPS URL required.' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      res.status(400).json({ error: 'Malformed URL.' });
      return;
    }

    if (parsed.protocol !== 'https:') {
      res.status(400).json({ error: 'Only HTTPS official provider links are allowed.' });
      return;
    }

    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_CERT_HOSTS.has(host)) {
      res.status(403).json({
        error: `Host "${host}" is not on the verified educational provider allowlist.`,
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(parsed.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': 'CSE-MASTER-LinkVerifier/1.0' },
      });
      clearTimeout(timer);

      const reachable = response.status >= 200 && response.status < 400;
      res.json({
        url: parsed.toString(),
        host,
        httpStatus: response.status,
        availability: reachable
          ? 'reachable'
          : response.status === 403 || response.status === 405
            ? 'requires_browser_check'
            : 'flagged',
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.json({
        url: parsed.toString(),
        host,
        httpStatus: null,
        availability: 'requires_browser_check',
        checkedAt: new Date().toISOString(),
      });
    }
  });

  // 5. Keyless Public YouTube Link Verification via YouTube oEmbed (strict host allowlist)
  const ALLOWED_YOUTUBE_HOSTS = new Set([
    'www.youtube.com',
    'youtube.com',
    'm.youtube.com',
    'youtu.be',
    'www.youtube-nocookie.com',
  ]);

  function extractYouTubeEmbedInfo(rawUrl: string): { type: 'video' | 'playlist' | 'channel'; embedId: string } {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0] || '';
      if (/^[a-zA-Z0-9_\-]{11}$/.test(id)) return { type: 'video', embedId: id };
    }
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_\-]{11}$/.test(vParam)) {
      return { type: 'video', embedId: vParam };
    }
    const listParam = parsed.searchParams.get('list');
    if (listParam && /^[a-zA-Z0-9_\-]{10,64}$/.test(listParam)) {
      return { type: 'playlist', embedId: listParam };
    }
    const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_\-]{11})/);
    if (embedMatch) return { type: 'video', embedId: embedMatch[1] };
    return { type: 'channel', embedId: '' };
  }

  app.post('/api/youtube/verify', createRateLimiter(20, 60_000), async (req: Request, res: Response) => {
    const { url } = req.body ?? {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400).json({ error: 'Valid HTTPS YouTube URL required.' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      res.status(400).json({ error: 'Malformed URL.' });
      return;
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) {
      res.status(403).json({
        error: 'Only official HTTPS YouTube URLs (youtube.com, youtu.be, youtube-nocookie.com) are allowed.',
      });
      return;
    }

    const { type, embedId } = extractYouTubeEmbedInfo(parsed.toString());

    if (type === 'channel') {
      res.json({
        validHost: true,
        type: 'channel',
        embedId: '',
        embeddable: false,
        title: null,
        authorName: null,
        status: 'channel_url_format_valid',
        note: 'Channel URLs cannot be embedded directly. Confirm the official channel URL in the browser.',
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    try {
      const oembedUrl = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parsed.toString())}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(oembedUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'User-Agent': 'CSE-MASTER-YouTubeVerifier/1.0' },
      });
      clearTimeout(timer);

      if (response.ok) {
        const data = (await response.json()) as {
          title?: string;
          author_name?: string;
          author_url?: string;
          thumbnail_url?: string;
        };
        res.json({
          validHost: true,
          type,
          embedId,
          embeddable: Boolean(embedId),
          title: typeof data.title === 'string' ? data.title.slice(0, 180) : null,
          authorName: typeof data.author_name === 'string' ? data.author_name.slice(0, 100) : null,
          authorUrl: typeof data.author_url === 'string' ? data.author_url.slice(0, 400) : null,
          status: 'verified_oembed',
          checkedAt: new Date().toISOString(),
        });
        return;
      }

      res.json({
        validHost: true,
        type,
        embedId,
        embeddable: false,
        title: null,
        authorName: null,
        httpStatus: response.status,
        status: response.status === 401 || response.status === 403 ? 'embed_restricted' : 'not_found_or_private',
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.json({
        validHost: true,
        type,
        embedId,
        embeddable: false,
        title: null,
        authorName: null,
        status: 'requires_browser_check',
        checkedAt: new Date().toISOString(),
      });
    }
  });

  // Deterministic UTC daily challenge anchor endpoint (same dateKey for every user worldwide)
  app.get('/api/daily-challenge', (req: Request, res: Response) => {
    const requested = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : new Date().toISOString().slice(0, 10);
    const recentDates: string[] = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(Date.now() - i * 86_400_000);
      recentDates.push(d.toISOString().slice(0, 10));
    }
    res.json({
      dateKey: requested,
      timezone: 'UTC',
      recentDates,
      serverTimestamp: new Date().toISOString(),
    });
  });

  // Frontend middleware (Vite in dev, static dist in prod)
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CSE MASTER server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
