import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFloatingLabelLayout,
  resolvePartMaterialSpec,
  shouldShowExplodedHoverLabel,
} from './partLabelLogic';
import { PRESET_MODELS } from '../data/presetModels';

test('shouldShowExplodedHoverLabel activates only when exploded, detached, or in gravity physics', () => {
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0,
      gravityPhysics: false,
      isPartRemoved: false,
    }),
    false
  );
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0.03,
      dynamicExplode: 0.02,
      gravityPhysics: false,
      isPartRemoved: false,
    }),
    false
  );
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0.4,
      gravityPhysics: false,
      isPartRemoved: false,
    }),
    true
  );
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0,
      dynamicExplode: 0.25,
      gravityPhysics: false,
      isPartRemoved: false,
    }),
    true
  );
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0,
      gravityPhysics: true,
      isPartRemoved: false,
    }),
    true
  );
  assert.equal(
    shouldShowExplodedHoverLabel({
      explodeLevel: 0,
      gravityPhysics: false,
      isPartRemoved: true,
    }),
    true
  );
});

test('resolvePartMaterialSpec derives accurate material specs for preset and custom-redesigned parts', () => {
  const smartphone = PRESET_MODELS[0];
  const displayPart = smartphone.parts[0]; // OLED display
  const baseline = resolvePartMaterialSpec(displayPart);

  assert.equal(baseline.partName, displayPart.name);
  assert.equal(baseline.materialLabel, 'OLED Optical Glass');
  assert.equal(baseline.isCustomRedesigned, false);
  assert.equal(baseline.scalePct, 100);

  const redesigned = resolvePartMaterialSpec(displayPart, {
    finish: 'starkGold',
    color: '#d4a24c',
    metalness: 0.95,
    roughness: 0.18,
    scaleMultiplier: [1.35, 1.35, 1.35],
  });

  assert.equal(redesigned.materialLabel, 'Stark Gold Alloy');
  assert.equal(redesigned.metalnessPct, 95);
  assert.equal(redesigned.roughnessPct, 18);
  assert.equal(redesigned.scalePct, 135);
  assert.equal(redesigned.isCustomRedesigned, true);
});

test('computeFloatingLabelLayout flips cleanly near edges and avoids overlapping LeftMenuBox', () => {
  // Center anchor places label to the right
  const rightLayout = computeFloatingLabelLayout({
    anchorX: 720,
    anchorY: 420,
    viewportWidth: 1440,
    viewportHeight: 900,
    safeLeftPx: 312,
    cardWidth: 236,
    cardHeight: 98,
  });
  assert.equal(rightLayout.placement, 'right');
  assert.ok(rightLayout.cardX > 720);
  assert.equal(rightLayout.attachX, rightLayout.cardX);

  // Near right edge flips to left side of anchor
  const leftLayout = computeFloatingLabelLayout({
    anchorX: 1320,
    anchorY: 420,
    viewportWidth: 1440,
    viewportHeight: 900,
    safeLeftPx: 312,
    cardWidth: 236,
    cardHeight: 98,
  });
  assert.equal(leftLayout.placement, 'left');
  assert.ok(leftLayout.cardX + 236 < 1320);
  assert.equal(leftLayout.attachX, leftLayout.cardX + 236);

  // Near LeftMenuBox stays clear of safeLeftPx
  const clampedLeft = computeFloatingLabelLayout({
    anchorX: 320,
    anchorY: 16,
    viewportWidth: 1440,
    viewportHeight: 900,
    safeLeftPx: 312,
    cardWidth: 236,
    cardHeight: 98,
  });
  assert.ok(clampedLeft.cardX >= 312);
  assert.ok(clampedLeft.cardY >= 14);
});
