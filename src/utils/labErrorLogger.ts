export type LabErrorSource =
  | 'react_boundary'
  | 'webgl_engine'
  | 'state_transition'
  | 'window_error'
  | 'unhandled_rejection'
  | 'voice_or_ai'
  | 'storage';

export interface LabErrorLogEntry {
  id: string;
  timestampIso: string;
  source: LabErrorSource;
  message: string;
  stack?: string;
  componentStack?: string;
  context?: string;
  count: number;
}

const MAX_LOG_ENTRIES = 50;
const DEDUPE_WINDOW_MS = 2500;
const LAB_ERROR_LOG_STORAGE_KEY = 'stark-hololab-error-log-v1';

const LAB_PERSISTENT_STORAGE_KEYS = [
  'stark-hololab-gallery-v1',
  'stark-hololab-custom-models-v1',
  'stark-hololab-hand-draw-v1',
  'stark-hololab-saved-local-models-v1',
  'stark_hololab_mcp_connections_v1',
  'stark-hololab-custom-ece-library-v1',
] as const;

let errorRingBuffer: LabErrorLogEntry[] = [];
const listeners = new Set<(entries: readonly LabErrorLogEntry[]) => void>();

function notifyListeners(): void {
  const snapshot = getLabErrorLogs();
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // Never allow a diagnostic subscriber to cause a cascading error
    }
  });
}

export function extractErrorMessage(err: unknown): { message: string; stack?: string } {
  if (err instanceof Error) {
    return {
      message: err.message || err.name || 'Unknown runtime error',
      stack: err.stack,
    };
  }
  if (typeof err === 'string') {
    return { message: err || 'Unknown error string' };
  }
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.message === 'string') {
      return {
        message: rec.message,
        stack: typeof rec.stack === 'string' ? rec.stack : undefined,
      };
    }
    try {
      return { message: JSON.stringify(err) };
    } catch {
      return { message: 'Unserializable error object' };
    }
  }
  return { message: 'Unknown runtime error' };
}

/**
 * Logs structured diagnostics while deduplicating rapid identical error loops
 * so repeated frame or effect errors do not flood memory or storage.
 */
export function logLabError(
  source: LabErrorSource,
  error: unknown,
  options?: { componentStack?: string; context?: string; nowMs?: number }
): LabErrorLogEntry {
  const { message, stack } = extractErrorMessage(error);
  const nowMs = options?.nowMs ?? Date.now();
  const timestampIso = new Date(nowMs).toISOString();

  const last = errorRingBuffer[0];
  if (
    last &&
    last.source === source &&
    last.message === message &&
    nowMs - Date.parse(last.timestampIso) <= DEDUPE_WINDOW_MS
  ) {
    const updated: LabErrorLogEntry = {
      ...last,
      timestampIso,
      count: last.count + 1,
    };
    errorRingBuffer = [updated, ...errorRingBuffer.slice(1)];
    notifyListeners();
    return updated;
  }

  const entry: LabErrorLogEntry = {
    id: `err-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    timestampIso,
    source,
    message,
    stack: stack ? stack.slice(0, 1200) : undefined,
    componentStack: options?.componentStack
      ? options.componentStack.slice(0, 800)
      : undefined,
    context: options?.context,
    count: 1,
  };

  errorRingBuffer = [entry, ...errorRingBuffer].slice(0, MAX_LOG_ENTRIES);

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(
        LAB_ERROR_LOG_STORAGE_KEY,
        JSON.stringify(errorRingBuffer.slice(0, 15))
      );
    }
  } catch {
    // Ignore storage unavailability
  }

  if (typeof console !== 'undefined' && typeof console.error === 'function') {
    console.error(`[LabError:${source}] ${message}`, {
      context: options?.context,
      stack,
    });
  }

  notifyListeners();
  return entry;
}

export function getLabErrorLogs(): readonly LabErrorLogEntry[] {
  return [...errorRingBuffer];
}

export function clearLabErrorLogs(): void {
  errorRingBuffer = [];
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(LAB_ERROR_LOG_STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
  notifyListeners();
}

export function subscribeLabErrorLogs(
  listener: (entries: readonly LabErrorLogEntry[]) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Safely clears persisted lab workspace keys in localStorage so a corrupted
 * saved blueprint, drawn object, or gallery entry cannot cause crash loops.
 */
export function resetCorruptedLabStorage(
  storage: Pick<Storage, 'removeItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined
): string[] {
  const cleared: string[] = [];
  if (!storage) return cleared;
  for (const key of LAB_PERSISTENT_STORAGE_KEYS) {
    try {
      storage.removeItem(key);
      cleared.push(key);
    } catch {
      // Ignore locked/quota storage errors
    }
  }
  return cleared;
}
