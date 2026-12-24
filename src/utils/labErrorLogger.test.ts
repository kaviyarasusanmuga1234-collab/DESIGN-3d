import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearLabErrorLogs,
  extractErrorMessage,
  getLabErrorLogs,
  logLabError,
  resetCorruptedLabStorage,
} from './labErrorLogger.ts';

test('logLabError deduplicates rapid identical loop errors within window', () => {
  clearLabErrorLogs();
  const baseMs = 1_700_000_000_000;

  const first = logLabError('webgl_engine', new Error('WebGL frame fault'), {
    context: 'tick',
    nowMs: baseMs,
  });
  assert.equal(first.count, 1);

  const second = logLabError('webgl_engine', new Error('WebGL frame fault'), {
    context: 'tick',
    nowMs: baseMs + 500,
  });
  assert.equal(second.count, 2);
  assert.equal(getLabErrorLogs().length, 1);

  const distinct = logLabError('react_boundary', 'Render mismatch', {
    nowMs: baseMs + 900,
  });
  assert.equal(distinct.count, 1);
  assert.equal(getLabErrorLogs().length, 2);
});

test('extractErrorMessage safely handles Error, string, and object values', () => {
  assert.equal(extractErrorMessage(new Error('Boom')).message, 'Boom');
  assert.equal(extractErrorMessage('Plain string').message, 'Plain string');
  assert.equal(extractErrorMessage({ message: 'Object msg' }).message, 'Object msg');
  assert.equal(extractErrorMessage(null).message, 'Unknown runtime error');
});

test('resetCorruptedLabStorage clears all persistent HoloLab keys safely', () => {
  const removed: string[] = [];
  const mockStorage = {
    removeItem(key: string) {
      removed.push(key);
    },
  };
  const cleared = resetCorruptedLabStorage(mockStorage);
  assert.equal(cleared.length, 6);
  assert.ok(removed.includes('stark-hololab-hand-draw-v1'));
  assert.ok(removed.includes('stark-hololab-custom-models-v1'));
  assert.ok(removed.includes('stark_hololab_mcp_connections_v1'));
  assert.ok(removed.includes('stark-hololab-custom-ece-library-v1'));
});
