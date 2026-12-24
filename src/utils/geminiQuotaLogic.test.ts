import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatGeminiApiError,
  isGeminiQuotaError,
  isTransientGeminiError,
} from './geminiQuotaLogic';

test('isGeminiQuotaError detects 429 RESOURCE_EXHAUSTED JSON payloads', () => {
  const err = new Error(
    '{"error":{"code":429,"message":"You exceeded your current quota, please check your plan and billing details.","status":"RESOURCE_EXHAUSTED"}}'
  );
  assert.equal(isGeminiQuotaError(err), true);
  assert.equal(isTransientGeminiError(err), true);

  const formatted = formatGeminiApiError(err);
  assert.equal(formatted.statusCode, 429);
  assert.equal(formatted.isQuotaError, true);
  assert.ok(!formatted.message.includes('{"error"'));
  assert.ok(/quota/i.test(formatted.message));
});

test('formatGeminiApiError handles timeouts and missing API keys cleanly', () => {
  const timeoutErr = formatGeminiApiError(new Error('gemini-4-hydrogen timed out after 30s'));
  assert.equal(timeoutErr.statusCode, 504);
  assert.equal(timeoutErr.isQuotaError, false);
  assert.equal(timeoutErr.isTransient, true);

  const missingKeyErr = formatGeminiApiError(
    new Error('GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.')
  );
  assert.equal(missingKeyErr.statusCode, 503);
  assert.equal(missingKeyErr.isTransient, false);
});
