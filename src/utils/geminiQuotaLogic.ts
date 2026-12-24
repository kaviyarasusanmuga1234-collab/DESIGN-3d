export interface FormattedGeminiError {
  statusCode: number;
  isQuotaError: boolean;
  isTransient: boolean;
  message: string;
}

/**
 * Extracts raw text from arbitrary Gemini SDK errors (Error instances, JSON strings, or objects).
 */
export function extractRawGeminiErrorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err ?? '');
  } catch {
    return String(err ?? '');
  }
}

/**
 * Returns true if the error indicates a Gemini API rate limit or quota exhaustion (HTTP 429).
 */
export function isGeminiQuotaError(err: unknown): boolean {
  const raw = extractRawGeminiErrorText(err);
  return /\b429\b|RESOURCE_EXHAUSTED|exceeded your current quota|rate-limit|rate limit/i.test(
    raw
  );
}

/**
 * Returns true if the error is a transient upstream condition worth retrying on an alternate model.
 */
export function isTransientGeminiError(err: unknown): boolean {
  const raw = extractRawGeminiErrorText(err);
  return /\b503\b|\b429\b|UNAVAILABLE|OVERLOADED|RESOURCE_EXHAUSTED|high demand|timeout|timed out|deadline/i.test(
    raw
  );
}

/**
 * Converts noisy raw Gemini JSON errors into clean, actionable HTTP responses for the UI.
 */
export function formatGeminiApiError(
  err: unknown,
  fallbackMessage = 'AI request failed. Please try again.'
): FormattedGeminiError {
  const raw = extractRawGeminiErrorText(err);
  const quota = isGeminiQuotaError(err);
  const transient = isTransientGeminiError(err);

  if (quota) {
    return {
      statusCode: 429,
      isQuotaError: true,
      isTransient: true,
      message:
        'Gemini API quota limit reached. Please wait a minute and try again, or switch to a key with higher quota.',
    };
  }

  if (/GEMINI_API_KEY is not configured/i.test(raw)) {
    return {
      statusCode: 503,
      isQuotaError: false,
      isTransient: false,
      message:
        'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
    };
  }

  if (/timed out|deadline/i.test(raw)) {
    return {
      statusCode: 504,
      isQuotaError: false,
      isTransient: true,
      message:
        '3D synthesis took longer than expected. Please retry or try a shorter description.',
    };
  }

  if (/503|UNAVAILABLE|OVERLOADED|high demand/i.test(raw)) {
    return {
      statusCode: 503,
      isQuotaError: false,
      isTransient: true,
      message:
        'Gemini service is temporarily busy. Please try again in a few seconds.',
    };
  }

  // Attempt to unwrap nested JSON error messages cleanly
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return {
        statusCode: 500,
        isQuotaError: false,
        isTransient: transient,
        message: parsed.error.message,
      };
    }
  } catch {
    // plain string message
  }

  return {
    statusCode: 500,
    isQuotaError: false,
    isTransient: transient,
    message: raw.trim() || fallbackMessage,
  };
}
