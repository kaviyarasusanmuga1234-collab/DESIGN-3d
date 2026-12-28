import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEGA_ELEMENTS_CATALOG,
  MEGA_COLORS_CATALOG,
  MEGA_ANIMATIONS_CATALOG,
  MEGA_PCB_PARTS_CATALOG,
  MEGA_ECE_CATALOG,
  MEGA_OBJECTS_CATALOG,
  MEGA_SOCIAL_CATALOG,
  ECE_FIRMWARE_TEMPLATES,
  blendTwoHexColors,
  computeUniqueSpawnPosition,
  parseComponentCodeInput,
  buildAiPcbBoard,
  reorderLayerArray,
} from './megaStudioCatalogs.ts';

test('all requested mega catalogs contain 500+ items including Social Icons', () => {
  assert.ok(MEGA_ELEMENTS_CATALOG.length >= 500, `Expected >=500 elements, got ${MEGA_ELEMENTS_CATALOG.length}`);
  assert.ok(MEGA_COLORS_CATALOG.length >= 500, `Expected >=500 colors, got ${MEGA_COLORS_CATALOG.length}`);
  assert.ok(MEGA_ANIMATIONS_CATALOG.length >= 500, `Expected >=500 animations, got ${MEGA_ANIMATIONS_CATALOG.length}`);
  assert.ok(MEGA_PCB_PARTS_CATALOG.length >= 500, `Expected >=500 PCB parts, got ${MEGA_PCB_PARTS_CATALOG.length}`);
  assert.ok(MEGA_ECE_CATALOG.length >= 500, `Expected >=500 ECE components, got ${MEGA_ECE_CATALOG.length}`);
  assert.ok(MEGA_OBJECTS_CATALOG.length >= 500, `Expected >=500 objects/fans, got ${MEGA_OBJECTS_CATALOG.length}`);
  assert.ok(MEGA_SOCIAL_CATALOG.length >= 500, `Expected >=500 social icons, got ${MEGA_SOCIAL_CATALOG.length}`);
});

test('every single element in MEGA_ELEMENTS_CATALOG has a unique shapeSignature and distinct spawn position', () => {
  const sigs = new Set(MEGA_ELEMENTS_CATALOG.map((e) => e.shapeSignature));
  assert.equal(sigs.size, MEGA_ELEMENTS_CATALOG.length);
  const posKeys = new Set<string>();
  for (let i = 0; i < 40; i++) {
    posKeys.add(computeUniqueSpawnPosition(i).join(','));
  }
  assert.equal(posKeys.size, 40);
});

test('reorderLayerArray handles front, back, forward, and backward accurately', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  assert.deepEqual(reorderLayerArray(list, 'a', 'front').map((x) => x.id), ['b', 'c', 'd', 'a']);
  assert.deepEqual(reorderLayerArray(list, 'd', 'back').map((x) => x.id), ['d', 'a', 'b', 'c']);
  assert.deepEqual(reorderLayerArray(list, 'b', 'forward').map((x) => x.id), ['a', 'c', 'b', 'd']);
  assert.deepEqual(reorderLayerArray(list, 'c', 'backward').map((x) => x.id), ['a', 'c', 'b', 'd']);
});

test('color merge catalog includes Red + Green blend and accurate blending math', () => {
  const redGreen = MEGA_COLORS_CATALOG.find(
    (c) => c.isMerge && c.name.toLowerCase().includes('red + green')
  );
  assert.ok(redGreen, 'Expected explicit Red + Green merge swatch');
  const mid = blendTwoHexColors('#ff0000', '#00ff00', 0.5);
  assert.equal(mid, '#808000');
});

test('parseComponentCodeInput parses DSL commands for ESP32, wires, box, color merge, and animation', () => {
  const res = parseComponentCodeInput(
    'esp32\nwire #22c55e\nbox 1.5x0.8x0.5 #ef4444\nmerge #ef4444 #22c55e\nanimate spinY'
  );
  assert.equal(res.objects.length, 3);
  assert.equal(res.objects[0].pcbVariant, 'esp32');
  assert.deepEqual(res.colorsMerged, ['#ef4444', '#22c55e']);
  assert.equal(res.animType, 'spinY');
});

test('buildAiPcbBoard generates multi-part ESP32/RPi PCB assemblies with netlist code', () => {
  const built = buildAiPcbBoard('ESP32 smart fan controller PCB with OLED and breadboard and relay');
  assert.ok(built.objects.length >= 10);
  assert.ok(built.netlistCode.includes('FAN_PWM'));
  assert.ok(built.netlistCode.includes('I2C'));
  assert.ok(ECE_FIRMWARE_TEMPLATES.some((t) => t.board === 'esp32'));
  assert.ok(ECE_FIRMWARE_TEMPLATES.some((t) => t.board === 'raspberry_pi'));
});

test('every PCB and ECE item has a real hardware imageKey, 30+ named sensors exist, and elements spawn 1:1 clean shapes', () => {
  assert.ok(MEGA_PCB_PARTS_CATALOG.every((it) => Boolean(it.imageKey)), 'Every PCB part must have a real imageKey');
  assert.ok(MEGA_ECE_CATALOG.every((it) => Boolean(it.imageKey)), 'Every ECE item must have a real imageKey');
  const sensors = MEGA_ECE_CATALOG.filter((it) => it.category === 'Sensors');
  assert.ok(sensors.length >= 30, `Expected >=30 sensors, got ${sensors.length}`);
  assert.ok(sensors.some((s) => s.name.includes('HC-SR04')));
  assert.ok(sensors.some((s) => s.name.includes('DHT22')));
  assert.ok(sensors.some((s) => s.name.includes('BME280')));
  assert.ok(sensors.some((s) => s.name.includes('MPU6050')));
  assert.ok(sensors.some((s) => s.name.includes('PIR HC-SR501')));
  assert.ok(sensors.some((s) => s.name.includes('MQ-2')));
  assert.ok(MEGA_ELEMENTS_CATALOG.every((el) => el.bendAngleDeg === undefined && el.cornerDeforms === undefined));
});


