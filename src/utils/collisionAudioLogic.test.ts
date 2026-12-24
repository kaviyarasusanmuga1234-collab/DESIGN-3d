import test from 'node:test';
import assert from 'node:assert/strict';
import type { BlueprintPart } from '../types/hololab';
import {
  classifyPartAcousticMaterial,
  computeCollisionSoundRecipe,
  resolveCollisionSoundClass,
} from './collisionAudioLogic';

function makePart(partial: Partial<BlueprintPart>): BlueprintPart {
  return {
    id: 'p-1',
    name: 'Test Part',
    tamilName: 'Test Part',
    category: 'Body',
    description: 'Test',
    tamilDescription: 'Test',
    specs: 'Standard',
    shape: 'box',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    explodeOffset: [0, 0, 0],
    color: '#94a3b8',
    metalness: 0.3,
    roughness: 0.6,
    ...partial,
  };
}

test('classifyPartAcousticMaterial identifies metal, carbon fiber, plastic, glass, and PCB parts plus overrides', () => {
  const titaniumFrame = makePart({ name: 'Titanium Frame', metalness: 0.92, roughness: 0.22 });
  const carbonWing = makePart({ name: 'Aero Wing', textureType: 'carbon', metalness: 0.35 });
  const plasticHousing = makePart({ name: 'Polymer Battery Shell', metalness: 0.15, roughness: 0.72 });
  const oledGlass = makePart({ name: 'OLED Display', textureType: 'oledScreen', opacity: 0.95 });
  const logicPcb = makePart({ name: 'Logic Board', textureType: 'pcb', shape: 'circuitBoard' });

  assert.equal(classifyPartAcousticMaterial(titaniumFrame), 'metal');
  assert.equal(classifyPartAcousticMaterial(carbonWing), 'carbon');
  assert.equal(classifyPartAcousticMaterial(plasticHousing), 'plastic');
  assert.equal(classifyPartAcousticMaterial(oledGlass), 'glass');
  assert.equal(classifyPartAcousticMaterial(logicPcb), 'pcb');

  // User finish override in Edit tab immediately switches acoustic classification
  assert.equal(
    classifyPartAcousticMaterial(plasticHousing, { finish: 'matteCarbon' }),
    'carbon'
  );
  assert.equal(
    classifyPartAcousticMaterial(plasticHousing, { finish: 'titanium' }),
    'metal'
  );
  assert.equal(
    classifyPartAcousticMaterial(titaniumFrame, { finish: 'opticalGlass' }),
    'glass'
  );
});

test('resolveCollisionSoundClass maps material pairs to unique physical sound classes', () => {
  assert.equal(resolveCollisionSoundClass('metal', 'metal'), 'metallic_clink');
  assert.equal(resolveCollisionSoundClass('plastic', 'plastic'), 'plastic_thud');
  assert.equal(resolveCollisionSoundClass('carbon', 'carbon'), 'carbon_clack');
  assert.equal(resolveCollisionSoundClass('carbon', 'metal'), 'carbon_clack');
  assert.equal(resolveCollisionSoundClass('glass', 'metal'), 'glass_chime');
  assert.equal(resolveCollisionSoundClass('metal', 'plastic'), 'composite_knock');
});

test('computeCollisionSoundRecipe creates distinct acoustic profiles for metal clink, carbon clack, and plastic thud', () => {
  const metalClink = computeCollisionSoundRecipe({
    materialA: 'metal',
    materialB: 'metal',
    impactSpeed: 1.8,
    massA: 1.0,
    massB: 1.0,
  });
  const carbonClack = computeCollisionSoundRecipe({
    materialA: 'carbon',
    materialB: 'carbon',
    impactSpeed: 1.8,
    massA: 1.0,
    massB: 1.0,
  });
  const plasticThud = computeCollisionSoundRecipe({
    materialA: 'plastic',
    materialB: 'plastic',
    impactSpeed: 1.8,
    massA: 1.0,
    massB: 1.0,
  });

  // Metal clink rings higher and longer than dry carbon clack and damped plastic thud
  assert.equal(metalClink.soundClass, 'metallic_clink');
  assert.equal(carbonClack.soundClass, 'carbon_clack');
  assert.equal(plasticThud.soundClass, 'plastic_thud');

  assert.ok(metalClink.fundamentalHz > carbonClack.fundamentalHz);
  assert.ok(carbonClack.fundamentalHz > plasticThud.fundamentalHz);
  assert.ok(metalClink.ringDurationSec > carbonClack.ringDurationSec);
  assert.ok(plasticThud.pitchDropRatio < 0.6, 'plastic thud should have strong downward pitch drop');
  assert.ok(metalClink.pitchDropRatio > 0.95, 'metal clink should hold steady ringing pitch');
  assert.ok(
    carbonClack.noiseBurst.filterFreqHz > plasticThud.noiseBurst.filterFreqHz * 2,
    'carbon fiber clack should have crisper mid-high impact transient than plastic thud'
  );
});

test('computeCollisionSoundRecipe pitches lighter fasteners higher than heavy chassis parts', () => {
  const lightBolts = computeCollisionSoundRecipe({
    materialA: 'metal',
    materialB: 'metal',
    impactSpeed: 1.5,
    massA: 0.5,
    massB: 0.5,
  });
  const heavyChassis = computeCollisionSoundRecipe({
    materialA: 'metal',
    materialB: 'metal',
    impactSpeed: 1.5,
    massA: 3.4,
    massB: 3.4,
  });

  assert.ok(
    lightBolts.fundamentalHz > heavyChassis.fundamentalHz * 1.3,
    'light metallic fasteners must clink at a noticeably higher pitch than heavy chassis blocks'
  );
});
