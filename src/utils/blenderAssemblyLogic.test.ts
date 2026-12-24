import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBlenderToolToModel,
  buildDefaultAutoAnimationsForModel,
  buildModularPresetModel,
  computeOverallAssemblyStatus,
  computePartAssemblyPose,
  matchInstantAssemblyKind,
  resolveAnimationFromText,
} from './blenderAssemblyLogic';

test('matchInstantAssemblyKind recognizes Tamil & English Car, Fan, Door, House prompts', () => {
  assert.equal(matchInstantAssemblyKind('ஒரு காரை கிரியேட் பண்ணு'), 'car');
  assert.equal(matchInstantAssemblyKind('create a sports car with tires and windows'), 'car');
  assert.equal(matchInstantAssemblyKind('ஒரு ஃபேனை கிரியேட் பண்ணு'), 'fan');
  assert.equal(matchInstantAssemblyKind('build a ceiling fan'), 'fan');
  assert.equal(matchInstantAssemblyKind('ஒரு டோர் கிரியேட் பண்ணு'), 'door');
  assert.equal(matchInstantAssemblyKind('make a wooden front door'), 'door');
  assert.equal(matchInstantAssemblyKind('ஒரு ஹவுஸ் கிரியேட் பண்ணு'), 'house');
  assert.equal(matchInstantAssemblyKind('build a modern house'), 'house');
  // Brand-specific BOM teardowns stay on web research pipeline
  assert.equal(matchInstantAssemblyKind('Redmi Note 13 5G'), null);
  assert.equal(matchInstantAssemblyKind('Samsung QLED TV'), null);
  assert.equal(matchInstantAssemblyKind('Audi R8 V10'), null);
});

test('buildModularPresetModel produces separate individual components for Car, Fan, Door, and House', () => {
  const car = buildModularPresetModel('car');
  const carTires = car.parts.filter((p) => p.shape === 'wheel');
  const carWindows = car.parts.filter((p) => p.shape === 'windowGlass');
  const carDoors = car.parts.filter((p) => p.shape === 'doorPanel');
  assert.equal(carTires.length, 4);
  assert.ok(carWindows.length >= 3, 'Car should have separate windshield, rear, and side windows');
  assert.equal(carDoors.length, 2);

  const fan = buildModularPresetModel('fan');
  const fanBlades = fan.parts.filter((p) => p.shape === 'fanBlade');
  assert.equal(fanBlades.length, 4);
  assert.ok(fan.parts.some((p) => p.shape === 'copperCoil'));

  const door = buildModularPresetModel('door');
  assert.ok(door.parts.some((p) => p.shape === 'doorFrame'));
  assert.ok(door.parts.some((p) => p.shape === 'doorPanel'));
  assert.equal(door.parts.filter((p) => p.shape === 'doorHinge').length, 3);
  assert.ok(door.parts.some((p) => p.shape === 'doorHandle'));

  const house = buildModularPresetModel('house');
  assert.equal(house.parts.filter((p) => p.shape === 'wallPanel').length, 4);
  assert.equal(house.parts.filter((p) => p.shape === 'roofSlope').length, 2);
  assert.ok(house.parts.filter((p) => p.shape === 'windowGlass').length >= 3);
  assert.ok(house.parts.some((p) => p.shape === 'doorPanel'));
});

test('computePartAssemblyPose progresses cleanly from pending -> creating -> snapping -> assembled', () => {
  const total = 10;
  const beforeSpawn = computePartAssemblyPose(5, total, 0.2);
  assert.equal(beforeSpawn.visible, false);
  assert.equal(beforeSpawn.stage, 'pending');

  const creating = computePartAssemblyPose(0, total, 0.12);
  assert.equal(creating.visible, true);
  assert.equal(creating.stage, 'creating');
  assert.ok(creating.buildProgress > 0 && creating.buildProgress <= 1);
  assert.equal(creating.snapProgress, 0);

  const snapping = computePartAssemblyPose(0, total, 2.75);
  assert.equal(snapping.stage, 'snapping');
  assert.ok(snapping.snapProgress > 0 && snapping.snapProgress < 1);

  const done = computePartAssemblyPose(9, total, 6.0);
  assert.equal(done.stage, 'assembled');
  assert.equal(done.snapProgress, 1);

  const fan = buildModularPresetModel('fan');
  const midStatus = computeOverallAssemblyStatus(fan.parts, 0.7);
  assert.equal(midStatus.active, true);
  assert.equal(midStatus.phase, 'creating');
  assert.ok(midStatus.createdCount > 0 && midStatus.createdCount < fan.parts.length);

  const endStatus = computeOverallAssemblyStatus(fan.parts, 10.0);
  assert.equal(endStatus.active, false);
  assert.equal(endStatus.phase, 'complete');
  assert.equal(endStatus.createdCount, fan.parts.length);
});

test('applyBlenderToolToModel executes Extrude, Bevel, Subdivide, Array, Mirror, and Wireframe', () => {
  const door = buildModularPresetModel('door');
  const leafId = door.parts.find((p) => p.shape === 'doorPanel')!.id;

  const extruded = applyBlenderToolToModel({
    tool: 'extrude',
    model: door,
    overrides: {},
    targetPartIds: [leafId],
  });
  assert.ok((extruded.nextOverrides[leafId]?.scaleMultiplier?.[1] ?? 1) > 1.1);

  const beveled = applyBlenderToolToModel({
    tool: 'bevel',
    model: door,
    overrides: extruded.nextOverrides,
    targetPartIds: [leafId],
  });
  assert.ok((beveled.nextOverrides[leafId]?.bevelAmount ?? 0) > 0);

  const subdivided = applyBlenderToolToModel({
    tool: 'subdivide',
    model: door,
    overrides: beveled.nextOverrides,
    targetPartIds: [leafId],
  });
  assert.equal(subdivided.nextOverrides[leafId]?.subdivideLevel, 1);

  const wired = applyBlenderToolToModel({
    tool: 'wireframe',
    model: door,
    overrides: subdivided.nextOverrides,
    targetPartIds: [leafId],
  });
  assert.equal(wired.nextOverrides[leafId]?.wireframe, true);

  const arrayed = applyBlenderToolToModel({
    tool: 'array',
    model: door,
    overrides: {},
    targetPartIds: [leafId],
    arrayCount: 2,
  });
  assert.equal(arrayed.nextModel.parts.length, door.parts.length + 2);

  const mirrored = applyBlenderToolToModel({
    tool: 'mirror',
    model: door,
    overrides: {},
    targetPartIds: [leafId],
  });
  assert.equal(mirrored.nextModel.parts.length, door.parts.length + 1);
});

test('resolveAnimationFromText maps Tamil & English animation prompts to exact parts', () => {
  const fan = buildModularPresetModel('fan');
  const fanRes = resolveAnimationFromText({
    instruction: 'ஃபேன் பிளேட் வேகமா சுத்துற மாதிரி அனிமேஷன் ஆட் பண்ணு',
    model: fan,
    selectedPartIds: [],
  });
  assert.equal(fanRes.clearAll, false);
  assert.ok(fanRes.specs.length >= 4);
  assert.equal(fanRes.specs[0].type, 'spinY');
  assert.ok(fanRes.specs[0].speed >= 2.0);

  const door = buildModularPresetModel('door');
  const doorRes = resolveAnimationFromText({
    instruction: 'கதவு திறந்து மூடுற மாதிரி அனிமேஷன் போடு',
    model: door,
    selectedPartIds: [],
  });
  assert.equal(doorRes.specs.length, 1);
  assert.equal(doorRes.specs[0].type, 'hingeOpen');

  const car = buildModularPresetModel('car');
  const tireRes = resolveAnimationFromText({
    instruction: 'கார் டயர் சுத்துற மாதிரி அனிமேஷன் ஆட் பண்ணு',
    model: car,
    selectedPartIds: [],
  });
  assert.ok(tireRes.specs.length >= 4);
  assert.equal(tireRes.specs[0].type, 'wheelRoll');

  const autoFan = buildDefaultAutoAnimationsForModel(fan);
  assert.equal(autoFan.length, 4);
});
