import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ELECTRONICS_COMPONENTS_CATALOG,
  analyzeDesignUpgradeProposals,
  autoFixCircuitCode,
  bendPointByDegrees,
  buildElectronicsProjectFromIdea,
  detectLiveCircuitAndSceneBugs,
  parseFirmwareToSimulationSteps,
  parseUniversalVoiceCommand,
  stepGameDrivePose,
} from './electronicsLabLogic';

test('electronics catalog includes ESP32, Raspberry Pi, Arduino, sensors, LEDs, relays, and PCB boards', () => {
  assert.ok(ELECTRONICS_COMPONENTS_CATALOG.length >= 20);
  assert.ok(ELECTRONICS_COMPONENTS_CATALOG.some((c) => c.id === 'esp32_devkit'));
  assert.ok(ELECTRONICS_COMPONENTS_CATALOG.some((c) => c.id === 'raspberry_pi_5'));
  assert.ok(ELECTRONICS_COMPONENTS_CATALOG.some((c) => c.id === 'ultrasonic_hcsr04'));
  assert.ok(ELECTRONICS_COMPONENTS_CATALOG.some((c) => c.id === 'custom_pcb_board'));
});

test('ESP32 and Raspberry Pi project generator builds PCB + firmware and compiles timed LED blink steps', () => {
  const esp = buildElectronicsProjectFromIdea('ESP32 connect 2 LEDs and blink them');
  assert.equal(esp.boardType, 'esp32');
  assert.equal(esp.language, 'cpp');
  const espSteps = parseFirmwareToSimulationSteps(esp.code);
  assert.equal(espSteps.length, 2);
  assert.equal(espSteps[0].pinStates.GPIO2, true);
  assert.equal(espSteps[0].pinStates.GPIO4, false);
  assert.equal(espSteps[1].pinStates.GPIO2, false);
  assert.equal(espSteps[1].pinStates.GPIO4, true);

  const pi = buildElectronicsProjectFromIdea('Raspberry Pi python blink program');
  assert.equal(pi.boardType, 'raspberry_pi');
  assert.equal(pi.language, 'python');
  const piSteps = parseFirmwareToSimulationSteps(pi.code);
  assert.equal(piSteps.length, 2);
  assert.equal(piSteps[0].pinStates.GPIO17, true);
  assert.equal(piSteps[1].pinStates.GPIO27, true);
});

test('live bug detector finds missing resistors, pin conflicts, missing delay/pinMode, and auto-fixes code', () => {
  const buggyCode = `void setup() {}\nvoid loop() {\n  digitalWrite(2, HIGH);\n}`;
  const bugs = detectLiveCircuitAndSceneBugs({
    components: [
      { instanceId: '1', componentId: 'esp32_devkit', name: 'ESP32', color: '#0f172a' },
      { instanceId: '2', componentId: 'led_red', name: 'LED 1', pin: 'GPIO2', color: '#ef4444' },
      { instanceId: '3', componentId: 'led_blue', name: 'LED 2', pin: 'GPIO2', color: '#38bdf8' },
    ],
    code: buggyCode,
    drawnObjects: [],
  });
  assert.ok(bugs.some((b) => b.autoFixAction === 'add_resistor'));
  assert.ok(bugs.some((b) => b.autoFixAction === 'fix_pin_conflict'));
  assert.ok(bugs.some((b) => b.autoFixAction === 'add_delay'));
  assert.ok(bugs.some((b) => b.autoFixAction === 'add_pinmode'));

  const fixed = autoFixCircuitCode(buggyCode, bugs);
  assert.ok(fixed.includes('pinMode(2, OUTPUT)'));
  assert.ok(fixed.includes('delay(500)'));

  const upgrades = analyzeDesignUpgradeProposals({
    components: [{ instanceId: '1', componentId: 'esp32_devkit', name: 'ESP32', color: '#0f172a' }],
    modelName: 'ESP32 Board',
  });
  assert.ok(upgrades.length >= 2);
});

test('bendPointByDegrees curves 3D shapes/lines smoothly left and right to exact degrees', () => {
  const straight = bendPointByDegrees(0.5, 0, 0, 0, 1.0, 'y');
  assert.deepEqual(straight, [0.5, 0, 0]);

  const bentRight = bendPointByDegrees(0.5, 0, 0, 90, 1.0, 'y');
  const bentLeft = bendPointByDegrees(0.5, 0, 0, -90, 1.0, 'y');
  assert.ok(bentRight[2] > 0.1, 'Positive bend curves into +Z');
  assert.ok(bentLeft[2] < -0.1, 'Negative bend curves into -Z');
  assert.ok(Math.abs(bentRight[0] - bentLeft[0]) < 1e-5);
});

test('stepGameDrivePose moves and steers 3D objects smoothly with WASD game controls', () => {
  const start = { x: 0, y: 0, z: 0, yawRad: 0, speed: 0, wheelSpinRad: 0 };
  const movedFwd = stepGameDrivePose(
    start,
    { forward: true, backward: false, left: false, right: false, boost: false },
    0.05
  );
  assert.ok(movedFwd.speed > 0 && movedFwd.z > 0 && movedFwd.wheelSpinRad > 0);

  const steeredLeft = stepGameDrivePose(
    movedFwd,
    { forward: true, backward: false, left: true, right: false, boost: true },
    0.05
  );
  assert.ok(steeredLeft.yawRad > 0 && steeredLeft.speed > movedFwd.speed);
});

test('universal voice command router reliably handles Tamil & English object creation, actions, bend, electronics, and UI buttons', () => {
  const tamilCar = parseUniversalVoiceCommand('கார் கிரியேட் பண்ணு');
  assert.equal(tamilCar?.kind, 'create_object');
  assert.equal(tamilCar?.payload.prompt, 'Sports Car');

  const engDrone = parseUniversalVoiceCommand('create a quadcopter drone');
  assert.equal(engDrone?.kind, 'create_object');

  const bendCmd = parseUniversalVoiceCommand('bend left 60 degree');
  assert.equal(bendCmd?.kind, 'bend_shape');
  assert.equal(bendCmd?.payload.angleDeg, -60);

  const carDoor = parseUniversalVoiceCommand('கார் டோர் ஓபன் பண்ணு');
  assert.equal(carDoor?.kind, 'smart_action');
  assert.equal(carDoor?.payload.mode, 'car_door_open');

  const carBlink = parseUniversalVoiceCommand('blink car lights');
  assert.equal(carBlink?.kind, 'smart_action');
  assert.equal(carBlink?.payload.mode, 'car_lights_blink');

  const espCmd = parseUniversalVoiceCommand('ESP32 2 LED blink circuit');
  assert.equal(espCmd?.kind, 'electronics_build');

  const vidCmd = parseUniversalVoiceCommand('record video');
  assert.equal(vidCmd?.kind, 'ui_action');
  assert.equal(vidCmd?.payload.button, 'toggle_record_video');

  const fourSideEnOn = parseUniversalVoiceCommand('enable 4-side rotating buttons');
  assert.equal(fourSideEnOn?.kind, 'toggle_four_side_rotate');
  assert.equal(fourSideEnOn?.payload.enabled, true);

  const fourSideTaOn = parseUniversalVoiceCommand('ஃபோர் சைட் ரொட்டேட்டிங் பட்டன் ஆன் பண்ணு');
  assert.equal(fourSideTaOn?.kind, 'toggle_four_side_rotate');
  assert.equal(fourSideTaOn?.payload.enabled, true);

  const fourSideOff = parseUniversalVoiceCommand('hide rotate buttons');
  assert.equal(fourSideOff?.kind, 'toggle_four_side_rotate');
  assert.equal(fourSideOff?.payload.enabled, false);

  const autoRotOff = parseUniversalVoiceCommand('auto rotate off');
  assert.equal(autoRotOff?.kind, 'toggle_auto_rotate');
  assert.equal(autoRotOff?.payload.enabled, false);
});

