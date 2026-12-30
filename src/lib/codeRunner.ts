import type { TestCase } from '../data/problems';

export interface TestResult {
  id: string;
  inputLabel: string;
  expected: string;
  actual: string;
  passed: boolean;
  hidden?: boolean;
  error?: string;
}

export interface ExecutionResult {
  engine: 'browser_worker' | 'judge0' | 'unconfigured';
  status: 'Passed' | 'Partial' | 'Failed' | 'Compiled' | 'Error' | 'Unconfigured';
  stdout: string;
  stderr: string;
  executionTimeMs: number | null;
  memoryKb?: number | null;
  testResults: TestResult[];
  passedCount: number;
  totalCount: number;
}

function stableEquals(a: unknown, b: unknown): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

// Executes JavaScript strictly inside a throwaway Web Worker with a 3-second timeout.
// Never executes student code directly on the main thread or backend server.
export async function runJavaScriptInWorker(
  sourceCode: string,
  functionName: string,
  testCases: TestCase[],
  customArgs?: unknown[] | null
): Promise<ExecutionResult> {
  const start = performance.now();
  const workerScript = `
    self.onmessage = function(ev) {
      const { code, fnName, cases, customArgs } = ev.data;
      const logs = [];
      const fakeConsole = {
        log: (...args) => logs.push(args.map((a) => {
          try { return typeof a === 'object' ? JSON.stringify(a) : String(a); }
          catch { return String(a); }
        }).join(' ')),
        error: (...args) => logs.push('[error] ' + args.map(String).join(' ')),
        warn: (...args) => logs.push('[warn] ' + args.map(String).join(' ')),
      };
      try {
        const factory = new Function('console', '"use strict";\\n' + code + '\\nreturn (typeof ' + fnName + ' === "function") ? ' + fnName + ' : null;');
        const userFn = factory(fakeConsole);
        if (!userFn) {
          self.postMessage({ ok: false, error: 'Function "' + fnName + '" was not found. Keep the starter function signature.', logs });
          return;
        }
        const results = [];
        for (const tc of cases) {
          try {
            const clonedArgs = JSON.parse(JSON.stringify(tc.args));
            const actual = userFn.apply(null, clonedArgs);
            results.push({ id: tc.id, ok: true, actual });
          } catch (err) {
            results.push({ id: tc.id, ok: false, error: err && err.message ? err.message : String(err) });
          }
        }
        let customOutput = null;
        if (customArgs && Array.isArray(customArgs)) {
          try {
            customOutput = userFn.apply(null, customArgs);
          } catch (err) {
            logs.push('Custom input error: ' + (err && err.message ? err.message : String(err)));
          }
        }
        self.postMessage({ ok: true, results, logs, customOutput });
      } catch (err) {
        self.postMessage({ ok: false, error: err && err.message ? err.message : String(err), logs });
      }
    };
  `;

  const blob = new Blob([workerScript], { type: 'application/javascript' });
  const blobUrl = URL.createObjectURL(blob);
  const worker = new Worker(blobUrl);

  try {
    const response = await new Promise<{
      ok: boolean;
      error?: string;
      logs: string[];
      customOutput?: unknown;
      results?: { id: string; ok: boolean; actual?: unknown; error?: string }[];
    }>((resolve, reject) => {
      const timer = setTimeout(() => {
        worker.terminate();
        reject(new Error('Execution timed out after 3000ms (possible infinite loop).'));
      }, 3000);

      worker.onmessage = (event) => {
        clearTimeout(timer);
        resolve(event.data);
      };
      worker.onerror = (err) => {
        clearTimeout(timer);
        reject(new Error(err.message || 'Runtime worker error.'));
      };
      worker.postMessage({ code: sourceCode, fnName: functionName, cases: testCases, customArgs: customArgs || null });
    });

    const elapsed = Math.round(performance.now() - start);
    if (!response.ok) {
      return {
        engine: 'browser_worker',
        status: 'Error',
        stdout: (response.logs || []).join('\n'),
        stderr: response.error || 'Compilation or runtime error.',
        executionTimeMs: elapsed,
        testResults: [],
        passedCount: 0,
        totalCount: testCases.length,
      };
    }

    const testResults: TestResult[] = testCases.map((tc) => {
      const found = response.results?.find((r) => r.id === tc.id);
      if (!found || !found.ok) {
        return {
          id: tc.id,
          inputLabel: tc.inputLabel,
          expected: JSON.stringify(tc.expected),
          actual: found?.error || 'Error',
          passed: false,
          hidden: tc.hidden,
          error: found?.error,
        };
      }
      const passed = stableEquals(found.actual, tc.expected);
      return {
        id: tc.id,
        inputLabel: tc.inputLabel,
        expected: JSON.stringify(tc.expected),
        actual: JSON.stringify(found.actual),
        passed,
        hidden: tc.hidden,
      };
    });

    const passedCount = testResults.filter((r) => r.passed).length;
    const stdoutLines = [...(response.logs || [])];
    if (customArgs && response.customOutput !== undefined) {
      stdoutLines.push(`Custom Output: ${JSON.stringify(response.customOutput)}`);
    }

    return {
      engine: 'browser_worker',
      status:
        passedCount === testCases.length
          ? 'Passed'
          : passedCount > 0
            ? 'Partial'
            : 'Failed',
      stdout: stdoutLines.join('\n'),
      stderr: '',
      executionTimeMs: elapsed,
      testResults,
      passedCount,
      totalCount: testCases.length,
    };
  } catch (err) {
    return {
      engine: 'browser_worker',
      status: 'Error',
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Execution failed.',
      executionTimeMs: Math.round(performance.now() - start),
      testResults: [],
      passedCount: 0,
      totalCount: testCases.length,
    };
  } finally {
    worker.terminate();
    URL.revokeObjectURL(blobUrl);
  }
}

export async function runRemoteLanguage(
  language: string,
  sourceCode: string,
  stdin: string
): Promise<ExecutionResult> {
  try {
    const res = await fetch('/api/code/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, sourceCode, stdin }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        engine: data?.configured === false ? 'unconfigured' : 'judge0',
        status: data?.configured === false ? 'Unconfigured' : 'Error',
        stdout: '',
        stderr: data?.error || `Execution service returned HTTP ${res.status}.`,
        executionTimeMs: null,
        testResults: [],
        passedCount: 0,
        totalCount: 0,
      };
    }
    return {
      engine: 'judge0',
      status: data.stderr || data.compileOutput ? 'Error' : 'Compiled',
      stdout: data.stdout || '',
      stderr: [data.compileOutput, data.stderr].filter(Boolean).join('\n'),
      executionTimeMs: data.timeMs ?? null,
      memoryKb: data.memoryKb ?? null,
      testResults: [],
      passedCount: 0,
      totalCount: 0,
    };
  } catch (err) {
    return {
      engine: 'unconfigured',
      status: 'Error',
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Network error calling execution service.',
      executionTimeMs: null,
      testResults: [],
      passedCount: 0,
      totalCount: 0,
    };
  }
}
