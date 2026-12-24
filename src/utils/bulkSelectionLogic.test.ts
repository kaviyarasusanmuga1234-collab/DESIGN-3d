import assert from 'node:assert/strict';
import test from 'node:test';
import { PRESET_MODELS } from '../data/presetModels';
import {
  applyBulkOverridePatch,
  applyPartSelection,
  auditRenderAssembly,
  autoFixRenderAssemblyOverrides,
  computeBulkSelectionSummary,
  resetBulkOverrides,
  selectPartsByCategory,
  toggleSelectAllParts,
} from './bulkSelectionLogic';

const smartphone = PRESET_MODELS[0];

test('applyPartSelection handles single click and Shift-click additive multi-selection', () => {
  const validIds = smartphone.parts.map((p) => p.id);
  const p0 = validIds[0];
  const p1 = validIds[1];
  const p2 = validIds[2];

  // Single click selects one part
  let sel = applyPartSelection([], p0, { additive: false, validPartIds: validIds });
  assert.deepEqual(sel, [p0]);

  // Shift-click adds second and third parts
  sel = applyPartSelection(sel, p1, { additive: true, validPartIds: validIds });
  sel = applyPartSelection(sel, p2, { additive: true, validPartIds: validIds });
  assert.deepEqual(sel, [p0, p1, p2]);

  // Shift-clicking an already-selected part removes only that part
  sel = applyPartSelection(sel, p1, { additive: true, validPartIds: validIds });
  assert.deepEqual(sel, [p0, p2]);

  // Shift-clicking empty background preserves the active group
  sel = applyPartSelection(sel, null, { additive: true, validPartIds: validIds });
  assert.deepEqual(sel, [p0, p2]);

  // Normal click on empty background clears selection
  sel = applyPartSelection(sel, null, { additive: false, validPartIds: validIds });
  assert.deepEqual(sel, []);
});

test('applyBulkOverridePatch and resetBulkOverrides update multiple parts simultaneously', () => {
  const targets = smartphone.parts.slice(0, 3).map((p) => p.id);
  const patched = applyBulkOverridePatch({}, targets, {
    finish: 'starkGold',
    color: '#d4a24c',
    metalness: 0.96,
    scaleMultiplier: [1.3, 1.3, 1.3],
  });

  for (const id of targets) {
    assert.equal(patched[id]?.finish, 'starkGold');
    assert.equal(patched[id]?.color, '#d4a24c');
    assert.deepEqual(patched[id]?.scaleMultiplier, [1.3, 1.3, 1.3]);
  }

  const summary = computeBulkSelectionSummary(smartphone.parts, targets, patched);
  assert.equal(summary.count, 3);
  assert.equal(summary.isMulti, true);
  assert.equal(summary.averageScalePercent, 130);
  assert.equal(summary.sharedFinish, 'starkGold');
  assert.equal(summary.sharedColor, '#d4a24c');

  const cleared = resetBulkOverrides(patched, targets);
  assert.equal(Object.keys(cleared).length, 0);
});

test('toggleSelectAllParts and selectPartsByCategory select expected part groups', () => {
  const allIds = smartphone.parts.map((p) => p.id);
  const selectedAll = toggleSelectAllParts([], allIds);
  assert.equal(selectedAll.length, allIds.length);

  // Calling again when all selected clears all
  const cleared = toggleSelectAllParts(selectedAll, allIds);
  assert.equal(cleared.length, 0);

  const sameCategory = selectPartsByCategory(smartphone.parts, smartphone.parts[0].id);
  assert.ok(sameCategory.includes(smartphone.parts[0].id));
  assert.ok(sameCategory.length >= 1);
});

test('auditRenderAssembly detects render mistakes and autoFixRenderAssemblyOverrides resolves them', () => {
  const targetId = smartphone.parts[0].id;
  const badOverrides = {
    [targetId]: {
      scaleMultiplier: [0.1, 0.1, 0.1] as [number, number, number],
      roughness: 0.001,
      removed: true,
    },
  };

  const before = auditRenderAssembly(smartphone, badOverrides);
  assert.ok(before.issueCount >= 3, `Expected >=3 issues, got ${before.issueCount}`);
  assert.equal(before.fixableCount, before.issueCount);

  const { nextOverrides, fixedCount } = autoFixRenderAssemblyOverrides(
    smartphone,
    badOverrides
  );
  assert.ok(fixedCount >= 3);

  const after = auditRenderAssembly(smartphone, nextOverrides);
  assert.equal(after.issueCount, 0);
});
